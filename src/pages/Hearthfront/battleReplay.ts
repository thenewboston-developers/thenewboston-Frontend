import type {CardData, CombatEvent, Match, Order, Side} from './api';

export type ReplayPhase =
  | 'reveal'
  | 'deployment'
  | 'preparation'
  | 'attack'
  | 'death'
  | 'finale'
  | 'boss'
  | 'siege'
  | 'summary';

export interface ReplayFrame {
  id: string;
  round: number;
  phase: ReplayPhase;
  title: string;
  description: string;
  durationMs: number;
  sides: Match['sides'];
  events: CombatEvent[];
  activeLane?: number;
  enteringIds: string[];
  retreatingIds: string[];
  dyingIds: string[];
  attack?: CombatEvent;
  /** Static results, without projectile travel or per-point health changes. */
  reducedMotion?: boolean;
}

type SideName = 'player' | 'opponent';
const SIDES: SideName[] = ['player', 'opponent'];
const other = (side: SideName): SideName => (side === 'player' ? 'opponent' : 'player');
const copy = <T>(value: T): T => structuredClone(value);

export function prefersReducedReplayMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

const REDUCED_FRAME_MS: Record<ReplayPhase, number> = {
  deployment: 650,
  reveal: 800,
  preparation: 850,
  attack: 900,
  death: 500,
  finale: 650,
  boss: 900,
  siege: 1000,
  summary: 700,
};

/** Select public zones explicitly: neither deck order nor the enemy hand is replay data. */
function visibleSides(input: Match['sides']): Match['sides'] {
  const board = (side: SideName): Side => ({
    fort: input[side].fort,
    hand: side === 'player' ? copy(input[side].hand || []) : [],
    hand_count: input[side].hand_count ?? input[side].hand?.length ?? 0,
    lanes: copy(input[side].lanes),
    bench: copy(input[side].bench || []),
    fallen: copy(input[side].fallen || []),
    spent: copy(input[side].spent || []),
    deck_count: input[side].deck_count,
  });
  return {player: board('player'), opponent: board('opponent')};
}

function allCards(board: Side): CardData[] {
  return [
    ...(board.hand || []),
    ...board.lanes.filter((card): card is CardData => card !== null),
    ...board.bench,
    ...(board.fallen || []),
    ...board.spent,
  ];
}

function loss(event: CombatEvent): number {
  return Math.max(
    0,
    event.health_lost ??
      (event.health_before !== undefined && event.health_after !== undefined
        ? event.health_before - event.health_after
        : (event.amount ?? 0)),
  );
}

// PostgreSQL JSONB can reorder object keys between responses. Compare JSON
// content while preserving array order so changed history still blocks a replay.
function sameJsonValue(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (left === null || right === null || typeof left !== 'object' || typeof right !== 'object') return false;
  if (Array.isArray(left) || Array.isArray(right))
    return (
      Array.isArray(left) &&
      Array.isArray(right) &&
      left.length === right.length &&
      left.every((value, index) => sameJsonValue(value, right[index]))
    );
  const leftObject = left as Record<string, unknown>;
  const rightObject = right as Record<string, unknown>;
  const keys = Object.keys(leftObject);
  return (
    keys.length === Object.keys(rightObject).length &&
    keys.every((key) => Object.hasOwn(rightObject, key) && sameJsonValue(leftObject[key], rightObject[key]))
  );
}

/**
 * Present already resolved combat. No damage, target, or survival rules run here.
 * Each frame owns its post-event snapshot; deaths and retreats remain visible
 * during their animation, then leave the lanes before the following frame.
 */
export function buildReplay(
  previous: Match,
  next: Match,
  {reducedMotion = prefersReducedReplayMotion()}: {reducedMotion?: boolean} = {},
): ReplayFrame[] {
  if (
    previous.id !== next.id ||
    previous.status !== 'active' ||
    next.round < previous.round ||
    next.round > previous.round + 1 ||
    (next.round === previous.round && next.status === previous.status) ||
    next.log.length <= previous.log.length
  )
    return [];

  const lastKnown = previous.log.length - 1;
  if (lastKnown >= 0 && !sameJsonValue(previous.log[lastKnown], next.log[lastKnown])) return [];

  const replay = next.replay?.round === previous.round ? next.replay : undefined;
  const round = replay?.round ?? previous.round;
  // A concession can retain the previous round's replay. It must never play
  // that combat again, including when reopening a just-conceded match.
  if (next.status === 'finished' && next.round !== round) return [];

  const events = copy(
    (replay?.events ?? next.log.slice(previous.log.length)).filter(
      (event) => event.round === round && event.type !== 'round',
    ),
  );
  const reveal = events.find((event) => event.type === 'reveal');
  if (!reveal) return [];

  const before = replay?.before ?? previous;
  let sides = visibleSides(before.sides);
  const frames: ReplayFrame[] = [];
  const index = new Map<string, CardData>();
  // Post-round public cards support old responses without replay metadata.
  // Pre-round cards and the server's revealed index always take precedence.
  for (const source of [visibleSides(next.sides), sides])
    for (const side of SIDES) for (const card of allCards(source[side])) index.set(card.id, card);
  for (const card of Object.values(replay?.cards ?? {})) index.set(card.id, card);

  const placements = events.filter((event) => event.type === 'place');
  if (placements.some((event) => !event.card_id || !index.has(event.card_id))) return []; // An incomplete historical response cannot safely reconstruct a card.

  const locate = (id?: string | null, side?: SideName): CardData | undefined => {
    if (!id) return undefined;
    for (const owner of side ? [side] : SIDES) {
      const card = allCards(sides[owner]).find((candidate) => candidate.id === id);
      if (card) return card;
    }
    return undefined;
  };
  const orders = reveal.plans;
  const applyOrder = (card: CardData, side: SideName) => {
    const order: Order = orders?.[side]?.orders?.[card.id] ?? 'rest';
    card.order = order;
    card.last_order = order;
  };
  for (const side of SIDES) for (const card of sides[side].lanes) if (card) applyOrder(card, side);

  const push = (
    phase: ReplayPhase,
    durationMs: number,
    title: string,
    description: string,
    frameEvents: CombatEvent[],
    detail: Partial<Pick<ReplayFrame, 'activeLane' | 'enteringIds' | 'retreatingIds' | 'dyingIds' | 'attack'>> = {},
  ) => {
    frames.push({
      id: `${next.id}:${round}:${frames.length}:${phase}`,
      round,
      phase,
      title,
      description,
      durationMs,
      sides: copy(sides),
      events: copy(frameEvents),
      enteringIds: [],
      retreatingIds: [],
      dyingIds: [],
      ...(reducedMotion && {reducedMotion: true}),
      ...copy(detail),
    });
  };
  const spendHandCard = (side: SideName, id: string) => {
    const board = sides[side];
    board.hand = board.hand.filter((card) => card.id !== id);
    board.hand_count = Math.max(0, (board.hand_count ?? 0) - 1);
  };
  const descriptions = (list: CombatEvent[]) =>
    list
      .map((event) => event.message)
      .filter(Boolean)
      .join(' ');

  const retreats = events.filter((event) => event.type === 'retreat');
  if (placements.length || retreats.length) {
    for (const event of placements) {
      if (!event.side || event.lane === undefined || !event.card_id) continue;
      const card = copy(index.get(event.card_id)!);
      if (event.health_after !== undefined) card.health = event.health_after;
      // A boss's Grand Finale also empowers characters that arrive later.
      if (event.match_attack_bonus) {
        card.match_attack_bonus = event.match_attack_bonus;
        card.effective_attack = card.attack + event.match_attack_bonus;
      }
      applyOrder(card, event.side);
      sides[event.side].lanes[event.lane] = card;
      spendHandCard(event.side, card.id);
    }
    const deployment = events.filter((event) => ['place', 'retreat'].includes(event.type));
    push('deployment', 1400, 'Take your positions', descriptions(deployment), deployment, {
      enteringIds: placements.flatMap((event) => (event.card_id ? [event.card_id] : [])),
      retreatingIds: retreats.flatMap((event) => (event.card_id ? [event.card_id] : [])),
    });
    for (const event of retreats) {
      if (!event.side || !event.card_id) continue;
      const board = sides[event.side];
      const lane = board.lanes.findIndex((card) => card?.id === event.card_id);
      if (lane < 0) continue;
      const card = board.lanes[lane]!;
      board.lanes[lane] = null;
      if (!board.bench.some((benched) => benched.id === card.id)) board.bench.push(card);
    }
  }

  // Establish the new lineup before displaying any committed orders. The
  // server's reveal event remains authoritative; only its presentation moves.
  const quietDetails: string[] = [];
  if (!events.some((event) => event.side === 'opponent' && ['place', 'item'].includes(event.type)))
    quietDetails.push('No enemy card played.');
  for (const side of SIDES) {
    const stationed = sides[side].lanes.filter((card) => card !== null);
    if (stationed.length && stationed.every((card) => card.last_order === 'rest'))
      quietDetails.push(`${side === 'player' ? 'Your' : 'Enemy'} characters chose Rest: recover health, no attacks.`);
  }
  if (!events.some((event) => event.type === 'attack') && !quietDetails.some((detail) => detail.includes('Rest')))
    quietDetails.push('No attacks this round.');
  push(
    'reveal',
    1400,
    'Plans revealed',
    quietDetails.join(' ') || 'Both sides are committed. Orders resolve together in each lane.',
    [reveal],
  );

  const preparation = events.filter((event) => ['item', 'rest', 'guard'].includes(event.type));
  for (const event of preparation) {
    const side = event.target_side ?? event.side;
    const target = locate(event.type === 'guard' ? event.card_id : (event.target_id ?? event.card_id), side);
    if (event.type === 'item' && event.side && event.card_id) {
      const item = locate(event.card_id, event.side) ?? index.get(event.card_id);
      spendHandCard(event.side, event.card_id);
      if (item && !sides[event.side].spent.some((spent) => spent.id === item.id))
        sides[event.side].spent.push(copy(item));
    }
    if (!target) continue;
    if (event.health_after !== undefined) target.health = event.health_after;
    else if (event.type === 'rest' || event.item_type === 'heal')
      target.health = Math.min(target.max_health, target.health + (event.amount ?? 0));
    if (event.type === 'guard') {
      target.order = 'guard';
      target.last_order = 'guard';
    }
    if (event.type === 'item' && event.item_type === 'shield') target.round_shield = event.amount ?? 0;
    if (event.type === 'item' && event.item_type === 'boost') {
      target.round_boost = event.amount ?? 0;
      target.effective_attack =
        (target.effective_attack ?? target.attack + (target.match_attack_bonus ?? 0)) + target.round_boost;
    }
  }
  if (preparation.length)
    push(
      'preparation',
      900,
      preparation.every((event) => event.type === 'rest') ? 'Rest · Recover health' : 'Ready for combat',
      descriptions(preparation),
      preparation,
    );

  const laneOf = (event: CombatEvent): number => {
    if (event.lane !== undefined) return event.lane;
    for (const side of SIDES) {
      const lane = sides[side].lanes.findIndex((card) => card?.id === event.card_id);
      if (lane >= 0) return lane;
    }
    return -1;
  };
  for (let lane = 0; lane < 4; lane++) {
    for (const event of events.filter((candidate) => candidate.type === 'attack' && laneOf(candidate) === lane)) {
      const targetSide = event.target_side ?? (event.side ? other(event.side) : undefined);
      if (targetSide) {
        if (event.target_type === 'fort' || !event.target_id) {
          sides[targetSide].fort = Math.max(0, sides[targetSide].fort - loss(event));
        } else {
          const target = locate(event.target_id, targetSide);
          if (target) {
            target.health = Math.max(0, target.health - loss(event));
            if (target.round_shield !== undefined)
              target.round_shield = Math.max(0, target.round_shield - (event.shield_absorbed ?? 0));
          }
        }
      }
      // Never skip an attack because its source has reached zero: both sides
      // already attacked simultaneously in the authoritative engine.
      push('attack', 1100, `Lane ${lane + 1} · ${event.card_name || 'Attack'}`, event.message, [event], {
        activeLane: lane,
        attack: event,
      });
    }
    const deaths = events.filter((event) => event.type === 'death' && laneOf(event) === lane);
    if (!deaths.length) continue;
    for (const event of deaths) {
      const card = locate(event.card_id, event.side);
      if (card) card.health = 0;
    }
    push('death', 1000, `Lane ${lane + 1} · Fallen in battle`, descriptions(deaths), deaths, {
      activeLane: lane,
      dyingIds: deaths.flatMap((event) => (event.card_id ? [event.card_id] : [])),
    });
    for (const event of deaths) {
      if (!event.side || !event.card_id) continue;
      const board = sides[event.side];
      const position = board.lanes.findIndex((card) => card?.id === event.card_id);
      if (position < 0) continue;
      const card = board.lanes[position]!;
      board.lanes[position] = null;
      board.fallen ??= [];
      if (!board.fallen.some((fallen) => fallen.id === card.id)) board.fallen.push(card);
    }
  }

  const finale = events.filter((event) => event.type === 'ability');
  for (const event of finale) {
    const card = locate(event.card_id, event.side);
    if (card) {
      card.match_attack_bonus =
        (card.match_attack_bonus ??
          Math.max(0, (card.effective_attack ?? card.attack) - card.attack - (card.round_boost ?? 0))) +
        (event.amount ?? 0);
      card.effective_attack = card.attack + card.match_attack_bonus + (card.round_boost ?? 0);
    }
  }
  for (const side of SIDES)
    for (const card of allCards(sides[side])) {
      if (card.round_boost !== undefined)
        card.effective_attack = (card.effective_attack ?? card.attack) - card.round_boost;
      delete card.round_boost;
      delete card.round_shield;
    }
  if (finale.length) push('finale', 900, 'The aftermath', descriptions(finale), finale);

  const siege = events.filter((event) => event.type === 'fatigue');
  for (const event of siege) {
    for (const side of SIDES) {
      const target = event.targets?.find((candidate) => candidate.target_side === side);
      const damage =
        event.health_lost_by_side?.[side] ??
        (target ? target.health_before - target.health_after : (event.amount ?? 0));
      sides[side].fort = Math.max(0, sides[side].fort - Math.max(0, damage));
    }
  }
  if (siege.length)
    push(
      'siege',
      1600,
      'Siege damage',
      `${siege
        .map((event) =>
          event.amount !== undefined ? `The siege deals ${event.amount} damage to both forts.` : event.message,
        )
        .join(' ')} Defenders cannot block siege damage.`,
      siege,
    );

  // A boss's once-per-battle turn gets its own moment after the aftermath.
  for (const event of events.filter((candidate) => candidate.type === 'boss')) {
    for (const id of event.card_ids ?? []) {
      const card = locate(id, event.side);
      if (!card) continue;
      card.match_attack_bonus = (card.match_attack_bonus ?? 0) + (event.amount ?? 0);
      card.effective_attack = card.attack + card.match_attack_bonus;
    }
    push('boss', 1400, event.card_name || 'Boss ability', event.message, [event]);
  }

  // Only this final frame exposes new draws, final XP, level bonuses and cleanup.
  sides = visibleSides(next.sides);
  const finished = next.status === 'finished';
  const title = finished
    ? next.winner === 'player'
      ? 'Victory'
      : next.winner === 'draw'
        ? 'A draw'
        : 'Defeat'
    : `Round ${round} complete`;
  push(
    'summary',
    900,
    title,
    finished
      ? 'The battle is over. Surviving cards keep their progress.'
      : `${!events.some((event) => event.type === 'attack') ? `${quietDetails.join(' ')} ` : ''}Round ${next.round} is ready. Your next planning phase begins after the replay.`,
    events.filter((event) => event.type === 'finish'),
  );
  // Saved replays and an older server may have reserved a shorter presentation
  // window. Keep the explicit phases, but never run beyond that server allowance.
  if (reducedMotion)
    for (const frame of frames) frame.durationMs = Math.min(frame.durationMs, REDUCED_FRAME_MS[frame.phase]);
  const duration = frames.reduce((total, frame) => total + frame.durationMs, 0);
  const allowance = replay?.duration_ms;
  if (allowance !== undefined && allowance > 0 && allowance < duration) {
    const budget = Math.floor(allowance);
    let assigned = 0;
    for (const [position, frame] of frames.entries()) {
      frame.durationMs =
        position === frames.length - 1 ? budget - assigned : Math.floor((frame.durationMs * budget) / duration);
      assigned += frame.durationMs;
    }
  }
  return frames;
}
