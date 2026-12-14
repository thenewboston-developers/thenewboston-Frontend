import {LetItRideHand} from 'types/casino';
import {DECK, PAYTABLE, rankHand} from 'utils/letItRide';

export const FINISHES: LetItRideHand[] = [...PAYTABLE.map(({hand}) => hand), 'no_win'];

// Only cards already face up count. Each unordered pair (or single card) is equally likely.
export const strongestFinish = (cards: string[]) => {
  if (cards.length !== 3 && cards.length !== 4) throw new Error('Show three or four cards.');
  const unseen = DECK.filter((card) => !cards.includes(card));
  let best = FINISHES.length;
  let count = 0;
  let example: string[] = [];
  let total = 0;

  const check = (draw: string[]) => {
    const rank = FINISHES.indexOf(rankHand([...cards, ...draw]));
    if (rank < best) {
      best = rank;
      count = 0;
      example = draw;
    }
    if (rank === best) count += 1;
    total += 1;
  };

  unseen.forEach((first, index) => {
    if (cards.length === 4) check([first]);
    else unseen.slice(index + 1).forEach((second) => check([first, second]));
  });
  return {count, example, hand: FINISHES[best], total};
};
