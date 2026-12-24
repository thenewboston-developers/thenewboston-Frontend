import type {CardData, Plan} from './api';

/** Only this round's uncommitted placements can change lanes. */
export function moveDraftPlacement(plan: Plan, board: (CardData | null)[], cardId: string, lane: number): Plan {
  if (
    !Number.isInteger(lane) ||
    lane < 0 ||
    lane >= board.length ||
    board[lane] ||
    !plan.placements.some((placement) => placement.card_id === cardId)
  )
    return plan;
  return {
    ...plan,
    placements: plan.placements.map((placement) => (placement.card_id === cardId ? {...placement, lane} : placement)),
  };
}

export function returnDraftPlacement(plan: Plan, cardId: string): Plan {
  if (!plan.placements.some((placement) => placement.card_id === cardId)) return plan;
  return {
    ...plan,
    placements: plan.placements.filter((placement) => placement.card_id !== cardId),
    items: plan.items.filter((item) => item.target_id !== cardId),
    orders: Object.fromEntries(Object.entries(plan.orders).filter(([id]) => id !== cardId)),
  };
}

export function attackTargetHint(lane: number, enemy: Pick<CardData, 'name'> | null): string {
  return enemy
    ? `Lane ${lane + 1} at reveal: ${enemy.name} if still there; fort if empty.`
    : `Lane ${lane + 1} at reveal: an enemy played here, or their fort if empty.`;
}
