import CardFace from 'components/Casino/CardFace';

import * as S from './Styles';

const ranks: Record<string, string> = {A: 'Ace', J: 'Jack', K: 'King', Q: 'Queen', T: '10'};
const suits: Record<string, [string, string]> = {
  C: ['clubs', '♣'],
  D: ['diamonds', '♦'],
  H: ['hearts', '♥'],
  S: ['spades', '♠'],
};

const Card = ({card, hidden = false}: {card?: string; hidden?: boolean}) => {
  if (!card) return hidden ? <S.Back aria-label="Hidden card" role="img" /> : <S.Slot aria-hidden />;

  const value = card.toUpperCase();
  const rank = value.slice(0, -1);
  const suit = value.slice(-1);
  const [name, symbol] = suits[suit];

  return (
    <S.Face aria-label={`${ranks[rank] ?? rank} of ${name}`} role="img">
      <CardFace card={value} />
      <S.CompactIndex $red={suit === 'D' || suit === 'H'} aria-hidden>
        {rank === 'T' ? '10' : rank}
        <span>{symbol}</span>
      </S.CompactIndex>
    </S.Face>
  );
};

export default Card;
