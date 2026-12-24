import type {BossState, CardData, Order} from './api';

/** The Attack printed on a card: level and match bonuses, never this round's Rage Brew. */
export function printedAttack(card: Pick<CardData, 'attack' | 'match_attack_bonus'>) {
  return card.attack + (card.match_attack_bonus ?? 0);
}

/**
 * Mirrors engine.surge_target for the planned lineup: the highest printed
 * Attack, leftmost on ties. Retreating characters leave before the strike.
 */
export function surgeTargetId(
  lanes: readonly (CardData | null | undefined)[],
  orders: Record<string, Order | undefined> = {},
): string | null {
  let target: CardData | null = null;
  for (const card of lanes) {
    if (!card || orders[card.id] === 'retreat') continue;
    if (!target || printedAttack(card) > printedAttack(target)) target = card;
  }
  return target?.id ?? null;
}

/** A short, current status for the boss stronghold. */
export function bossStatus(boss: BossState): string {
  switch (boss.ability) {
    case 'grand_finale':
      return boss.active ? `Finale underway · +${boss.amount} Attack` : `Finale at ${boss.threshold ?? 12} fort health`;
    case 'orbital_barrier':
      return `Barrier on lane ${(boss.lane ?? 0) + 1} · −${boss.amount} damage`;
    case 'neural_surge':
      return boss.surging ? `Surging this round · ${boss.amount} damage` : 'Charging · surges next round';
    default:
      return boss.name;
  }
}
