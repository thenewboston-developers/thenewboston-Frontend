import CardFace from 'components/Casino/CardFace';

import {describeCard, getRankLabel, isRedCard, SUIT_SYMBOLS} from '../utils';

import * as S from './Styles';

interface CardProps {
  card: string | null;
  dealOrder: number;
  dimmed: boolean;
  lifted: boolean;
}

const Card = ({card, dealOrder, dimmed, lifted}: CardProps) => (
  <S.Card
    $dimmed={dimmed}
    $lifted={lifted}
    $order={dealOrder}
    aria-label={card ? describeCard(card) : 'Face-down card'}
    role="img"
  >
    <S.Inner $faceUp={!!card}>
      <S.Back aria-hidden="true" />
      <S.Face aria-hidden="true">
        {card && (
          <>
            <CardFace card={card} />
            <S.CompactIndex $red={isRedCard(card)}>
              {getRankLabel(card)}
              <span>
                {SUIT_SYMBOLS[card[1]]}
                {'\uFE0E'}
              </span>
            </S.CompactIndex>
          </>
        )}
      </S.Face>
    </S.Inner>
  </S.Card>
);

export default Card;
