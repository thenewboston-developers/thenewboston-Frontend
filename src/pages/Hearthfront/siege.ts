import type {CombatEvent} from './api';

/** Old saved matches predate the public siege setting. */
export const DEFAULT_SIEGE_START_ROUND = 10;

export function siegeStatus(round: number, startRound = DEFAULT_SIEGE_START_ROUND) {
  if (round < startRound - 2) return null;
  return {
    roundsUntil: Math.max(0, startRound - round),
    damage: Math.max(0, round - startRound + 1),
  };
}

/** Display the recorded health loss, which can be less than the siege strength. */
export function siegeHealthLost(event: CombatEvent, side: 'player' | 'opponent') {
  const target = event.targets?.find((entry) => entry.target_side === side);
  return Math.max(
    0,
    event.health_lost_by_side?.[side] ?? (target ? target.health_before - target.health_after : (event.amount ?? 0)),
  );
}
