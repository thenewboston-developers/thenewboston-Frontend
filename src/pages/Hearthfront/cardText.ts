import type {CardData} from './api';

/** Lore is presentation text; mechanics come from the card's actual rules. */
export function cardLore(card: CardData): string {
  return card.description?.trim() || `${card.name} has a story still to tell.`;
}

export function cardSkill(
  card: Pick<CardData, 'type' | 'item_type' | 'amount' | 'ability'>,
  compact = false,
): string | null {
  if (card.type === 'item') {
    if (card.item_type === 'heal') {
      return `Restore ${card.amount ?? 3} health${compact ? '' : ' during this battle'}.`;
    }
    if (card.item_type === 'boost') {
      return `+${card.amount ?? 2} Attack this round.`;
    }
    if (card.item_type === 'shield') {
      return `Absorb ${card.amount ?? 3} damage this round${compact ? '' : ', after Guard'}.`;
    }
    return null;
  }
  if (card.ability === 'rest_two') return 'Rest restores 2 health.';
  if (card.ability === 'death_attack') {
    return 'While on the board, gain +1 Attack this match per fallen character.';
  }
  return null;
}
