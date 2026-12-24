import {type CSSProperties, type RefObject, useCallback, useEffect, useId, useRef, useState} from 'react';
import {Crown, Eye, Flag, Flame, Heart, LogOut, Shield, SkipForward, Skull, Sparkles, Swords, Zap} from 'lucide-react';

import type {CardData, CombatEvent, Order} from './api';
import {buildAttackStrikes, getAttackElement, getAttackImpactSummary, getElementAdvantage} from './attackPresentation';
import type {ReplayFrame} from './battleReplay';
import {HitAura, type HitBox} from './HitAura';

import './element-advantage.css';

type BattleSide = 'player' | 'opponent';

export function ReplayStatusBar({
  frame,
  onSkip,
  elapsedMs = 0,
}: {
  frame: ReplayFrame;
  onSkip: () => void;
  elapsedMs?: number;
}) {
  const reveal = frame.phase === 'reveal';
  const lane = frame.activeLane;
  const hasLane = typeof lane === 'number' && lane >= 0 && lane < 4;
  const impact = frame.attack
    ? getAttackImpactSummary(frame.attack, frame.reducedMotion ? frame.durationMs : elapsedMs, frame.durationMs)
    : null;
  const attackCards = frame.attack
    ? Object.values(frame.sides)
        .flatMap((side) => side.lanes)
        .filter(Boolean)
    : [];
  const advantage = frame.attack
    ? getElementAdvantage(
        frame.attack,
        attackCards.find((card) => card?.id === frame.attack?.card_id) ?? undefined,
        attackCards.find((card) => card?.id === frame.attack?.target_id) ?? undefined,
      )
    : null;
  const strikeCountLabel = impact
    ? `${impact.landed} of ${impact.total} strikes landed; ${impact.damage} damage, ${impact.barrier ? `${impact.barrier} stopped by the barrier, ` : ''}${impact.guard} guarded, ${impact.shield} absorbed by Ward`
    : '';
  const fortStrike = frame.attack?.source_type === 'fort';
  const shortName = (name?: string) => name?.replace(/^(Old Man|Big)\s+/, '').split(' ')[0] || 'Character';
  const actor = (event: CombatEvent) => `${event.side === 'player' ? 'Your' : 'Enemy'} ${shortName(event.card_name)}`;
  const describeCount = (count: number, singular: string, plural = `${singular}s`) =>
    count ? `${count} ${count === 1 ? singular : plural}` : '';
  let {description} = frame;
  if (frame.attack && frame.reducedMotion && impact) {
    const {attack} = frame;
    const targetSide = attack.target_side ?? (attack.side === 'player' ? 'opponent' : 'player');
    const target =
      attack.target_type === 'fort' || attack.target_id === null
        ? `${targetSide === 'player' ? 'your' : 'enemy'} fort`
        : `${targetSide === 'player' ? 'your' : 'enemy'} ${attack.target_name || 'character'}`;
    description = [
      `${attack.side === 'player' ? 'Your' : 'Enemy'} ${attack.card_name || 'character'} attacks ${target}: ${impact.damage} health lost`,
      impact.guard ? `Guard blocked ${impact.guard}` : '',
      impact.shield ? `Ward absorbed ${impact.shield}` : '',
      impact.barrier ? `barrier blocked ${impact.barrier}` : '',
    ]
      .filter(Boolean)
      .join(' · ');
  } else if (frame.phase === 'deployment') {
    description = [
      describeCount(frame.enteringIds.length, 'arrival'),
      describeCount(frame.retreatingIds.length, 'retreat'),
    ]
      .filter(Boolean)
      .join(' · ');
  } else if (frame.phase === 'preparation') {
    if (frame.events.length === 1) {
      const event = frame.events[0];
      description =
        event.type === 'item'
          ? `${event.card_name || 'Item'} → ${shortName(event.target_name)}`
          : event.type === 'guard'
            ? `${actor(event)} guards`
            : `${actor(event)} rests${event.amount ? ` · +${event.amount} health` : ''}`;
    } else {
      description = [
        describeCount(frame.events.filter((event) => event.type === 'item').length, 'item'),
        describeCount(frame.events.filter((event) => event.type === 'rest').length, 'resting', 'resting'),
        describeCount(frame.events.filter((event) => event.type === 'guard').length, 'guarding', 'guarding'),
      ]
        .filter(Boolean)
        .join(' · ');
    }
  } else if (frame.phase === 'death') {
    const fallen = frame.events.filter((event) => event.type === 'death');
    description = fallen.slice(0, 2).map(actor).join(' · ');
    if (fallen.length > 2) description += ` · +${fallen.length - 2} fallen`;
  }
  const title = reveal
    ? 'Reveal Plans'
    : frame.phase === 'attack' && hasLane
      ? `Lane ${lane + 1} · ${fortStrike ? frame.attack?.card_name || 'Enemy fort' : shortName(frame.attack?.card_name)}`
      : frame.title;
  const Icon = reveal
    ? Eye
    : frame.phase === 'siege'
      ? Flame
      : frame.phase === 'death'
        ? Skull
        : frame.phase === 'deployment'
          ? Sparkles
          : frame.phase === 'summary'
            ? Flag
            : frame.phase === 'boss'
              ? Crown
              : fortStrike
                ? Zap
                : Swords;
  return (
    <div
      className={`combat-recap battle-replay-status${frame.phase === 'siege' ? ' is-siege' : ''}${frame.reducedMotion ? ' is-reduced-motion' : ''}`}
    >
      <Icon size={18} aria-hidden="true" />
      <div className="replay-copy" role="status" aria-live="polite" aria-atomic="true">
        <strong>{title}</strong>
        {frame.reducedMotion && <small className="replay-motion-label">Reduced motion · Combat recap</small>}
        <p title={description}>{description}</p>
        {advantage && (
          <span className="element-advantage-status" title={advantage.calculation}>
            <Sparkles size={12} aria-hidden="true" />
            <b>{advantage.label}</b>
            <span>before defenses</span>
          </span>
        )}
      </div>
      <div className="replay-status-controls">
        <div
          className="replay-lane-progress"
          aria-label={hasLane ? `Resolving lane ${lane + 1} of 4` : `Round ${frame.round} resolution`}
        >
          {Array.from({length: 4}, (_, index) => (
            <i
              key={index}
              aria-hidden="true"
              className={hasLane ? (index === lane ? 'is-active' : index < lane ? 'is-complete' : '') : ''}
            />
          ))}
          {frame.attack ? (
            <span
              className="replay-hit-count"
              role="status"
              aria-live="polite"
              aria-atomic="true"
              aria-label={frame.reducedMotion ? description : strikeCountLabel}
            >
              {frame.reducedMotion ? (
                <>
                  <b>{impact?.damage ?? 0}</b> damage
                </>
              ) : (
                <>
                  <b>{impact?.landed ?? 0}</b> / {impact?.total ?? 0} strikes
                </>
              )}
            </span>
          ) : (
            <span>{hasLane ? `Lane ${lane + 1} / 4` : `Round ${frame.round}`}</span>
          )}
        </div>
        <button
          className="replay-skip"
          type="button"
          onClick={onSkip}
          aria-label={frame.reducedMotion ? 'Skip remaining round recap' : 'Skip remaining round animations'}
        >
          <SkipForward size={12} aria-hidden="true" />
          <span>
            {frame.reducedMotion ? (
              'Continue'
            ) : (
              <>
                Skip<span className="replay-skip-extra"> animations</span>
              </>
            )}
          </span>
        </button>
      </div>
    </div>
  );
}

interface Point {
  x: number;
  y: number;
}
interface AttackGeometry {
  frameId: string;
  width: number;
  height: number;
  source: Point;
  target: Point;
  targetBox: HitBox;
  bend: Point;
  path: string;
}
type ProjectileKind = 'water' | 'milk' | 'ale' | 'fire' | 'lightning' | 'nature' | 'claw';

function attackTheme(frame: ReplayFrame) {
  const {attack} = frame;
  if (attack?.source_type === 'fort')
    return attack.card_element === 'lightning'
      ? {kind: 'lightning' as ProjectileKind, color: '#d5b4ff'}
      : {kind: 'fire' as ProjectileKind, color: '#ffb269'};
  const source = attack?.side ? frame.sides[attack.side] : undefined;
  const card = source?.lanes.find((entry) => entry?.id === attack?.card_id);
  const name = (attack?.card_name || card?.name || '').toLowerCase();
  if (name.includes('brenda')) return {kind: 'milk' as ProjectileKind, color: '#fff9e6'};
  if (/rufus|innkeeper/.test(name)) return {kind: 'ale' as ProjectileKind, color: '#f3c46e'};
  if (name.includes('bear')) return {kind: 'claw' as ProjectileKind, color: '#d9e2af'};
  switch (card?.element?.toLowerCase()) {
    case 'water':
      return {kind: 'water' as ProjectileKind, color: '#92e5ef'};
    case 'fire':
      return {kind: 'fire' as ProjectileKind, color: '#ffb269'};
    case 'lightning':
      return {kind: 'lightning' as ProjectileKind, color: '#d5b4ff'};
    default:
      return {kind: 'nature' as ProjectileKind, color: '#b4dc8c'};
  }
}

function Projectile({kind}: {kind: ProjectileKind}) {
  if (kind === 'lightning') {
    return <path d="M-16 1 -2-6 -4-1 16-1 1 7 3 2Z" fill="currentColor" />;
  }
  if (kind === 'claw') {
    return (
      <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
        <path d="M-7-11Q0 0-6 11M0-13Q7 0 1 13M7-10Q13 0 8 10" />
      </g>
    );
  }
  if (kind === 'nature') {
    return (
      <g fill="currentColor">
        <path d="M-13 0Q0-13 13 0 0 13-13 0Z" />
        <path d="M-9 0H9" fill="none" stroke="#4e723e" strokeWidth="1" />
      </g>
    );
  }
  if (kind === 'fire') {
    return (
      <g>
        <path d="M14 0Q3-10-13-6L-6-1-16 3Q4 11 14 0Z" fill="currentColor" />
        <path d="M10 0Q1-5-6 0 2 6 10 0Z" fill="#fff2b8" />
      </g>
    );
  }
  return (
    <g>
      <path d="M-13 0C-4-9 9-8 10 0 9 8-4 9-13 0Z" fill="currentColor" />
      <ellipse cx="3" cy="-2" rx="3" ry="1.7" fill="#fff" opacity=".65" />
    </g>
  );
}

/** A stationary result on the actual target; no moving SVG or flash sequence. */
export function ReducedMotionAttackImpact({
  attack,
  box,
  arenaWidth,
}: {
  attack: CombatEvent;
  box: HitBox;
  arenaWidth: number;
}) {
  const result = getAttackImpactSummary(attack, 1100, 1100);
  const blocked = result.guard + result.shield + result.barrier;
  const label = result.damage ? `−${result.damage} HP` : blocked ? 'Blocked' : 'No damage';
  const detail = [
    result.guard ? `Guard ${result.guard}` : '',
    result.shield ? `Ward ${result.shield}` : '',
    result.barrier ? `Barrier ${result.barrier}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const width = Math.min(150, Math.max(96, arenaWidth - 8));
  const left = Math.max(4, Math.min(arenaWidth - width - 4, box.x + (box.width - width) / 2));
  const top = Math.max(4, box.y + box.height / 2 - 23);
  return (
    <g className="replay-still-impact">
      <rect className="replay-still-target" x={box.x} y={box.y} width={box.width} height={box.height} rx={box.radius} />
      <rect className="replay-still-label-bg" x={left} y={top} width={width} height={detail ? 46 : 32} rx={5} />
      <text className="replay-still-label" x={left + width / 2} y={top + 22}>
        {label}
      </text>
      {detail && (
        <text className="replay-still-detail" x={left + width / 2} y={top + 38}>
          {detail}
        </text>
      )}
    </g>
  );
}

/** The beam follows rendered cards/forts, including horizontal lane scrolling. */
export function AttackEffect({
  frame,
  boardRef,
  elapsedMs = 0,
}: {
  frame: ReplayFrame;
  boardRef: RefObject<HTMLElement | null>;
  elapsedMs?: number;
}) {
  // CSS and SMIL delays are fixed for this mount, never recalculated on a hit tick.
  const mountedFrame = useRef<{
    id: string;
    elapsedMs: number;
    mountedAt: number;
    svgElapsedMs?: number;
  }>({id: frame.id, elapsedMs, mountedAt: performance.now()});
  if (mountedFrame.current.id !== frame.id)
    mountedFrame.current = {
      id: frame.id,
      elapsedMs,
      mountedAt: performance.now(),
    };
  const startSvgClock = useCallback((svg: SVGSVGElement | null) => {
    // Dynamic inline SVGs have their own clock; reset only on DOM attachment.
    svg?.setCurrentTime?.(0);
  }, []);
  const [geometry, setGeometry] = useState<AttackGeometry | null>(null);
  const effectId = useId().replace(/:/g, '');
  const {attack} = frame;
  useEffect(() => {
    const board = boardRef.current;
    if (!board || !attack?.side) {
      setGeometry(null);
      return;
    }
    const lane =
      attack.lane ??
      frame.activeLane ??
      frame.sides[attack.side].lanes.findIndex((card) => card?.id === attack.card_id);
    if (!Number.isInteger(lane) || lane < 0 || lane > 3) {
      setGeometry(null);
      return;
    }
    const laneSelector = (side: BattleSide) =>
      `.${side === 'player' ? 'player' : 'enemy'}-lanes .lane[data-lane="${lane + 1}"] .game-card`;
    // A boss fort strike launches from the stronghold, not from a lane card.
    const source =
      attack.source_type === 'fort'
        ? board.querySelector<HTMLElement>(`[data-fort-side="${attack.side}"] .stronghold-scene`)
        : board.querySelector<HTMLElement>(laneSelector(attack.side));
    const targetSide = attack.target_side || (attack.side === 'player' ? 'opponent' : 'player');
    const fort = attack.target_type === 'fort' || attack.target_id === null;
    const target = fort
      ? board.querySelector<HTMLElement>(`[data-fort-side="${targetSide}"] .stronghold-scene`) ||
        board.querySelector<HTMLElement>(`[data-fort-side="${targetSide}"]`)
      : board.querySelector<HTMLElement>(laneSelector(targetSide));
    if (!source || !target) {
      setGeometry(null);
      return;
    }
    let alive = true;
    const measure = () => {
      if (!alive) return;
      const arena = board.getBoundingClientRect();
      if (arena.width <= 0 || arena.height <= 0) return;
      const center = (element: HTMLElement): Point => {
        const box = element.getBoundingClientRect();
        return {
          x: Math.max(7, Math.min(arena.width - 7, box.left + box.width / 2 - arena.left)),
          y: Math.max(7, Math.min(arena.height - 7, box.top + box.height / 2 - arena.top)),
        };
      };
      const start = center(source);
      const end = center(target);
      const curl = Math.min(40, Math.abs(end.y - start.y) * 0.12) * (attack.side === 'player' ? 1 : -1);
      const bend = {
        x: Math.max(7, Math.min(arena.width - 7, (start.x + end.x) / 2 + curl)),
        y: (start.y + end.y) / 2,
      };
      const hit = target.getBoundingClientRect();
      const next: AttackGeometry = {
        frameId: frame.id,
        width: arena.width,
        height: arena.height,
        source: start,
        target: end,
        targetBox: {
          x: hit.left - arena.left,
          y: hit.top - arena.top,
          width: hit.width,
          height: hit.height,
          radius: parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0,
        },
        bend,
        path: `M${start.x} ${start.y}Q${bend.x} ${bend.y} ${end.x} ${end.y}`,
      };
      const sameBox = (box: HitBox) =>
        (['x', 'y', 'width', 'height', 'radius'] as const).every((key) => box[key] === next.targetBox[key]);
      setGeometry((previous) =>
        previous?.frameId === next.frameId &&
        previous.width === next.width &&
        previous.height === next.height &&
        previous.path === next.path &&
        sameBox(previous.targetBox)
          ? previous
          : next,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(board);
    observer.observe(source);
    observer.observe(target);
    board.addEventListener('scroll', measure, true);
    window.addEventListener('resize', measure);
    return () => {
      alive = false;
      observer.disconnect();
      board.removeEventListener('scroll', measure, true);
      window.removeEventListener('resize', measure);
    };
  }, [attack, boardRef, frame.id, frame.activeLane, frame.sides]);

  if (!attack || !geometry || geometry.frameId !== frame.id) return null;
  mountedFrame.current.svgElapsedMs ??=
    mountedFrame.current.elapsedMs + performance.now() - mountedFrame.current.mountedAt;
  const initialElapsed = mountedFrame.current.svgElapsedMs;
  const theme = attackTheme(frame);
  const strikes = buildAttackStrikes(attack, frame.durationMs);
  const attacker = attack.side ? frame.sides[attack.side].lanes.find((card) => card?.id === attack.card_id) : undefined;
  const hitElement = getAttackElement(attack, attacker ?? undefined);
  const latestLanded = strikes.filter((strike) => strike.impactMs <= elapsedMs).at(-1)?.index;
  const css = {
    '--attack-color': theme.color,
    color: theme.color,
  } as CSSProperties;
  const {source, target} = geometry;
  if (frame.reducedMotion)
    return (
      <svg
        className={`battle-attack-effect attack-${theme.kind} is-reduced-motion`}
        viewBox={`0 0 ${geometry.width} ${geometry.height}`}
        aria-hidden="true"
        style={css}
      >
        <path className="replay-still-path" d={geometry.path} />
        <circle className="replay-still-source" cx={source.x} cy={source.y} r={10} />
        <ReducedMotionAttackImpact attack={attack} box={geometry.targetBox} arenaWidth={geometry.width} />
      </svg>
    );
  return (
    <svg
      key={frame.id}
      ref={startSvgClock}
      className={`battle-attack-effect attack-${theme.kind}`}
      viewBox={`0 0 ${geometry.width} ${geometry.height}`}
      aria-hidden="true"
      style={css}
    >
      <defs>
        <filter id={`${effectId}-glow`} x="-70%" y="-70%" width="240%" height="240%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <path className="replay-attack-path" d={geometry.path} />
      {hitElement && (
        <HitAura
          id={effectId}
          element={hitElement}
          box={geometry.targetBox}
          strikes={strikes}
          initialElapsed={initialElapsed}
          elapsedMs={elapsedMs}
          durationMs={frame.durationMs}
        />
      )}
      <g className="replay-projectiles" filter={`url(#${effectId}-glow)`}>
        {strikes.map((strike) => {
          const launch = strike.launchMs - initialElapsed;
          const flight = strike.impactMs - strike.launchMs;
          const particleCss = {
            '--flight-duration': `${flight}ms`,
            '--flight-delay': `${launch}ms`,
          } as CSSProperties;
          return (
            <g key={strike.index} className="replay-projectile" data-strike={strike.index} style={particleCss}>
              <animateMotion
                dur={`${flight}ms`}
                begin={`${launch}ms`}
                path={geometry.path}
                rotate="auto"
                fill="freeze"
              />
              <Projectile kind={theme.kind} />
            </g>
          );
        })}
      </g>
      {strikes.map((strike) => {
        const impactStyle = {
          '--launch-delay': `${strike.launchMs - initialElapsed}ms`,
          '--impact-delay': `${strike.impactMs - initialElapsed}ms`,
        } as CSSProperties;
        const label =
          strike.kind === 'damage'
            ? '−1'
            : strike.kind === 'barrier'
              ? 'Barrier'
              : strike.kind === 'guard'
                ? 'Guard'
                : strike.kind === 'shield'
                  ? 'Ward'
                  : 'Overkill';
        return (
          <g key={`impact-${strike.index}`} style={impactStyle}>
            <circle className="replay-source-ring" cx={source.x} cy={source.y} r="10" />
            <g
              className={`replay-strike-impact strike-${strike.kind}`}
              data-landed={strike.impactMs <= elapsedMs}
              data-latest={latestLanded === strike.index}
              data-strike={strike.index}
            >
              <circle className="replay-strike-ring" cx={target.x} cy={target.y} r="10" />
              <g className="replay-strike-rays">
                {Array.from({length: 6}, (_, index) => {
                  const angle = (index * Math.PI) / 3;
                  return (
                    <line
                      key={index}
                      x1={target.x + Math.cos(angle) * 12}
                      y1={target.y + Math.sin(angle) * 12}
                      x2={target.x + Math.cos(angle) * 20}
                      y2={target.y + Math.sin(angle) * 20}
                    />
                  );
                })}
              </g>
              <text
                className={`replay-strike-text ${strike.kind === 'damage' ? '' : 'is-label'}`}
                x={Math.max(
                  35,
                  Math.min(
                    geometry.width - 35,
                    target.x + (strike.index % 2 ? 1 : -1) * (strike.kind === 'damage' ? 12 : 26),
                  ),
                )}
                y={Math.max(22, target.y - 13 - (strike.index % 2) * 12)}
              >
                {label}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

function eventTargets(event: CombatEvent, card: CardData, side: BattleSide, lane: number) {
  if (event.target_type === 'fort' || event.target_id === null) return false;
  const targetSide = event.target_side || (event.side === 'player' ? 'opponent' : 'player');
  return targetSide === side && (event.target_id === card.id || (!event.target_id && event.lane === lane));
}

/** Must match the replay-status-lift and wash-out durations in battle-replay.css. */
const STATUS_LEAVE_MS = 260;

/** The word and icon a lane card shows during this replay frame, if any. */
export function replayStatus(frame: ReplayFrame, card: CardData, side: BattleSide, lane: number) {
  if (frame.dyingIds.includes(card.id)) return {kind: 'death', label: 'Fallen', Icon: Skull};
  if (frame.retreatingIds.includes(card.id)) return {kind: 'retreat', label: 'Retreating', Icon: LogOut};
  if (frame.enteringIds.includes(card.id)) return {kind: 'arrival', label: 'Arriving', Icon: Sparkles};
  const order = (card.order || card.last_order || 'rest') as Order;
  const showOrder =
    ['reveal', 'preparation'].includes(frame.phase) ||
    frame.attack?.card_id === card.id ||
    ((order === 'guard' || order === 'rest') && !!frame.attack && eventTargets(frame.attack, card, side, lane));
  if (!showOrder) return null;
  switch (order) {
    case 'attack':
      return {kind: 'attack', label: 'Attack', Icon: Swords};
    case 'guard':
      return {kind: 'guard', label: 'Guard', Icon: Shield};
    case 'retreat':
      return {kind: 'retreat', label: 'Retreat', Icon: LogOut};
    default:
      return {kind: 'rest', label: 'Rest', Icon: Heart};
  }
}

export function LaneReplayBadge({
  frame,
  nextFrame,
  card,
  side,
  lane,
  elapsedMs = 0,
}: {
  frame: ReplayFrame;
  /** Lets a status that ends with this frame scale and fade out on time. */
  nextFrame?: ReplayFrame;
  card: CardData | null | undefined;
  side: BattleSide;
  lane: number;
  elapsedMs?: number;
}) {
  const mountedFrame = useRef({id: frame.id, elapsedMs});
  if (mountedFrame.current.id !== frame.id) mountedFrame.current = {id: frame.id, elapsedMs};
  if (!card) return null;
  const status = replayStatus(frame, card, side, lane);
  const nextCard = nextFrame?.sides[side].lanes[lane];
  // A status carried into the next frame stays put instead of popping again.
  const continues =
    !!status &&
    !!nextFrame &&
    nextCard?.id === card.id &&
    replayStatus(nextFrame, nextCard, side, lane)?.label === status.label;
  const statusStyle = {
    '--leave-delay': `${frame.durationMs - STATUS_LEAVE_MS - mountedFrame.current.elapsedMs}ms`,
    // Revealed plans cascade across the lanes.
    ...(frame.phase === 'reveal' && {'--status-delay': `${lane * 60}ms`}),
  } as CSSProperties;
  const healed = frame.events.filter(
    (event) =>
      (event.type === 'rest' && event.side === side && event.card_id === card.id) ||
      (event.type === 'item' &&
        event.item_type === 'heal' &&
        event.target_id === card.id &&
        (event.target_side || event.side) === side),
  );
  const healing = healed.reduce((total, event) => {
    const recovered =
      typeof event.health_before === 'number' && typeof event.health_after === 'number'
        ? event.health_after - event.health_before
        : (event.amount ?? 0);
    return total + Math.max(0, recovered);
  }, 0);
  const empowered = frame.events.find(
    (event) => event.type === 'boss' && event.side === side && event.card_ids?.includes(card.id),
  );
  const incomingAttack = frame.attack && eventTargets(frame.attack, card, side, lane) ? frame.attack : null;
  const attacker = incomingAttack?.side
    ? frame.sides[incomingAttack.side].lanes.find((candidate) => candidate?.id === incomingAttack.card_id)
    : undefined;
  const advantage = incomingAttack ? getElementAdvantage(incomingAttack, attacker ?? undefined, card) : null;
  const firstImpact = incomingAttack ? buildAttackStrikes(incomingAttack, frame.durationMs)[0]?.impactMs : undefined;
  return (
    <>
      {status && (
        <span
          key={`${card.id}:${status.label}`}
          className={`lane-replay-badge is-${status.kind} ${continues ? '' : 'is-leaving'}`}
          style={statusStyle}
          aria-label={`${card.name}: ${status.label}`}
        >
          <status.Icon size={20} strokeWidth={2.4} aria-hidden="true" />
          <span>{status.label}</span>
        </span>
      )}
      {empowered && (
        <span
          key={`${frame.id}:${card.id}:boss`}
          className="lane-replay-float is-empower"
          style={{animationDelay: `${-mountedFrame.current.elapsedMs}ms`}}
          aria-label={`${card.name} gains ${empowered.amount ?? 1} Attack`}
        >
          <Swords size={12} aria-hidden="true" />+{empowered.amount ?? 1}
        </span>
      )}
      {healing > 0 && (
        <span
          key={`${frame.id}:${card.id}`}
          className="lane-replay-float is-heal"
          style={{animationDelay: `${-mountedFrame.current.elapsedMs}ms`}}
          aria-label={`${card.name} recovers ${healing} health`}
        >
          <Heart size={12} aria-hidden="true" />+{healing}
        </span>
      )}
      {advantage && firstImpact !== undefined && (frame.reducedMotion || elapsedMs >= firstImpact) && (
        <span
          className="element-advantage-cue"
          data-element={advantage.source?.toLowerCase()}
          aria-label={advantage.calculation}
        >
          <b>
            <Sparkles size={12} aria-hidden="true" />
            {advantage.label}
          </b>
          <small>Bonus before Guard / Ward</small>
        </span>
      )}
    </>
  );
}
