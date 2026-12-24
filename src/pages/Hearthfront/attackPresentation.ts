import type {CardData, CombatEvent} from './api';
import type {AttackElement} from './sound';

export type AttackStrikeKind = 'damage' | 'barrier' | 'guard' | 'shield' | 'overkill';

export interface AttackStrike {
  index: number;
  launchMs: number;
  impactMs: number;
  kind: AttackStrikeKind;
}

export interface AttackImpactSummary {
  total: number;
  landed: number;
  /** Actual health lost, excluding mitigation and overkill. */
  damage: number;
  barrier: number;
  guard: number;
  shield: number;
  overkill: number;
}

const DEFAULT_DURATION_MS = 1100;
const points = (value: number | undefined): number =>
  value !== undefined && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
const hasNumber = (value: number | undefined): value is number => value !== undefined && Number.isFinite(value);

export interface ElementAdvantage {
  bonus: number;
  source: string | null;
  target: string | null;
  label: string;
  calculation: string;
}

const elementName = (value: string | null | undefined): string | null => {
  if (!value) return null;
  const names: Record<string, string> = {
    water: 'Water',
    fire: 'Fire',
    nature: 'Nature',
    lightning: 'Lightning',
  };
  return names[value.toLowerCase()] || null;
};

/** A logged bonus adds attack power before defenses, never guaranteed HP loss. */
export function getElementAdvantage(
  event: CombatEvent,
  source?: Pick<CardData, 'element'>,
  target?: Pick<CardData, 'element'>,
): ElementAdvantage | null {
  const bonus = points(event.element_bonus);
  if (event.type !== 'attack' || !bonus || event.target_type === 'fort' || event.target_id === null) return null;
  const attacking = elementName(event.card_element ?? source?.element);
  const defending = elementName(event.target_element ?? target?.element);
  const pair = attacking && defending ? `${attacking} > ${defending}` : 'Element advantage';
  const raw = points(event.raw_damage);
  return {
    bonus,
    source: attacking,
    target: defending,
    label: `${pair} +${bonus}`,
    calculation:
      hasNumber(event.raw_damage) && raw >= bonus
        ? `${raw - bonus} attack + ${bonus} advantage = ${raw} power before Guard and Ward`
        : `+${bonus} attack power before Guard and Ward`,
  };
}

/**
 * One equally sized strike per logged attack point. The server has already
 * resolved mitigation: this only assigns those outcomes to successive impacts.
 * A boss barrier lands first, then Guard, Ward, actual health loss, and
 * finally overkill.
 */
export function buildAttackStrikes(event: CombatEvent, durationMs = DEFAULT_DURATION_MS): AttackStrike[] {
  if (event.type !== 'attack') return [];
  const count = points(event.raw_damage ?? event.amount);
  if (!count) return [];

  const requestedBarrier = points(event.barrier_prevented);
  const requestedGuard = points(event.guard_prevented);
  const requestedShield = points(event.shield_absorbed);
  const amount = Math.min(
    count,
    hasNumber(event.amount)
      ? points(event.amount)
      : Math.max(0, count - requestedBarrier - requestedGuard - requestedShield),
  );
  // Legacy events can lack raw_damage. Do not let mitigation metadata take
  // strikes away from their recorded damage when amount is our only count.
  const barrier = Math.min(requestedBarrier, count - amount);
  const guard = Math.min(requestedGuard, count - amount - barrier);
  const shield = Math.min(requestedShield, count - amount - barrier - guard);
  const recordedLoss = hasNumber(event.health_lost)
    ? points(event.health_lost)
    : hasNumber(event.health_before) && hasNumber(event.health_after)
      ? points(event.health_before - event.health_after)
      : amount;
  const damage = Math.min(amount, recordedLoss, hasNumber(event.health_before) ? points(event.health_before) : amount);

  // Standard frames keep a 300ms flight and a 200ms settling period. Shorter
  // presentation frames scale the whole sequence so every impact stays inside.
  const scale = Number.isFinite(durationMs) ? Math.max(0, Math.min(1, durationMs / DEFAULT_DURATION_MS)) : 1;
  const intervalMs = Math.min(150, 540 / Math.max(1, count - 1));
  return Array.from({length: count}, (_, index) => ({
    index,
    launchMs: (60 + index * intervalMs) * scale,
    impactMs: (360 + index * intervalMs) * scale,
    kind:
      index < barrier
        ? 'barrier'
        : index < barrier + guard
          ? 'guard'
          : index < barrier + guard + shield
            ? 'shield'
            : index < barrier + guard + shield + damage
              ? 'damage'
              : 'overkill',
  }));
}

/** The logged attacker element wins; legacy attacks use the source card, never the defender. */
export function getAttackElement(event: CombatEvent, source?: Pick<CardData, 'element'>): AttackElement | null {
  const element = (event.card_element ?? source?.element)?.toLowerCase();
  return element === 'fire' || element === 'lightning' || element === 'nature' || element === 'water' ? element : null;
}

/** Use the attacker's element and skip sample onsets already passed on rejoining. */
export function getElementAttackSound(
  event: CombatEvent,
  source: Pick<CardData, 'element'> | undefined,
  elapsedMs: number,
  durationMs = DEFAULT_DURATION_MS,
): {element: AttackElement; delay: number; duration: number} | null {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0 || !Number.isFinite(durationMs) || durationMs <= 0) return null;
  const element = getAttackElement(event, source);
  if (!element) return null;
  const first = buildAttackStrikes(event, durationMs)[0];
  if (!first) return null;
  const onsetMs = element === 'lightning' ? first.impactMs : first.launchMs;
  // End before frame cleanup, including the audio scheduler's small safety offset.
  const duration = (durationMs - onsetMs - 20) / 1000;
  if (onsetMs < elapsedMs || duration <= 0) return null;
  return {element, delay: (onsetMs - elapsedMs) / 1000, duration};
}

/** Counts only strikes that have reached their impact, never their launch. */
export function getAttackImpactSummary(
  event: CombatEvent,
  elapsedMs: number,
  durationMs = DEFAULT_DURATION_MS,
): AttackImpactSummary {
  const strikes = buildAttackStrikes(event, durationMs);
  const summary: AttackImpactSummary = {
    total: strikes.length,
    landed: 0,
    damage: 0,
    barrier: 0,
    guard: 0,
    shield: 0,
    overkill: 0,
  };
  for (const strike of strikes) {
    if (strike.impactMs <= elapsedMs) {
      summary.landed += 1;
      summary[strike.kind] += 1;
    }
  }
  return summary;
}

/** Actual HP loss at this point in the presentation, capped by the event. */
export function getLandedDamage(event: CombatEvent, elapsedMs: number, durationMs = DEFAULT_DURATION_MS): number {
  return getAttackImpactSummary(event, elapsedMs, durationMs).damage;
}
