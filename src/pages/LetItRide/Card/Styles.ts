import styled, {css, keyframes} from 'styled-components';

import {table} from '../theme';

import back from './back.svg';

const dealIn = keyframes`
  from { opacity: 0; transform: translate3d(22px, -24px, 0) rotate(6deg) scale(0.92); }
`;

const side = css`
  backface-visibility: hidden;
  border-radius: inherit;
  inset: 0;
  position: absolute;
`;

export const Back = styled.span`
  ${side};
  background: url(${back}) center / cover;
`;

export const Card = styled.span<{$dimmed: boolean; $lifted: boolean; $order: number}>`
  animation: ${dealIn} 0.38s cubic-bezier(0.2, 0.8, 0.3, 1) backwards;
  animation-delay: ${({$order}) => $order * 70}ms;
  aspect-ratio: 5 / 7;
  border-radius: calc(var(--card-width) * 0.085);
  display: block;
  filter: ${({$dimmed}) => ($dimmed ? 'brightness(0.68) saturate(0.7)' : 'none')};
  perspective: 700px;
  transition:
    filter 0.3s ease,
    translate 0.3s ease;
  translate: 0 ${({$lifted}) => ($lifted ? '-7px' : '0')};
  width: var(--card-width);

  @media (prefers-reduced-motion: reduce) {
    animation: none;
    transition: none;
  }
`;

// At phone sizes use a single oversized index so even a ten reads easily.
export const CompactIndex = styled.span<{$red: boolean}>`
  align-items: center;
  color: ${({$red}) => ($red ? table.red : table.spade)};
  display: none;
  flex-direction: column;
  font:
    bold calc(var(--card-width) * 0.51) / 1 Georgia,
    serif;
  height: 100%;
  justify-content: center;

  span {
    font-size: calc(var(--card-width) * 0.58);
    font-weight: 400;
  }

  @container play (max-width: 510px) {
    display: flex;
  }
`;

export const Face = styled.span`
  ${side};
  background: linear-gradient(160deg, #fff, #fffaf0);
  transform: rotateY(180deg);

  svg {
    display: block;
    height: 100%;
    width: 100%;

    @container play (max-width: 510px) {
      display: none;
    }
  }
`;

export const Inner = styled.span<{$faceUp: boolean}>`
  border-radius: inherit;
  box-shadow:
    0 2px 0 #c4c0b6,
    0 4px 6px #20041f59,
    0 10px 18px #20041f59;
  display: block;
  height: 100%;
  position: relative;
  transform: rotateY(${({$faceUp}) => ($faceUp ? '180deg' : '0deg')});
  transform-style: preserve-3d;
  transition: transform 0.5s cubic-bezier(0.3, 0.7, 0.2, 1);
  width: 100%;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;
