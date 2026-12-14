import {useEffect, useLayoutEffect, useRef, useState} from 'react';

import CardFace from 'components/Casino/CardFace';

import {prefersReducedMotion} from '../hooks';
import {describeCard} from '../utils';

import * as S from './Styles';

interface CardProps {
  // Dealt from the shoe: the card flies to its place and turns over as it lands
  animate?: boolean;
  // `null` is a card lying face down
  card: string | null;
  className?: string;
  // The middle of the shoe's mouth, where a dealt card starts from
  getOrigin?(): DOMRect | null;
  // The one card of a double down lies across the hand
  sideways?: boolean;
  // Shortens every movement: 1 is the normal pace
  speed?: number;
}

const TURN_DELAY = 230;

/**
 * A playing card on the felt. A dealt card leaves the shoe face down, flies to its place and turns over as it lands;
 * the dealer's hole card turns over where it lies once its value is known.
 */
const Card = ({animate = false, card, className, getOrigin, sideways = false, speed = 1}: CardProps) => {
  const [flying] = useState(() => animate && !prefersReducedMotion());
  const [faceUp, setFaceUp] = useState(() => !!card && !flying);
  const flyer = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);
  // The face stays drawn while a card is turned back over
  const shown = useRef(card);
  if (card) shown.current = card;

  useLayoutEffect(() => {
    const element = flyer.current;
    const origin = flying ? getOrigin?.() : null;
    if (!element || !origin) return;
    const bounds = element.getBoundingClientRect();
    const x = origin.left + origin.width / 2 - (bounds.left + bounds.width / 2);
    const y = origin.top + origin.height / 2 - (bounds.top + bounds.height / 2);
    // A card lying across the hand measures its flight along its own turned axes
    element.style.setProperty('--from-x', `${sideways ? y : x}px`);
    element.style.setProperty('--from-y', `${sideways ? -x : y}px`);
    // The flight happens once, when the card is dealt
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const dealt = flying && !mounted.current;
    mounted.current = true;
    if (!card) {
      setFaceUp(false);
      return undefined;
    }
    if (!dealt) {
      setFaceUp(true);
      return undefined;
    }
    const timer = setTimeout(() => setFaceUp(true), TURN_DELAY * speed);
    return () => clearTimeout(timer);
    // Only a change of the card itself turns it over
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card]);

  return (
    <S.Card $sideways={sideways} aria-label={describeCard(card)} className={className} role="img">
      <S.Flyer $flying={flying} ref={flyer}>
        <S.Flipper $faceUp={faceUp}>
          <S.Front>{shown.current && <CardFace card={shown.current} />}</S.Front>
          <S.Back />
        </S.Flipper>
      </S.Flyer>
    </S.Card>
  );
};

export {CardFace};
export default Card;
