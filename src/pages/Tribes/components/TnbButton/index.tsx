// The button that spends TNB: Finish now, and the Pay that confirms it. It wears thenewboston's own colors, a black
// face in a red ring with the TNB coin and the price in red, so a payment never looks like any other button in the
// game. A light runs around the ring and across the face now and then, the coin turns over under the pointer and a
// click throws sparks from where it landed. All of that stays still for players who ask for less motion.

import {AnimationEvent, ButtonHTMLAttributes, forwardRef, MouseEvent, ReactNode, useState} from 'react';

import tnbLogo from 'assets/tnb-logo.svg';

import {count} from '../../common';

import * as S from './Styles';

// The directions the sparks of one click fly in, in degrees, and how far
const SPARKS = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((angle, index) => ({
  angle,
  distance: index % 2 ? 20 : 30,
}));

type Burst = {id: number; x: string; y: string};

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  // What the button does, before its price
  children: ReactNode;
  // What joins the words and the price in the button's text, as in "Finish now · 30 TNB" or "Pay 30 TNB"
  joiner?: string;
  price: number;
  size?: 'regular' | 'small';
};

const TnbButton = forwardRef<HTMLButtonElement, Props>(
  ({children, joiner = ' · ', onClick, price, size = 'regular', type = 'button', ...rest}, ref) => {
    const [bursts, setBursts] = useState<Burst[]>([]);

    // Each spark ends on its own too, and their ends bubble up: only the burst's own ring, which lasts longest, ends it
    const handleBurstEnd = (event: AnimationEvent<HTMLSpanElement>, id: number) => {
      if (event.target === event.currentTarget) setBursts((current) => current.filter((entry) => entry.id !== id));
    };

    // A click from the keyboard has no place on the button, so its sparks come from the middle
    const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
      const box = event.currentTarget.getBoundingClientRect();
      const pointed = event.detail > 0 && box.width > 0;
      setBursts((current) => [
        ...current.slice(-2),
        {
          id: Date.now() + Math.random(),
          x: pointed ? `${event.clientX - box.left}px` : '50%',
          y: pointed ? `${event.clientY - box.top}px` : '50%',
        },
      ]);
      onClick?.(event);
    };

    return (
      <S.Shell $size={size} onClick={handleClick} ref={ref} type={type} {...rest}>
        <S.Ring aria-hidden />
        <S.Face $size={size}>
          <S.Coin $size={size} aria-hidden>
            <img alt="" draggable={false} src={tnbLogo} />
          </S.Coin>
          <S.Label>{children}</S.Label>
          <S.Joiner>{joiner}</S.Joiner>
          <S.Price $size={size}>
            <strong>{count(price)}</strong> <small>TNB</small>
          </S.Price>
        </S.Face>
        {bursts.map(({id, x, y}) => (
          <S.Burst
            aria-hidden
            key={id}
            onAnimationEnd={(event) => handleBurstEnd(event, id)}
            style={{'--x': x, '--y': y} as Record<string, string>}
          >
            {SPARKS.map(({angle, distance}) => (
              <S.Spark
                key={angle}
                style={{'--angle': `${angle}deg`, '--distance': `${distance}px`} as Record<string, string>}
              />
            ))}
          </S.Burst>
        ))}
      </S.Shell>
    );
  },
);

TnbButton.displayName = 'TnbButton';

export default TnbButton;
