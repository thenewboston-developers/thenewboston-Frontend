import {CSSProperties, useEffect, useRef, useState} from 'react';

import CardFace from 'components/Casino/CardFace';

import {prefersReducedMotion} from '../theme';

import * as S from './Styles';

const ranks: Record<string, string> = {A: 'Ace', J: 'Jack', K: 'King', Q: 'Queen', T: '10'};
const suits: Record<string, [string, string]> = {
  C: ['clubs', '♣'],
  D: ['diamonds', '♦'],
  H: ['hearts', '♥'],
  S: ['spades', '♠'],
};

interface Props {
  // Undefined is a card lying face down, or an empty place on the board
  card?: string;
  // Not part of the winning hand
  dim?: boolean;
  // A card dealt face down that turns over this many milliseconds after it lands
  flipAfter?: number;
  // Face down rather than absent
  hidden?: boolean;
  // Part of the winning hand
  lit?: boolean;
  style?: CSSProperties;
}

export const describeCard = (card: string) => {
  const value = card.toUpperCase();
  const rank = value.slice(0, -1);
  return `${ranks[rank] ?? rank} of ${suits[value.slice(-1)]?.[0] ?? 'cards'}`;
};

/**
 * A playing card on the felt. It is drawn with both sides so it can turn over where it lies: a community card as it
 * is dealt, and an opponent's cards at the showdown.
 */
const Card = ({card, dim = false, flipAfter, hidden = false, lit = false, style}: Props) => {
  const [turning] = useState(() => flipAfter !== undefined && !!card && !prefersReducedMotion());
  const [faceUp, setFaceUp] = useState(() => !!card && !turning);
  // The face stays drawn while the card is being turned back over
  const shown = useRef(card);
  if (card) shown.current = card;

  useEffect(() => {
    if (!card) {
      setFaceUp(false);
      return undefined;
    }
    if (!turning) {
      setFaceUp(true);
      return undefined;
    }
    const timer = setTimeout(() => setFaceUp(true), flipAfter);
    return () => clearTimeout(timer);
    // Only a change of the card itself turns it over
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card]);

  if (!card && !hidden) return <S.Slot aria-hidden style={style} />;

  const value = (shown.current ?? '').toUpperCase();
  const rank = value.slice(0, -1);
  const suit = value.slice(-1);

  return (
    <S.Card
      $dim={dim}
      $lit={lit}
      aria-label={card ? describeCard(card) : 'Hidden card'}
      data-landing={turning || undefined}
      role="img"
      style={style}
    >
      <S.Flipper $faceUp={faceUp}>
        <S.Front>
          {value && (
            <>
              <CardFace card={value} />
              <S.CompactIndex $red={suit === 'D' || suit === 'H'} aria-hidden>
                {rank === 'T' ? '10' : rank}
                <span>{suits[suit]?.[1]}</span>
              </S.CompactIndex>
            </>
          )}
        </S.Front>
        <S.Back />
      </S.Flipper>
    </S.Card>
  );
};

export default Card;
