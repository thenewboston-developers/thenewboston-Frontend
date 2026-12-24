import type {Order} from './api';

export function orderCost(attackCost: number, order: Order = 'rest'): number {
  return order === 'attack' ? attackCost : order === 'guard' ? 1 : 0;
}

/** Changing this character's order refunds only its own previous commitment. */
export function canAffordOrder(
  attackCost: number,
  previousOrder: Order | undefined,
  nextOrder: Order,
  remainingEnergy: number,
): boolean {
  return orderCost(attackCost, nextOrder) <= remainingEnergy + orderCost(attackCost, previousOrder);
}
