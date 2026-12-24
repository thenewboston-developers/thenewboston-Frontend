import type {CardData, Plan} from './api';

export interface HandDropContext {
  hand: readonly CardData[];
  /** The friendly board, including this round's planned placements. */
  board: readonly (CardData | null)[];
  plan: Plan;
  remainingEnergy: number;
  enabled: boolean;
}

export type HandDropAction =
  | {type: 'placement'; card_id: string; lane: number}
  | {type: 'attachment'; card_id: string; target_id: string}
  | {type: 'invalid'; message?: string};

/** Share legal targets between pointer drops, target highlights, and item clicks. */
export function getHandDropAction(context: HandDropContext, cardId: string, lane: number): HandDropAction {
  const {hand, board, plan, remainingEnergy, enabled} = context;
  if (!enabled || !Number.isInteger(lane) || lane < 0 || lane >= board.length) return {type: 'invalid'};
  const card = hand.find((entry) => entry.id === cardId);
  if (!card) return {type: 'invalid'};
  if (plan.placements.some((entry) => entry.card_id === cardId) || plan.items.some((entry) => entry.card_id === cardId))
    return {
      type: 'invalid',
      message: 'That card is already part of your plan.',
    };
  if (card.play_cost > remainingEnergy)
    return {
      type: 'invalid',
      message: `Not enough energy for that ${card.type === 'item' ? 'item' : 'character'}.`,
    };
  const target = board[lane];
  if (card.type === 'character') return target ? {type: 'invalid'} : {type: 'placement', card_id: card.id, lane};
  if (!target || target.type !== 'character') return {type: 'invalid'};
  if (
    plan.items.some(
      (entry) =>
        entry.target_id === target.id && hand.find((item) => item.id === entry.card_id)?.item_type === card.item_type,
    )
  )
    return {
      type: 'invalid',
      message: 'One item of each type per character, per round.',
    };
  return {type: 'attachment', card_id: card.id, target_id: target.id};
}
