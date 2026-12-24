import {type PointerEvent, useEffect, useLayoutEffect, useReducer, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Clock3,
  Crown,
  EyeOff,
  Flag,
  Layers3,
  Lock,
  Move,
  Shield,
  ShieldCheck,
  Sparkles,
  Swords,
  Undo2,
  X,
  Zap,
} from 'lucide-react';

import {battleEndpoint} from './alliances';
import {api, CardData, Match, NextStage, Order, Plan} from './api';
import {CharacterArt} from './Art';
import AsyncButton from './AsyncButton';
import {buildAttackStrikes, getElementAttackSound, getLandedDamage} from './attackPresentation';
import {playMatchTransition} from './battle-sounds';
import {getHandDropAction} from './battleDrop';
import FortStronghold from './BattleFort';
import {canAffordOrder, orderCost} from './battleOrders';
import {buildReplay, type ReplayFrame} from './battleReplay';
import {AttackEffect, LaneReplayBadge, ReplayStatusBar} from './BattleReplayEffects';
import BattleResult from './BattleResult';
import {battleResultReducer, initialBattleResult} from './battleResultState';
import {deploymentEnergyHint, nextRoundEnergy, plannedOrders, playEnergyMessage} from './battleTeaching';
import {bossStatus, surgeTargetId} from './bossAbility';
import {GameCard} from './Card';
import CombatHistory, {CombatRecap} from './CombatHistory';
import {attackTargetHint, moveDraftPlacement, returnDraftPlacement} from './draftPlanning';
import ElementMatchups from './ElementMatchups';
import {completedBattleAnalyticsProperties, planAnalyticsProperties} from './gameplayAnalytics';
import {createHandDrawTracker, newestHandFirst} from './handDraw';
import HandResizeHandle from './HandResizeHandle';
import {trackProductEvent} from './productAnalytics';
import RemainingDeckModal from './RemainingDeckModal';
import {siegeHealthLost} from './siege';
import SiegeNotice from './SiegeNotice';
import {playAttackStrikes, playElementAttack, playSound, stopSounds} from './sound';

import './battle-orders.css';
import './boss.css';
import './hand-draw.css';
import './battle-onboarding.css';
import './battle-layout.css';

const EMPTY_HAND: CardData[] = [];

interface Props {
  match: Match;
  setMatch: (match: Match | null) => void;
  onExit: () => void;
  /** Starts the chapter stage offered after a victory; resolves false on failure. */
  onContinue?: (next: NextStage) => Promise<boolean>;
  refresh: () => Promise<void>;
  notify: (message: string) => void;
}
const emptyPlan = (): Plan => ({placements: [], items: [], orders: {}});
const orderOptions: {value: Order; label: string; description: string}[] = [
  {value: 'attack', label: 'Attack', description: 'Attack across this lane.'},
  {
    value: 'guard',
    label: 'Guard',
    description: 'Halve each incoming hit, rounded up. Ward absorbs damage after Guard.',
  },
  {
    value: 'rest',
    label: 'Rest',
    description: 'Recover health instead of attacking.',
  },
  {
    value: 'retreat',
    label: 'Retreat',
    description: 'Leave for the bench. Cannot return this match.',
  },
];

function CharacterOrders({
  character,
  selectedOrder,
  remainingEnergy,
  targetHint,
  disabled,
  onChange,
}: {
  character: CardData;
  selectedOrder: Order;
  remainingEnergy: number;
  targetHint: string;
  disabled: boolean;
  onChange: (order: Order) => void;
}) {
  const affordable = (next: Order) => canAffordOrder(character.attack_cost, selectedOrder, next, remainingEnergy);
  return (
    <div className="character-orders">
      <span className="selected-order-label">
        Order: {orderOptions.find((option) => option.value === selectedOrder)?.label}
      </span>
      <div className="order-buttons" role="group" aria-label={`Order for ${character.name}`}>
        {orderOptions.map(({value, label, description}) => {
          const cost = orderCost(character.attack_cost, value);
          const costLabel = cost ? `${cost} energy` : 'free';
          const unavailable = !affordable(value);
          return (
            <button
              key={value}
              type="button"
              className="order-button"
              data-order={value}
              aria-pressed={selectedOrder === value}
              aria-label={`${label} for ${character.name}, ${costLabel}${unavailable ? ', not enough energy' : ''}`}
              title={`${label} for ${character.name} · ${costLabel}. ${description}${unavailable ? ` ${character.name} needs ${cost} energy; ${remainingEnergy + orderCost(character.attack_cost, selectedOrder)} is available after replacing this order.` : ''}`}
              disabled={disabled || unavailable}
              onClick={() => onChange(value)}
            >
              <span>{label}</span>
              <span className="order-button-cost" aria-hidden="true">
                <Zap size={10} />
                {cost}
              </span>
            </button>
          );
        })}
      </div>
      <div className="orders order-select">
        <select
          disabled={disabled}
          aria-label={`Order for ${character.name}`}
          value={selectedOrder}
          onChange={(event) => onChange(event.target.value as Order)}
        >
          {orderOptions.map(({value, label}) => {
            const cost = orderCost(character.attack_cost, value);
            return (
              <option key={value} value={value} disabled={!affordable(value)}>
                {label} · {cost ? `${cost} energy` : 'free'}
              </option>
            );
          })}
        </select>
        <ChevronDown size={12} />
      </div>
      {(selectedOrder === 'attack' || selectedOrder === 'guard') && (
        <small className="order-target-hint" aria-live="polite">
          {selectedOrder === 'attack' ? targetHint : 'Guard: half of each hit, rounded up. Ward absorbs next.'}
        </small>
      )}
    </div>
  );
}
interface Playback {
  frames: ReplayFrame[];
  startsAt: number;
}
function playbackFor(match: Match, previous?: Match): Playback | null {
  if (!previous && (!match.replay || !match.planning_starts_at)) return null;
  const frames = buildReplay(previous ?? {...match.replay!.before, id: match.id}, match);
  if (!frames.length) return null;
  const duration = frames.reduce((total, frame) => total + frame.durationMs, 0);
  const startsAt =
    previous && frames[0]?.reducedMotion
      ? Date.now()
      : match.planning_starts_at && match.replay
        ? Date.parse(match.planning_starts_at) - match.replay.duration_ms
        : Date.now();
  return startsAt + duration > Date.now() ? {frames, startsAt} : null;
}
interface CardDrag {
  id: string;
  epoch: string;
  x: number;
  y: number;
}
interface DragSession extends CardDrag {
  pointerId: number;
  source: HTMLButtonElement;
  started: boolean;
}
function savedPlan(value?: Partial<Plan>): Plan {
  return {
    placements: value?.placements ?? [],
    items: value?.items ?? [],
    orders: value?.orders ?? {},
  };
}
export default function Battle({match, setMatch, onExit, onContinue, refresh, notify}: Props) {
  const epoch = `${match.id}:${match.round}`;
  const [plan, setPlan] = useState<Plan>(savedPlan(match.draft_plan));
  const [planEpoch, setPlanEpoch] = useState(epoch);
  const [selected, setSelected] = useState<CardData | null>(null);
  const [moving, setMoving] = useState<{id: string; epoch: string} | null>(null);
  const [drag, setDrag] = useState<CardDrag | null>(null);
  const dragSession = useRef<DragSession | null>(null);
  const suppressClickUntil = useRef(0);
  const [dropLane, setDropLane] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [concede, setConcede] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [deckOpen, setDeckOpen] = useState(false);
  const [result, dispatchResult] = useReducer(battleResultReducer, initialBattleResult);
  const battleLayout = useRef<HTMLDivElement>(null);
  const battlefield = useRef<HTMLDivElement>(null);
  const handList = useRef<HTMLDivElement>(null);
  const handDraws = useRef(createHandDrawTracker());
  const [arrivingDraw, setArrivingDraw] = useState<{
    epoch: string;
    ids: string[];
  } | null>(null);
  const [now, setNow] = useState(Date.now());
  const [playback, setPlayback] = useState<Playback | null>(() => playbackFor(match));
  let frameEndsAt = playback?.startsAt ?? 0;
  const frame = playback?.frames.find((candidate) => {
    frameEndsAt += candidate.durationMs;
    return now < frameEndsAt;
  });
  const frameElapsed = frame ? Math.max(0, now - (frameEndsAt - frame.durationMs)) : 0;
  const nextFrame = frame && playback?.frames[playback.frames.indexOf(frame) + 1];
  let visibleSides = frame?.sides;
  if (frame?.attack && playback && !frame.reducedMotion) {
    const {attack} = frame;
    const previousSides = playback.frames[Math.max(0, playback.frames.indexOf(frame) - 1)].sides;
    const targetSide = attack.target_side ?? (attack.side === 'player' ? 'opponent' : 'player');
    const before = previousSides[targetSide];
    const after = frame.sides[targetSide];
    const landedDamage = getLandedDamage(attack, frameElapsed, frame.durationMs);
    const targetBoard = {...after};
    if (attack.target_type === 'fort' || !attack.target_id) {
      targetBoard.fort = Math.max(after.fort, before.fort - landedDamage);
    } else {
      const initialCard = before.lanes.find((card) => card?.id === attack.target_id);
      targetBoard.lanes = after.lanes.map((card) =>
        card && card.id === attack.target_id && initialCard
          ? {
              ...card,
              health: Math.max(card.health, initialCard.health - landedDamage),
            }
          : card,
      );
    }
    visibleSides = {...frame.sides, [targetSide]: targetBoard};
  }
  const replaying = !!frame;
  const remainingDeck = match.sides.player.remaining_deck;
  const canInspectDeck = !replaying && match.status === 'active' && remainingDeck !== undefined;
  useEffect(() => {
    setDeckOpen(false);
  }, [epoch, replaying]);
  const replayingRef = useRef(replaying);
  replayingRef.current = replaying;
  const historyToggle = useRef<HTMLButtonElement>(null);
  const historyClose = useRef<HTMLButtonElement>(null);
  function closeHistory() {
    setHistoryOpen(false);
    historyToggle.current?.focus();
  }
  useEffect(() => {
    if (historyOpen) historyClose.current?.focus();
  }, [historyOpen]);
  const [saveStatus, setSaveStatus] = useState('Plan saved');
  const current = useRef(match);
  const mounted = useRef(true);
  const committing = useRef(false);
  const draftQueue = useRef<Promise<void>>(Promise.resolve());
  const saveRevision = useRef(0);
  const callbacks = useRef({setMatch, refresh, notify});
  current.current = match;
  callbacks.current = {setMatch, refresh, notify};
  const player = visibleSides?.player ?? match.sides.player;
  const enemy = visibleSides?.opponent ?? match.sides.opponent;
  const hand = player.hand || EMPTY_HAND;
  const board = [...(player.lanes || [null, null, null, null])];
  const activePlan = replaying ? emptyPlan() : planEpoch === epoch ? plan : savedPlan(match.draft_plan);
  for (const placement of activePlan.placements) {
    const placed = hand.find((card) => card.id === placement.card_id);
    if (placed) board[placement.lane] = placed;
  }
  const movingCard =
    moving?.epoch === epoch && activePlan.placements.some((p) => p.card_id === moving.id)
      ? board.find((entry) => entry?.id === moving.id)
      : null;
  const planCards = [...hand, ...(board.filter(Boolean) as CardData[])];
  const findPlanCard = (id: string) => planCards.find((card) => card.id === id);
  const spent =
    activePlan.placements.reduce((sum, p) => sum + (findPlanCard(p.card_id)?.play_cost || 0), 0) +
    activePlan.items.reduce((sum, p) => sum + (findPlanCard(p.card_id)?.play_cost || 0), 0) +
    Object.entries(activePlan.orders).reduce(
      (sum, [id, plannedOrder]) => sum + orderCost(findPlanCard(id)?.attack_cost || 0, plannedOrder),
      0,
    );
  const energy = match.energy ?? Math.min(match.round, 8);
  const remaining = energy - spent;
  const nextEnergy = nextRoundEnergy(match.round);
  const orderCounts = plannedOrders(board, activePlan.orders);
  const allRest = orderCounts.rest > 0 && orderCounts.rest === board.filter(Boolean).length;
  const canStartAttack = board.some((character) => character && character.attack_cost <= remaining);
  const used = new Set([...activePlan.placements.map((p) => p.card_id), ...activePlan.items.map((p) => p.card_id)]);
  const shownHand = newestHandFirst(hand).filter((card) => !used.has(card.id));
  const deploymentHint = deploymentEnergyHint(shownHand, board, remaining, match.round);
  useLayoutEffect(() => {
    const ids = handDraws.current.reveal(current.current, hand);
    if (!ids.length) return;
    setArrivingDraw({epoch, ids});
    // Reveal the draw, not a different section of the page or keyboard focus.
    handList.current?.scrollTo({top: 0, left: 0, behavior: 'instant'});
  }, [epoch, hand, match.status]);
  useEffect(() => {
    if (!arrivingDraw) return;
    const timer = window.setTimeout(() => setArrivingDraw(null), 3000);
    return () => window.clearTimeout(timer);
  }, [arrivingDraw]);
  function settleDraw(id: string) {
    setArrivingDraw((arrival) =>
      arrival?.ids.includes(id) ? {...arrival, ids: arrival.ids.filter((cardId) => cardId !== id)} : arrival,
    );
  }
  const planSeconds = Math.max(1, match.plan_seconds ?? 180);
  const millisecondsLeft = match.deadline ? Math.max(0, new Date(match.deadline).getTime() - now) : planSeconds * 1000;
  const timerPercent = Math.min(100, (millisecondsLeft / (planSeconds * 1000)) * 100);
  const seconds = match.deadline
    ? Math.min(planSeconds, Math.max(0, Math.ceil((new Date(match.deadline).getTime() - now) / 1000)))
    : planSeconds;
  const finished = match.status === 'finished' && !replaying;
  useEffect(() => {
    if (finished) dispatchResult({type: 'replay-complete', matchId: match.id});
  }, [finished, match.id, result.phase]);
  const awaitingOpponent = match.mode === 'war' && !!match.submitted && !replaying && !finished;
  const controlsLocked = busy || replaying || awaitingOpponent;
  const draggedCard =
    drag?.epoch === epoch && !busy && !finished && !concede && !historyOpen
      ? hand.find((character) => character.id === drag.id && !used.has(character.id))
      : undefined;
  const dragEnabled = !controlsLocked && !finished && !concede && !historyOpen && seconds > 0;
  function endDrag() {
    const session = dragSession.current;
    dragSession.current = null;
    if (session?.source.hasPointerCapture(session.pointerId)) {
      session.source.releasePointerCapture(session.pointerId);
    }
    setDrag(null);
    setDropLane(null);
    if (session?.started) {
      suppressClickUntil.current = Date.now() + 350;
      setSelected(null);
    }
  }
  useEffect(() => {
    endDrag();
  }, [epoch, dragEnabled]);
  useEffect(() => {
    window.addEventListener('blur', endDrag);
    return () => {
      window.removeEventListener('blur', endDrag);
      const session = dragSession.current;
      dragSession.current = null;
      if (session?.source.hasPointerCapture(session.pointerId)) {
        session.source.releasePointerCapture(session.pointerId);
      }
    };
  }, []);
  const warning = useRef({epoch, seconds, played: false});
  useEffect(() => {
    if (warning.current.epoch !== epoch) {
      warning.current = {epoch, seconds, played: false};
      return;
    }
    if (
      !warning.current.played &&
      !finished &&
      !controlsLocked &&
      warning.current.seconds > 10 &&
      seconds <= 10 &&
      seconds > 0
    ) {
      // Consume the warning even while muted/hidden; enabling audio doesn't replay it.
      warning.current.played = true;
      playSound('warning');
    }
    warning.current.seconds = seconds;
  }, [epoch, seconds, finished, controlsLocked]);
  useEffect(() => {
    mounted.current = true;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    const wake = () => setNow(Date.now());
    document.addEventListener('visibilitychange', wake);
    return () => {
      mounted.current = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', wake);
      stopSounds();
    };
  }, []);
  useEffect(() => {
    setPlan(savedPlan(current.current.draft_plan));
    setPlanEpoch(`${match.id}:${match.round}`);
    setSelected(null);
    setMoving(null);
    setNow(Date.now());
  }, [match.id, match.round]);
  function skipReplay() {
    stopSounds();
    replayingRef.current = false;
    setPlayback(null);
    setNow(Date.now());
  }
  useEffect(() => {
    if (!frame) return;
    if (frame.enteringIds.length) playSound('place');
    const frameStartsAt = frameEndsAt - frame.durationMs;
    const strikeSchedule = frame.attack ? buildAttackStrikes(frame.attack, frame.durationMs) : [];
    const schedulingTime = Date.now();
    const attacker = frame.attack?.side
      ? frame.sides[frame.attack.side].lanes.find((card) => card?.id === frame.attack?.card_id)
      : undefined;
    const elementalSound = frame.attack
      ? getElementAttackSound(
          frame.attack,
          attacker ?? undefined,
          Math.max(0, schedulingTime - frameStartsAt),
          frame.durationMs,
        )
      : null;
    const cancelElement = elementalSound
      ? playElementAttack(elementalSound.element, elementalSound.delay, elementalSound.duration)
      : undefined;
    const pendingStrikes = strikeSchedule.filter((strike) => frameStartsAt + strike.impactMs >= schedulingTime);
    const cancelStrikes = playAttackStrikes(
      pendingStrikes.map((strike) => ({
        delay: (frameStartsAt + strike.impactMs - schedulingTime) / 1000,
        blocked: strike.kind === 'barrier' || strike.kind === 'guard' || strike.kind === 'shield',
      })),
    );
    if (frame.dyingIds.length) playSound('death', 0.12);
    if (frame.events.some((event) => (event.type === 'rest' || event.item_type === 'heal') && (event.amount ?? 0) > 0))
      playSound('heal');
    if (frame.events.some((event) => event.type === 'item' && event.item_type === 'shield')) playSound('ward');
    if (frame.phase === 'boss') playSound('warning');
    if (frame.phase === 'summary' && match.status === 'finished')
      playSound(match.winner === 'player' ? 'win' : match.winner === 'draw' ? 'draw' : 'loss');
    const timer = window.setTimeout(
      () => {
        setNow(Date.now());
      },
      Math.max(0, frameEndsAt - Date.now()) + 1,
    );
    const impactTimers = pendingStrikes.map((strike) =>
      window.setTimeout(() => setNow(Date.now()), Math.max(0, frameStartsAt + strike.impactMs - Date.now()) + 1),
    );
    return () => {
      window.clearTimeout(timer);
      impactTimers.forEach((impactTimer) => window.clearTimeout(impactTimer));
      cancelStrikes();
      cancelElement?.();
    };
  }, [frame, frameEndsAt, match.status, match.winner]);
  useEffect(() => {
    if (playback && !frame) setPlayback(null);
  }, [playback, frame]);
  useEffect(() => {
    if (frame?.activeLane === undefined) return;
    const scroller = battlefield.current?.querySelector<HTMLElement>('.battle-board-scroll');
    const lane = scroller?.querySelector<HTMLElement>(`.enemy-lanes .lane[data-lane="${frame.activeLane + 1}"]`);
    if (scroller && lane && scroller.scrollWidth > scroller.clientWidth) {
      const laneRect = lane.getBoundingClientRect();
      const scrollRect = scroller.getBoundingClientRect();
      scroller.scrollTo({
        left: scroller.scrollLeft + laneRect.left - scrollRect.left - (scrollRect.width - laneRect.width) / 2,
        behavior: 'instant',
      });
    }
  }, [frame?.activeLane]);
  function accept(next: Match) {
    const previous = current.current;
    if (!mounted.current || next.id !== previous.id || next.round < previous.round) return;
    if (previous.status === 'finished') return;
    if (next.round === previous.round && next.status === previous.status) {
      if (next.mode === 'war' && next.submitted !== previous.submitted) {
        current.current = next;
        callbacks.current.setMatch(next);
        if (next.submitted) setSaveStatus('Plan locked — waiting for opponent');
      }
      return;
    }
    if (previous.status === 'active' && next.status === 'finished') {
      const properties = completedBattleAnalyticsProperties(next);
      trackProductEvent('battle_completed', properties);
      if (next.crest_earned)
        trackProductEvent('crest_earned', {
          ...properties,
          edition_id: next.crest_earned.edition_id,
        });
    }
    const nextPlayback = playbackFor(next, previous);
    handDraws.current.receive(previous, next);
    dispatchResult({type: 'received', previous, next});
    if (nextPlayback) {
      replayingRef.current = true;
      setNow(Date.now());
      setPlayback(nextPlayback);
      setSelected(null);
      setHistoryOpen(false);
      setConcede(false);
    } else playMatchTransition(previous, next);
    current.current = next;
    callbacks.current.setMatch(next);
    if (next.status === 'finished')
      void callbacks.current.refresh().catch((error) => callbacks.current.notify(error.message));
  }
  useEffect(() => {
    if (replaying || match.status !== 'active' || match.submitted || planEpoch !== epoch) return;
    const revision = ++saveRevision.current;
    const planSnapshot = plan;
    const savedId = match.id;
    const savedRound = match.round;
    setSaveStatus('Saving plan…');
    draftQueue.current = draftQueue.current
      .catch(() => {})
      .then(async () => {
        if (
          current.current.id !== savedId ||
          current.current.round !== savedRound ||
          current.current.status !== 'active' ||
          replayingRef.current ||
          current.current.submitted
        )
          return;
        try {
          const next = await api<Match>(`${battleEndpoint(current.current)}/draft`, 'POST', {
            ...planSnapshot,
            round: savedRound,
          });
          if (mounted.current) {
            if (revision === saveRevision.current) setSaveStatus('Plan saved');
            accept(next);
          }
        } catch (error) {
          if (
            mounted.current &&
            revision === saveRevision.current &&
            current.current.round === savedRound &&
            (error as {status?: number}).status !== 409
          ) {
            setSaveStatus('Plan not saved — retry Engage');
            callbacks.current.notify((error as Error).message);
          }
        }
      });
  }, [plan, planEpoch, epoch, match.id, match.round, match.status, match.submitted, replaying]);
  useEffect(() => {
    if (match.status !== 'active') return;
    let cancelled = false;
    let polling = false;
    const poll = async () => {
      if (polling || committing.current || replayingRef.current) return;
      polling = true;
      try {
        const next = await api<Match>(battleEndpoint(current.current));
        if (!cancelled) accept(next);
      } catch (error) {
        if (!cancelled) setSaveStatus('Connection interrupted — retrying');
      } finally {
        polling = false;
      }
    };
    const timer = window.setInterval(poll, 1000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [match.id, match.status]);
  async function submit() {
    if (committing.current || replayingRef.current || current.current.status !== 'active' || current.current.submitted)
      return;
    committing.current = true;
    setSelected(null);
    setMoving(null);
    playSound('lock');
    setBusy(true);
    const submitted = current.current;
    try {
      await draftQueue.current;
      if (
        current.current.id !== submitted.id ||
        current.current.round !== submitted.round ||
        current.current.submitted ||
        current.current.status !== 'active' ||
        replayingRef.current
      )
        return;
      const properties = planAnalyticsProperties(submitted, activePlan, spent, Date.now());
      const next = await api<Match>(`${battleEndpoint(submitted)}/plan`, 'POST', {
        ...activePlan,
        round: submitted.round,
      });
      // A timed-out request returns the resolved saved plan without accepting
      // these orders. Do not count that response as a successful lock-in.
      trackProductEvent(next.notice ? 'round_plan_expired' : 'round_plan_submitted', properties);
      accept(next);
      if (next.notice) notify(next.notice);
    } catch (error) {
      notify((error as Error).message);
      try {
        accept(await api<Match>(battleEndpoint(submitted)));
      } catch {
        // The regular poll retries recovery while retaining the current draft.
      }
    } finally {
      committing.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  function place(lane: number, character: CardData | null = selected) {
    if (movingCard) {
      if (controlsLocked || finished || seconds <= 0) return;
      setPlan((value) => moveDraftPlacement(value, board, movingCard.id, lane));
      if (!board[lane]) {
        setMoving(null);
        playSound('place');
      }
      return;
    }
    if (
      controlsLocked ||
      finished ||
      !character ||
      character.type !== 'character' ||
      board[lane] ||
      used.has(character.id) ||
      !hand.some((entry) => entry.id === character.id)
    )
      return;
    if (character.play_cost > remaining) {
      notify(playEnergyMessage(character, remaining, match.round));
      return;
    }
    playSound('place');
    setPlan((value) => ({
      ...value,
      placements: [...value.placements, {card_id: character.id, lane}],
    }));
    setSelected(null);
    window.requestAnimationFrame(() => {
      battlefield.current
        ?.querySelector<HTMLElement>(`.player-lanes .lane[data-lane="${lane + 1}"] .lane-actions`)
        ?.scrollIntoView({
          block: 'nearest',
          inline: 'nearest',
          behavior: 'instant',
        });
    });
  }
  function startDrag(event: PointerEvent<HTMLButtonElement>, handCard: CardData) {
    if (!dragEnabled || event.button !== 0 || !event.isPrimary || dragSession.current || used.has(handCard.id)) return;
    dragSession.current = {
      id: handCard.id,
      epoch,
      x: event.clientX,
      y: event.clientY,
      pointerId: event.pointerId,
      source: event.currentTarget,
      started: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function dropAction(lane: number, handCard: CardData) {
    return getHandDropAction(
      {
        hand,
        board,
        plan: activePlan,
        remainingEnergy: remaining,
        enabled: dragEnabled,
      },
      handCard.id,
      lane,
    );
  }
  function canDrop(lane: number, handCard = draggedCard) {
    return !!handCard && dropAction(lane, handCard).type !== 'invalid';
  }
  function laneAt(x: number, y: number, handCard: CardData) {
    const target = document.elementFromPoint(x, y)?.closest<HTMLElement>('.player-lanes .lane[data-lane]');
    const lane = Number(target?.dataset.lane) - 1;
    return target && battlefield.current?.contains(target) && canDrop(lane, handCard) ? lane : null;
  }
  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const session = dragSession.current;
    if (!session || session.pointerId !== event.pointerId) return;
    const handCard = hand.find((entry) => entry.id === session.id);
    if (!dragEnabled || session.epoch !== epoch || !handCard || used.has(handCard.id)) {
      endDrag();
      return;
    }
    // Small pointer movements remain ordinary clicks; native scrolling cancels touch drags.
    if (!session.started) {
      if (Math.hypot(event.clientX - session.x, event.clientY - session.y) < 8) return;
      session.started = true;
      if (handCard.play_cost > remaining) {
        notify(playEnergyMessage(handCard, remaining, match.round));
        endDrag();
        return;
      }
      setSelected(handCard);
      playSound('select');
    }
    event.preventDefault();
    setDrag({id: session.id, epoch, x: event.clientX, y: event.clientY});
    setDropLane(laneAt(event.clientX, event.clientY, handCard));
  }
  function finishDrag(event: PointerEvent<HTMLButtonElement>) {
    const session = dragSession.current;
    if (!session || session.pointerId !== event.pointerId) return;
    if (session.started && session.epoch === epoch) {
      event.preventDefault();
      const handCard = hand.find((entry) => entry.id === session.id);
      const lane = handCard ? laneAt(event.clientX, event.clientY, handCard) : null;
      if (handCard && lane !== null) {
        if (handCard.type === 'character') place(lane, handCard);
        else if (board[lane]) attach(board[lane]!, handCard);
      }
    }
    endDrag();
  }
  function cancelDrag(event: PointerEvent<HTMLButtonElement>) {
    if (dragSession.current?.pointerId === event.pointerId) endDrag();
  }
  function attach(target: CardData, item: CardData | null = selected) {
    if (!item || item.type !== 'item') return;
    if (item.play_cost > remaining) {
      notify(playEnergyMessage(item, remaining, match.round));
      return;
    }
    const action = dropAction(
      board.findIndex((entry) => entry?.id === target.id),
      item,
    );
    if (action.type !== 'attachment') {
      if (action.type === 'invalid' && action.message) notify(action.message);
      return;
    }
    playSound('place');
    setPlan((value) => ({
      ...value,
      items: [...value.items, {card_id: action.card_id, target_id: action.target_id}],
    }));
    setSelected(null);
  }
  function order(character: CardData, nextOrder: Order) {
    if (controlsLocked || finished || seconds <= 0) return;
    const previousOrder = activePlan.orders[character.id];
    if (!canAffordOrder(character.attack_cost, previousOrder, nextOrder, remaining)) {
      const available = remaining + orderCost(character.attack_cost, previousOrder);
      notify(
        `${character.name}: ${nextOrder === 'attack' ? 'Attack' : 'Guard'} costs ${orderCost(character.attack_cost, nextOrder)} energy; ${available} is available after replacing this character’s order. Next round starts with ${nextEnergy} energy.`,
      );
      return;
    }
    if ((previousOrder || 'rest') === nextOrder) return;
    playSound('select');
    setPlan((value) => ({
      ...value,
      orders: {...value.orders, [character.id]: nextOrder},
    }));
  }
  async function surrender() {
    if (committing.current) return;
    committing.current = true;
    setBusy(true);
    try {
      await draftQueue.current;
      const next = await api<Match>(`${battleEndpoint(match)}/concede`, 'POST', {});
      accept(next);
      setConcede(false);
    } catch (error) {
      notify((error as Error).message);
    } finally {
      committing.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  function replayLaneClass(character: CardData | null, lane: number) {
    if (!frame) return '';
    return [
      frame.activeLane === lane ? 'replay-active-lane' : '',
      character && frame.enteringIds.includes(character.id) ? 'replay-entering' : '',
      character && frame.retreatingIds.includes(character.id) ? 'replay-retreating' : '',
      character && frame.dyingIds.includes(character.id) ? 'replay-dying' : '',
      character && frame.attack?.card_id === character.id ? 'replay-attacker' : '',
      character && frame.attack?.target_id === character.id ? 'replay-defender' : '',
    ]
      .filter(Boolean)
      .join(' ');
  }
  const shownMatch = frame
    ? {
        ...match,
        round: frame.round,
        status: 'active',
        sides: visibleSides ?? frame.sides,
        log: match.replay?.before.log ?? [],
      }
    : match;
  // A replay shows the boss rules of the round being replayed.
  const boss = (frame ? match.replay?.before.boss : undefined) ?? match.boss;
  const barrierLane = boss?.ability === 'orbital_barrier' && !finished ? boss.lane : undefined;
  const surgeTarget =
    boss?.ability === 'neural_surge' && boss.surging && !replaying && !finished
      ? surgeTargetId(board, activePlan.orders)
      : null;
  const siegeEvent = frame?.events.find((event) => event.type === 'fatigue');
  return (
    <div
      className={`battle-page ${finished ? 'finished' : 'active-battle'} ${replaying ? 'is-replaying' : ''}`}
      onClickCapture={(event) => {
        if (event.detail > 0 && Date.now() < suppressClickUntil.current) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && dragSession.current) {
          event.preventDefault();
          event.stopPropagation();
          endDrag();
          return;
        }
        if (event.key === 'Escape' && (selected || movingCard)) {
          setSelected(null);
          setMoving(null);
        }
        if (event.key === 'Escape' && historyOpen && !concede) {
          event.stopPropagation();
          closeHistory();
        }
      }}
    >
      {drag && draggedCard && (
        <div className="drag-card-preview" aria-hidden="true" style={{left: drag.x, top: drag.y}}>
          <CharacterArt name={draggedCard.name} element={draggedCard.element} item={draggedCard.type === 'item'} />
          <strong>{draggedCard.name}</strong>
          <span>
            {draggedCard.play_cost} energy ·{' '}
            {draggedCard.type === 'item' ? 'Drop onto one of your characters' : 'Drop into an empty lane'}
          </span>
        </div>
      )}
      {match.chapter_id && (
        <p className="battle-chapter-context">
          <ShieldCheck size={14} />
          {match.chapter_name} · Stage {match.stage_number}: {match.stage_name}
        </p>
      )}
      {boss && !finished && (
        <div
          className={`boss-banner boss-${boss.ability}${boss.active || boss.surging ? ' is-charged' : ''}`}
          role="note"
          aria-label={`Boss ability: ${boss.name}. ${boss.description ?? ''}`}
        >
          <span className="boss-banner-icon" aria-hidden="true">
            {boss.ability === 'neural_surge' ? (
              <Zap size={17} />
            ) : boss.ability === 'orbital_barrier' ? (
              <Shield size={17} />
            ) : (
              <Crown size={17} />
            )}
          </span>
          <span className="boss-banner-copy">
            <span className="boss-banner-kicker">Boss ability</span>
            <b>{boss.name}</b>
            <span className="boss-banner-status">{bossStatus(boss)}</span>
          </span>
          {boss.summary && (
            <small className="boss-banner-rule" title={boss.description}>
              {boss.summary}
            </small>
          )}
        </div>
      )}
      <div className="battle-top">
        <button className="text-button" disabled={busy} onClick={onExit}>
          <ArrowLeft size={16} />{' '}
          {match.mode === 'war'
            ? 'Back to the alliance'
            : match.chapter_id
              ? 'Back to the chapter'
              : 'Back to the keep'}
        </button>
        <div className="battle-round">
          <span className="eyebrow">
            {finished ? 'MATCH COMPLETE' : replaying ? 'PLANS LOCKED · ROUND REPLAY' : 'HIDDEN PLAN PHASE'}
          </span>
          <h2>
            {finished ? (
              match.winner === 'player' ? (
                'Your fort still stands.'
              ) : match.winner === 'draw' ? (
                'A mutual catastrophe.'
              ) : (
                'A tale for another day.'
              )
            ) : (
              <>
                Round {shownMatch.round}
                <span>/ Defend your fort</span>
              </>
            )}
          </h2>
        </div>
        <div className="battle-top-actions">
          <button
            className="text-button"
            ref={historyToggle}
            aria-expanded={historyOpen}
            aria-controls="battle-log-drawer"
            disabled={replaying}
            onClick={() => setHistoryOpen((open) => !open)}
          >
            <BookOpen size={15} /> Combat log
          </button>
          {!finished && (
            <button
              className="text-button muted"
              disabled={controlsLocked}
              onClick={() => {
                setHistoryOpen(false);
                setConcede(true);
              }}
            >
              <Flag size={14} /> Concede
            </button>
          )}
        </div>
      </div>
      <ElementMatchups />
      {!finished && (
        <SiegeNotice
          round={shownMatch.round}
          startRound={match.siege_start_round}
          resolved={frame?.phase === 'siege' || frame?.phase === 'summary'}
        />
      )}
      {finished && (
        <div className="match-result">
          <Sparkles size={25} />
          <div>
            <b>{match.winner === 'player' ? 'Victory!' : match.winner === 'draw' ? 'Draw' : 'Defeat'}</b>
            <p>
              All your characters return at full health. Survivors keep their earned experience; used items are
              consumed.
              {match.coin_reward ? ` This victory earned ${match.coin_reward.amount} coins.` : ''}
            </p>
          </div>
          <button className="button primary" onClick={onExit}>
            {match.mode === 'war'
              ? 'Return to the alliance'
              : match.chapter_id
                ? 'Return to the chapter'
                : 'Return to the keep'}
          </button>
        </div>
      )}
      {finished && result.matchId === match.id && result.phase === 'visible' && (
        <BattleResult
          match={match}
          onReview={() => dispatchResult({type: 'dismiss', matchId: match.id})}
          onExit={onExit}
          onContinue={onContinue}
          returnFocus={historyToggle}
        />
      )}
      <div
        className="battle-log-drawer"
        id="battle-log-drawer"
        role="dialog"
        aria-label="Battle combat log"
        hidden={!historyOpen}
      >
        <button className="battle-log-close" ref={historyClose} aria-label="Close combat log" onClick={closeHistory}>
          <X size={18} />
        </button>
        <CombatHistory key={match.id} match={shownMatch} />
      </div>
      <div className="battle-layout" ref={battleLayout}>
        <div className="battle-stage">
          {frame ? (
            <ReplayStatusBar frame={frame} elapsedMs={frameElapsed} onSkip={skipReplay} />
          ) : (
            <CombatRecap match={match} onOpenHistory={() => setHistoryOpen(true)} />
          )}
          {!finished && !replaying && (
            <div className="battle-selection-bar" role="status">
              <strong className="selection-energy">
                <Zap size={17} aria-hidden="true" /> {remaining} energy left
              </strong>
              <span>
                {movingCard ? (
                  <>
                    <b>Move {movingCard.name}</b> · Choose an empty lane. No extra energy.
                  </>
                ) : selected ? (
                  <>
                    <b>{selected.name}</b> · {selected.play_cost} energy to play
                    {selected.play_cost > remaining
                      ? ` · Needs ${selected.play_cost - remaining} more`
                      : selected.type === 'item'
                        ? ' · Choose your character'
                        : ' · Choose an empty lane'}
                  </>
                ) : (
                  'Choose a card below, then a highlighted lane on your side.'
                )}
              </span>
              {(selected || movingCard) && (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    setSelected(null);
                    setMoving(null);
                  }}
                >
                  <X size={14} aria-hidden="true" /> Clear
                </button>
              )}
            </div>
          )}
          <div className={`battlefield${frame?.phase === 'boss' ? ' boss-moment' : ''}`} ref={battlefield}>
            {frame && <AttackEffect key={frame.id} frame={frame} elapsedMs={frameElapsed} boardRef={battlefield} />}
            <p className="battle-scroll-hint" aria-hidden="true">
              <ArrowLeft size={12} /> Swipe across to see all four lanes <ArrowRight size={12} />
            </p>
            <div
              className="battle-board-scroll"
              role="region"
              aria-label="Four battle lanes. Scroll horizontally on small screens."
              tabIndex={0}
            >
              <div className="battle-board">
                <div
                  className={`arena-strongholds battle-fort-row enemy-fort-row ph-no-capture ph-mask${!replaying && board.some((card, lane) => card && activePlan.orders[card.id] === 'attack' && !enemy.lanes[lane]) ? ' planned-fort-target' : ''}`}
                >
                  <FortStronghold
                    side="opponent"
                    name={match.opponent_name}
                    health={enemy.fort}
                    siegeDamage={siegeEvent && siegeHealthLost(siegeEvent, 'opponent')}
                    deckCount={enemy.deck_count}
                    handCount={enemy.hand_count ?? 0}
                    benchCount={enemy.bench?.length || 0}
                    boss={finished ? null : boss}
                  />
                </div>
                <div className="battle-lanes enemy-lanes">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      className={`lane ${!replaying && board[i] && activePlan.orders[board[i]!.id] === 'attack' ? 'planned-attack-target' : ''} ${replayLaneClass(enemy.lanes[i], i)} ${barrierLane === i ? 'boss-barrier-lane' : ''}`}
                      data-lane={i + 1}
                      role="group"
                      aria-label={`Enemy lane ${i + 1}${barrierLane === i ? `, shielded by the ${boss?.name}: your attacks here deal ${boss?.amount} less damage` : ''}`}
                      key={i}
                    >
                      <span className="battle-lane-label">Enemy · Lane {i + 1}</span>
                      {barrierLane === i && (
                        <span className="boss-lane-tag" aria-hidden="true">
                          <Shield size={12} /> Barrier −{boss?.amount}
                        </span>
                      )}
                      {enemy.lanes[i] ? (
                        <>
                          <GameCard card={enemy.lanes[i]!} compact />
                          {frame && (
                            <LaneReplayBadge
                              frame={frame}
                              nextFrame={nextFrame}
                              elapsedMs={frameElapsed}
                              card={enemy.lanes[i]!}
                              side="opponent"
                              lane={i}
                            />
                          )}
                        </>
                      ) : (
                        <div className="lane-empty">
                          <Shield size={27} />
                          <small>Enemy lane open</small>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div className="battle-lanes player-lanes">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      className={`lane ${movingCard && !board[i] ? 'placeable' : ''} ${movingCard?.id === board[i]?.id ? 'moving-placement' : ''} ${replayLaneClass(board[i], i)} ${selected?.type === 'character' && canDrop(i, selected) ? 'placeable' : ''} ${selected?.type === 'item' && canDrop(i, selected) ? 'attachable' : ''} ${dropLane === i && canDrop(i) ? 'drop-target' : ''} ${surgeTarget && surgeTarget === board[i]?.id ? 'boss-surge-lane' : ''}`}
                      data-lane={i + 1}
                      role="group"
                      aria-label={`Your lane ${i + 1}`}
                      key={i}
                    >
                      <span className="battle-lane-label">Yours · Lane {i + 1}</span>
                      {board[i] ? (
                        <>
                          {surgeTarget === board[i]!.id && (
                            <span
                              className="boss-surge-target"
                              role="status"
                              title={`${boss?.name} will strike ${board[i]!.name} this round. Guard halves it; Ward absorbs it.`}
                            >
                              <Zap size={12} aria-hidden="true" /> Surge target · {boss?.amount} dmg
                            </span>
                          )}
                          <GameCard card={board[i]!} compact onClick={() => attach(board[i]!)} />
                          {frame && (
                            <LaneReplayBadge
                              frame={frame}
                              nextFrame={nextFrame}
                              elapsedMs={frameElapsed}
                              card={board[i]!}
                              side="player"
                              lane={i}
                            />
                          )}
                          <div className="lane-actions">
                            {!finished && !replaying && (
                              <CharacterOrders
                                character={board[i]!}
                                selectedOrder={activePlan.orders[board[i]!.id] || 'rest'}
                                remainingEnergy={remaining}
                                targetHint={attackTargetHint(i, enemy.lanes[i])}
                                disabled={controlsLocked || seconds <= 0}
                                onChange={(next) => order(board[i]!, next)}
                              />
                            )}
                          </div>
                          <div className="lane-attachments">
                            {activePlan.placements.some((p) => p.card_id === board[i]!.id) &&
                              !finished &&
                              !replaying && (
                                <div className="draft-placement-tools">
                                  <button
                                    disabled={controlsLocked || seconds <= 0 || !board.some((entry) => !entry)}
                                    type="button"
                                    className="undo-place move-placement"
                                    aria-pressed={movingCard?.id === board[i]!.id}
                                    aria-label={`Move ${board[i]!.name} to another empty lane before Engage`}
                                    onClick={() => {
                                      setSelected(null);
                                      setMoving(movingCard?.id === board[i]!.id ? null : {id: board[i]!.id, epoch});
                                    }}
                                  >
                                    <Move size={12} aria-hidden="true" /> Move
                                  </button>
                                  <button
                                    disabled={controlsLocked || seconds <= 0}
                                    type="button"
                                    className="undo-place"
                                    aria-label={`Return ${board[i]!.name} to your hand and refund its planned energy`}
                                    onClick={() => {
                                      const {id} = board[i]!;
                                      setPlan((p) => returnDraftPlacement(p, id));
                                      setMoving(null);
                                    }}
                                  >
                                    <Undo2 size={12} aria-hidden="true" /> Return to hand
                                  </button>
                                </div>
                              )}
                            {activePlan.items
                              .filter((p) => p.target_id === board[i]!.id)
                              .map((p) => (
                                <button
                                  disabled={controlsLocked || seconds <= 0}
                                  key={p.card_id}
                                  className="attached-item"
                                  title={`${findPlanCard(p.card_id)?.name || 'Item'} — click to remove`}
                                  aria-label={`Remove ${findPlanCard(p.card_id)?.name || 'item'} from ${board[i]!.name}`}
                                  onClick={() =>
                                    setPlan((prev) => ({
                                      ...prev,
                                      items: prev.items.filter((x) => x.card_id !== p.card_id),
                                    }))
                                  }
                                >
                                  {findPlanCard(p.card_id)?.item_type === 'heal'
                                    ? 'Heal'
                                    : findPlanCard(p.card_id)?.item_type === 'boost'
                                      ? 'Boost'
                                      : 'Ward'}
                                  <X size={11} />
                                </button>
                              ))}
                          </div>
                        </>
                      ) : (
                        <button
                          className="lane-empty"
                          aria-label={`${movingCard ? `Move ${movingCard.name}` : `Place ${selected?.type === 'character' ? selected.name : 'a character'}`} in lane ${i + 1}`}
                          onClick={() => place(i)}
                          disabled={
                            (!movingCard &&
                              (!selected || selected.type !== 'character' || selected.play_cost > remaining)) ||
                            finished ||
                            controlsLocked ||
                            seconds <= 0
                          }
                        >
                          <span className="placement-plus">+</span>
                          <small>
                            {movingCard
                              ? 'Move here'
                              : dropLane === i && canDrop(i)
                                ? 'Drop to deploy'
                                : selected?.type === 'character'
                                  ? selected.play_cost <= remaining
                                    ? 'Place here'
                                    : `Needs ${selected.play_cost} energy`
                                  : 'Choose a card in your hand'}
                          </small>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <div className="arena-strongholds battle-fort-row player-fort-row ph-no-capture ph-mask">
                  <FortStronghold
                    side="player"
                    name={match.fort_name}
                    imageUrl={match.fort_image_url}
                    health={player.fort}
                    siegeDamage={siegeEvent && siegeHealthLost(siegeEvent, 'player')}
                    deckCount={player.deck_count}
                    onInspectDeck={canInspectDeck ? () => setDeckOpen(true) : undefined}
                    handCount={hand.length}
                    benchCount={player.bench?.length || 0}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
        {!finished && (
          <>
            <aside className="battle-hand-panel" id="battle-hand-panel" aria-label="Your hand">
              <HandResizeHandle layoutRef={battleLayout} />
              <div className="hand-title">
                <div>
                  <h3>
                    Your hand <span>{hand.filter((c) => !used.has(c.id)).length}</span>
                  </h3>
                  <p>
                    {replaying
                      ? 'Plans are locked. Watch the round unfold on the battlefield.'
                      : selected
                        ? selected.play_cost > remaining
                          ? playEnergyMessage(selected, remaining, match.round)
                          : selected.type === 'character'
                            ? `Now select a highlighted lane on YOUR side to place ${selected.name}.`
                            : `Select one of your highlighted characters to use ${selected.name}.`
                        : deploymentHint ||
                          '1. Choose a card you can afford. 2. Select a highlighted lane on YOUR side. You can also drag cards.'}
                  </p>
                </div>
                <span>
                  <EyeOff size={15} /> Hidden from your opponent
                </span>
              </div>

              <div className="hand" ref={handList}>
                {shownHand.map((c) => (
                  <div
                    className={`hand-card-slot ${c.play_cost > remaining ? 'hand-card-unaffordable' : ''} ${arrivingDraw?.epoch === epoch && arrivingDraw.ids.includes(c.id) ? 'hand-card-arriving' : ''}`}
                    key={c.id}
                  >
                    {arrivingDraw?.epoch === epoch && arrivingDraw.ids.includes(c.id) && (
                      <span className="hand-draw-badge" role="status">
                        New draw<span className="sr-only">: {c.name}</span>
                      </span>
                    )}
                    <GameCard
                      card={c}
                      compact
                      battleHand
                      selected={selected?.id === c.id}
                      dragEnabled={dragEnabled}
                      dragging={draggedCard?.id === c.id}
                      onPointerDown={(event) => {
                        settleDraw(c.id);
                        setMoving(null);
                        startDrag(event, c);
                      }}
                      onPointerMove={moveDrag}
                      onPointerUp={finishDrag}
                      onPointerCancel={cancelDrag}
                      onLostPointerCapture={cancelDrag}
                      onClick={() => {
                        settleDraw(c.id);
                        if (!controlsLocked) {
                          playSound('select');
                          setMoving(null);
                          setSelected(selected?.id === c.id ? null : c);
                          if (selected?.id !== c.id && c.play_cost > remaining) {
                            notify(playEnergyMessage(c, remaining, match.round));
                          }
                        }
                      }}
                    />
                    <span className="hand-affordability">
                      {c.type === 'item' && !board.some(Boolean)
                        ? 'Needs a friendly character on your board'
                        : c.play_cost > remaining
                          ? `Need ${c.play_cost - remaining} more energy · ${remaining} left`
                          : `Ready to play · ${remaining - c.play_cost} energy left after playing`}
                    </span>
                  </div>
                ))}
                {shownHand.length === 0 && (
                  <p className="empty-hand">Your hand is empty. Give your characters their orders.</p>
                )}
              </div>
              <p className="hand-draw-rule">
                <Layers3 size={13} />
                <span>
                  Unplayed cards stay in your hand. Draw 1 to the front each new round while your draw pile has cards.
                </span>
              </p>
            </aside>
            <div className={`plan-controls${deploymentHint && !controlsLocked ? ' no-playable-cards' : ''}`}>
              <div
                className={`plan-timer-track ${seconds <= 10 ? 'urgent' : seconds <= 20 ? 'running-low' : ''}`}
                role="progressbar"
                aria-label={replaying ? 'Next round planning time reserved' : 'Planning time remaining'}
                aria-valuemin={0}
                aria-valuemax={planSeconds}
                aria-valuenow={Math.min(planSeconds, seconds)}
                aria-valuetext={`${seconds} seconds remaining`}
              >
                <div key={epoch} style={{width: `${timerPercent}%`}} />
              </div>
              <div className="energy-display">
                <Zap size={24} />
                <div>
                  <b>
                    {remaining} / {energy}
                    <small>{replaying ? ' energy ready' : ' energy left'}</small>
                  </b>
                  <span>
                    {replaying
                      ? 'Planning resumes after the replay'
                      : awaitingOpponent
                        ? 'Your plan is locked. Waiting for your opponent.'
                        : `Next round: ${nextEnergy} energy; no carryover.`}
                  </span>
                </div>
                <div
                  className="energy-dots"
                  role="meter"
                  aria-label="Available energy"
                  aria-valuemin={0}
                  aria-valuemax={energy}
                  aria-valuenow={remaining}
                >
                  {Array.from({length: energy}, (_, i) => (
                    <i className={i < remaining ? 'filled' : ''} key={i} />
                  ))}
                </div>
              </div>
              <div className="plan-tools">
                <div className={`timer ${seconds < 10 ? 'urgent' : ''}`}>
                  <Clock3 size={17} />
                  <b>{replaying ? <Lock size={17} /> : `${seconds}s`}</b>
                  <span>{replaying ? 'Watching round' : awaitingOpponent ? 'awaiting opponent' : 'to plan'}</span>
                  <small className="plan-save-status" role="status">
                    {replaying
                      ? `Your next ${planSeconds} seconds start after the replay`
                      : awaitingOpponent
                        ? 'Resolves when both plans lock or the timer expires'
                        : saveStatus}
                  </small>
                </div>
                <button
                  className="text-button"
                  onClick={() => {
                    setPlan(emptyPlan());
                    setSelected(null);
                    setMoving(null);
                  }}
                  disabled={controlsLocked}
                >
                  Reset plan
                </button>
              </div>
              <AsyncButton
                className="button primary engage-button"
                aria-describedby={deploymentHint && !controlsLocked ? 'no-playable-cards' : undefined}
                onClick={submit}
                loadingLabel="Engaging…"
                disabled={controlsLocked}
              >
                {controlsLocked ? (
                  <>
                    <Lock size={16} /> {awaitingOpponent ? 'Waiting for opponent' : 'Plan locked'}
                  </>
                ) : (
                  <>
                    <Swords size={20} aria-hidden="true" /> Engage
                  </>
                )}
              </AsyncButton>
              <p className="secret-plan-note">
                <EyeOff size={13} aria-hidden="true" /> Both sides choose in secret. Plans reveal together.
              </p>
              {deploymentHint && !controlsLocked ? (
                <div className="no-playable-notice" id="no-playable-cards" role="status">
                  <Zap size={20} aria-hidden="true" />
                  <div>
                    <strong>No cards to play this round</strong>
                    <span>{deploymentHint}</span>
                  </div>
                </div>
              ) : (
                <div className="plan-explainer" aria-live="polite">
                  <strong>
                    {replaying
                      ? 'Watch both plans resolve together.'
                      : `${activePlan.placements.length} to play · ${orderCounts.attack} attack · ${orderCounts.guard} guard · ${orderCounts.rest} rest${orderCounts.retreat ? ` · ${orderCounts.retreat} retreat` : ''}`}
                  </strong>
                  <span>
                    {replaying
                      ? 'When planning starts, choose fresh orders for each character.'
                      : deploymentHint
                        ? deploymentHint
                        : allRest
                          ? canStartAttack
                            ? 'All your characters will Rest. Choose Attack below a character to strike, or Engage to rest.'
                            : activePlan.placements.length
                              ? 'All your characters will Rest. Engage to recover health, or undo a placement to free energy for orders.'
                              : 'All your characters will Rest. Engage to recover health and refresh energy next round.'
                          : 'Orders reset to Rest each round. Characters only attack when you choose Attack.'}
                  </span>
                </div>
              )}
            </div>
          </>
        )}
      </div>
      <div className="battle-footnote">
        <Shield size={15} />{' '}
        {match.mode === 'war'
          ? 'War battles use your latest saved deck when they begin. Editing your deck affects future battles. Cards and items stay in your collection. Leaving this page does not cancel the battle.'
          : 'Your characters stay in your collection, even when defeated, and return at full health after battle. Used items are consumed.'}
      </div>
      {deckOpen && canInspectDeck && <RemainingDeckModal cards={remainingDeck} onClose={() => setDeckOpen(false)} />}
      {concede && (
        <div
          className="modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setConcede(false);
          }}
        >
          <div className="modal small" role="dialog" aria-modal="true" aria-label="Concede match">
            <button className="modal-close" onClick={() => setConcede(false)} aria-label="Close">
              <X />
            </button>
            <Flag size={30} />
            <h2>Live to fight another day.</h2>
            <p>
              {match.mode === 'war'
                ? 'Conceding eliminates you from this war. Your teammates can continue fighting. Your personal collection is unchanged.'
                : 'Conceding ends this match in a loss. All your characters return at full health, including defeated characters. Items used in this battle remain consumed.'}
            </p>
            <div className="modal-actions">
              <button className="button secondary" onClick={() => setConcede(false)}>
                Keep fighting
              </button>
              <AsyncButton className="button danger" disabled={busy} onClick={surrender} loadingLabel="Conceding…">
                Concede match
              </AsyncButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
