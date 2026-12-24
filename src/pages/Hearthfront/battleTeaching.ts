import type {CardData, Order} from './api';

/** Energy refreshes from the round number; unspent energy is never banked. */
export function nextRoundEnergy(round: number): number {
  return Math.min(round + 1, 8);
}

export function playEnergyMessage(
  card: Pick<CardData, 'name' | 'play_cost'>,
  remaining: number,
  round: number,
): string {
  return `${card.name} costs ${card.play_cost} energy to play; you have ${remaining}. Next round starts with ${nextRoundEnergy(round)} energy. Unused energy does not carry over.`;
}

/** Items cannot be played without a friendly character to receive them. */
export function deploymentEnergyHint(
  hand: readonly Pick<CardData, 'type' | 'play_cost'>[],
  board: readonly (CardData | null)[],
  remaining: number,
  round: number,
): string | null {
  if (board.some(Boolean)) return null;
  const characters = hand.filter((card) => card.type === 'character');
  if (characters.some((card) => card.play_cost <= remaining)) return null;
  const reason = characters.length
    ? `Your cheapest character costs ${Math.min(...characters.map((card) => card.play_cost))} energy; you have ${remaining}.`
    : hand.length
      ? 'Items need a friendly character on the board, and you have no characters in hand.'
      : 'Your hand and board are empty.';
  return `${reason} Engage to reach round ${round + 1} with ${nextRoundEnergy(round)} energy. Unused energy does not carry over.`;
}

export function plannedOrders(
  board: readonly (CardData | null)[],
  orders: Record<string, Order>,
): Record<Order, number> {
  return board.reduce(
    (counts, card) => {
      if (card) counts[orders[card.id] ?? 'rest'] += 1;
      return counts;
    },
    {attack: 0, guard: 0, rest: 0, retreat: 0},
  );
}
