import type {CardData, Match, Plan} from './api';

export function battleAnalyticsProperties(match: Match) {
  return {
    battle_id: match.id,
    mode: match.chapter_id ? ('campaign' as const) : ('skirmish' as const),
    edition_id: match.chapter_id || undefined,
    stage_number: match.stage_number,
  };
}

export function cardAnalyticsProperties(card: CardData) {
  return {
    edition_id: card.edition_id || 'hearthlands',
    card_type: card.type,
    rarity: card.rarity,
  };
}

// Summarize the plan without sending card IDs, targets, or the player's deck.
// Characters without an explicit order rest, including newly placed cards.
export function planAnalyticsProperties(match: Match, plan: Plan, energySpent: number, submittedAt: number) {
  const board = [...match.sides.player.lanes];
  for (const placement of plan.placements) {
    const card = match.sides.player.hand.find((entry) => entry.id === placement.card_id);
    if (card) board[placement.lane] = card;
  }
  const orders = board.filter((card): card is CardData => !!card).map((card) => plan.orders[card.id] || 'rest');
  const planningSeconds = match.plan_seconds ?? 180;
  const startedAt = match.planning_starts_at
    ? Date.parse(match.planning_starts_at)
    : match.deadline
      ? Date.parse(match.deadline) - planningSeconds * 1000
      : NaN;
  return {
    ...battleAnalyticsProperties(match),
    round_count: match.round,
    placement_count: plan.placements.length,
    item_count: plan.items.length,
    attack_count: orders.filter((order) => order === 'attack').length,
    guard_count: orders.filter((order) => order === 'guard').length,
    rest_count: orders.filter((order) => order === 'rest').length,
    retreat_count: orders.filter((order) => order === 'retreat').length,
    energy_spent: energySpent,
    ...(Number.isFinite(startedAt)
      ? {
          planning_seconds: Math.round(Math.max(0, Math.min(planningSeconds, (submittedAt - startedAt) / 1000))),
        }
      : {}),
  };
}

export function completedBattleAnalyticsProperties(match: Match) {
  return {
    ...battleAnalyticsProperties(match),
    round_count: match.round,
    outcome:
      match.finish_reason === 'conceded'
        ? 'conceded'
        : match.winner === 'player'
          ? 'victory'
          : match.winner === 'draw'
            ? 'draw'
            : 'defeat',
    defeated_card_count: (match.sides.player.fallen || []).length,
    consumed_card_count: match.sides.player.spent.length,
    coin_amount: match.coin_reward?.amount ?? 0,
    xp_earned: (match.xp_awards?.player ?? []).reduce((total, award) => total + award.xp_gained, 0),
    level_up_count: (match.xp_awards?.player ?? []).filter((award) => award.level_after > award.level_before).length,
  };
}
