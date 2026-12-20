import * as S from './Styles';

// Strongest first. `made` is how many of the five cards make the hand; the rest only break ties.
const HANDS: {cards: string; category: number; made: number; name: string; note: string}[] = [
  {cards: 'As Ks Qs Js Ts', category: 9, made: 5, name: 'Royal flush', note: 'Ace to ten, all one suit'},
  {cards: '9h 8h 7h 6h 5h', category: 8, made: 5, name: 'Straight flush', note: 'Five in a row, all one suit'},
  {cards: 'Qc Qd Qh Qs 4d', category: 7, made: 4, name: 'Four of a kind', note: 'Four cards of one rank'},
  {cards: 'Jc Jd Jh 8s 8d', category: 6, made: 5, name: 'Full house', note: 'Three of one rank and two of another'},
  {cards: 'Ad Jd 8d 6d 2d', category: 5, made: 5, name: 'Flush', note: 'Five cards of one suit'},
  {cards: 'Tc 9d 8h 7s 6c', category: 4, made: 5, name: 'Straight', note: 'Five in a row, any suits'},
  {cards: '7c 7d 7h Ks 3d', category: 3, made: 3, name: 'Three of a kind', note: 'Three cards of one rank'},
  {cards: 'Ac Ad 9h 9s 5c', category: 2, made: 4, name: 'Two pair', note: 'Two different pairs'},
  {cards: 'Kc Kd Jh 7s 4c', category: 1, made: 2, name: 'One pair', note: 'Two cards of one rank'},
  {cards: 'Ah Jc 8d 6s 3c', category: 0, made: 1, name: 'High card', note: 'Nothing else: the highest card plays'},
];
const SUITS: Record<string, string> = {c: '♣', d: '♦', h: '♥', s: '♠'};

/** Every poker hand from strongest to weakest. `current` marks the hand the player holds right now. */
const Rankings = ({current}: {current?: number}) => (
  <S.Ranks aria-label="Poker hands from strongest to weakest">
    {HANDS.map(({cards, category, made, name, note}) => (
      <S.Rank $current={category === current} key={name}>
        <S.Minis aria-hidden>
          {cards.split(' ').map((card, index) => (
            <S.Mini $kicker={index >= made} $red={'dh'.includes(card[1])} key={card}>
              {card[0] === 'T' ? '10' : card[0]}
              <i>{SUITS[card[1]]}</i>
            </S.Mini>
          ))}
        </S.Minis>
        <strong>
          {name}
          {category === current && <em>Your hand</em>}
        </strong>
        <small>{note}</small>
      </S.Rank>
    ))}
  </S.Ranks>
);

export default Rankings;
