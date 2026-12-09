import styled, {keyframes} from 'styled-components';

import {easing, fonts} from '../../theme';

type Size = 'regular' | 'small';

// thenewboston's red, as on the TNB coin, with a lighter and a darker shade of it
const RED = '#dc0d16';
const RED_BRIGHT = '#ff3b45';
const RED_DEEP = '#8f060d';
const RING = 1.5;

const RADIUS: Record<Size, number> = {regular: 12, small: 10};

// The light that runs around the ring
const orbit = keyframes`
  from {
    transform: translate(-50%, -50%) rotate(0deg);
  }

  to {
    transform: translate(-50%, -50%) rotate(360deg);
  }
`;

// The light that crosses the face now and then: quickly, then a long rest
const sheen = keyframes`
  0% {
    left: -70%;
  }

  28%,
  100% {
    left: 130%;
  }
`;

// The ring a click sends out around the button
const shock = keyframes`
  from {
    box-shadow:
      0 0 0 0 rgba(255, 59, 69, 0.6),
      0 0 18px 2px rgba(255, 59, 69, 0.35);
  }

  to {
    box-shadow:
      0 0 0 14px rgba(255, 59, 69, 0),
      0 0 18px 2px rgba(255, 59, 69, 0);
  }
`;

const fly = keyframes`
  0% {
    opacity: 1;
    transform: rotate(var(--angle)) translateX(0) scale(1.2);
  }

  70% {
    opacity: 1;
  }

  100% {
    opacity: 0;
    transform: rotate(var(--angle)) translateX(var(--distance)) scale(0.3);
  }
`;

// One click's ring and sparks, which fly out from where the button was pressed
export const Burst = styled.span`
  animation: ${shock} 0.7s ${easing.out} forwards;
  border-radius: inherit;
  inset: 0;
  pointer-events: none;
  position: absolute;
  z-index: 2;

  @media (prefers-reduced-motion: reduce) {
    display: none;
  }
`;

// The coin turns over once under the pointer
export const Coin = styled.span<{$size: Size}>`
  display: inline-flex;
  filter: drop-shadow(0 0 5px rgba(255, 43, 54, 0.55));
  flex-shrink: 0;
  height: ${({$size}) => ($size === 'small' ? 17 : 20)}px;
  transition: transform 0.7s ${easing.spring};
  width: ${({$size}) => ($size === 'small' ? 17 : 20)}px;

  img {
    border-radius: 50%;
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.85);
    display: block;
    height: 100%;
    width: 100%;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const Face = styled.span<{$size: Size}>`
  align-items: center;
  background:
    radial-gradient(120% 150% at 50% -30%, rgba(255, 255, 255, 0.16) 0%, transparent 55%),
    linear-gradient(180deg, #232327 0%, #0c0c0e 100%);
  border-radius: ${({$size}) => RADIUS[$size] - RING}px;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.14),
    inset 0 -1px 0 rgba(0, 0, 0, 0.6);
  color: #fff;
  display: flex;
  font: 650 ${({$size}) => ($size === 'small' ? '12.5px' : '13.5px')} / 1.2 ${fonts.ui};
  gap: ${({$size}) => ($size === 'small' ? 7 : 8)}px;
  height: 100%;
  overflow: hidden;
  padding: ${({$size}) => ($size === 'small' ? '0 4px 0 8px' : '0 5px 0 10px')};
  position: relative;
  transition: background 0.2s ease;
  white-space: nowrap;
  z-index: 1;

  &::after {
    animation: ${sheen} 4.8s ${easing.out} 1.2s infinite;
    background: linear-gradient(100deg, transparent 0%, rgba(255, 255, 255, 0.2) 50%, transparent 100%);
    bottom: 0;
    content: '';
    left: -70%;
    pointer-events: none;
    position: absolute;
    top: 0;
    transform: skewX(-20deg);
    width: 45%;
  }

  @media (prefers-reduced-motion: reduce) {
    &::after {
      animation: none;
      display: none;
    }
  }
`;

// Joins the words and the price in the button's text for screen readers, and takes no room on screen
export const Joiner = styled.span`
  clip-path: inset(50%);
  height: 1px;
  overflow: hidden;
  position: absolute;
  white-space: pre;
  width: 1px;
`;

export const Label = styled.span`
  letter-spacing: 0.01em;
  text-shadow: 0 1px 0 rgba(0, 0, 0, 0.6);
`;

// The price, in the coin's red
export const Price = styled.span<{$size: Size}>`
  align-items: baseline;
  background: linear-gradient(180deg, ${RED_BRIGHT} 0%, ${RED} 55%, #b8070f 100%);
  border-radius: ${({$size}) => ($size === 'small' ? 6 : 8)}px;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.35),
    0 1px 2px rgba(0, 0, 0, 0.5);
  display: inline-flex;
  font-variant-numeric: tabular-nums;
  gap: 3px;
  margin-left: 2px;
  padding: ${({$size}) => ($size === 'small' ? '3px 7px' : '4px 8px')};
  transition: transform 0.25s ${easing.spring};

  strong {
    font-size: ${({$size}) => ($size === 'small' ? 12.5 : 13.5)}px;
    font-weight: 750;
  }

  small {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.06em;
    opacity: 0.9;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// A dim red ring with a bright light running around it
export const Ring = styled.span`
  background: linear-gradient(135deg, ${RED} 0%, ${RED_DEEP} 45%, ${RED} 100%);
  border-radius: inherit;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  position: absolute;

  &::before {
    animation: ${orbit} 3.6s linear infinite;
    aspect-ratio: 1;
    background: conic-gradient(
      from 0deg,
      transparent 0deg,
      transparent 200deg,
      rgba(255, 59, 69, 0.6) 270deg,
      #fff 320deg,
      ${RED_BRIGHT} 335deg,
      transparent 360deg
    );
    content: '';
    left: 50%;
    position: absolute;
    top: 50%;
    width: 160%;
  }

  @media (prefers-reduced-motion: reduce) {
    &::before {
      animation: none;
      display: none;
    }
  }
`;

export const Shell = styled.button<{$size: Size}>`
  background: none;
  border: 0;
  border-radius: ${({$size}) => RADIUS[$size]}px;
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.35),
    0 6px 18px -8px rgba(220, 13, 22, 0.6);
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  font: inherit;
  height: ${({$size}) => ($size === 'small' ? 32 : 40)}px;
  isolation: isolate;
  padding: ${RING}px;
  position: relative;
  transition:
    box-shadow 0.2s ease,
    filter 0.2s ease,
    opacity 0.2s ease,
    transform 0.15s ${easing.out};

  &:hover:enabled {
    box-shadow:
      0 2px 4px rgba(0, 0, 0, 0.35),
      0 12px 28px -8px rgba(220, 13, 22, 0.8),
      0 0 0 3px rgba(220, 13, 22, 0.14);
    transform: translateY(-1px);

    ${Coin} {
      transform: rotateY(360deg);
    }

    ${Price} {
      transform: scale(1.06);
    }
  }

  &:active:enabled {
    filter: brightness(1.15);
    transform: translateY(0) scale(0.965);
  }

  &[aria-expanded='true'] {
    box-shadow:
      0 1px 2px rgba(0, 0, 0, 0.35),
      0 0 0 3px rgba(220, 13, 22, 0.18);

    ${Face} {
      background: linear-gradient(180deg, #2c2c31 0%, #17171a 100%);
    }

    ${Ring} {
      background: ${RED_BRIGHT};
    }

    ${Ring}::before {
      display: none;
    }
  }

  &:disabled {
    box-shadow: none;
    cursor: not-allowed;
    filter: grayscale(0.75);
    opacity: 0.5;

    ${Ring}::before,
    ${Face}::after {
      animation: none;
      display: none;
    }
  }

  &:focus-visible {
    outline: 2px solid ${RED_BRIGHT};
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;

    &:hover:enabled {
      transform: none;
    }
  }
`;

// One spark of a click, flying out from where the button was pressed
export const Spark = styled.span`
  animation: ${fly} 0.6s cubic-bezier(0.2, 0.8, 0.3, 1) forwards;
  background: ${RED_BRIGHT};
  border-radius: 50%;
  box-shadow: 0 0 6px 1px rgba(255, 59, 69, 0.9);
  height: 5px;
  left: var(--x, 50%);
  margin: -2.5px 0 0 -2.5px;
  position: absolute;
  top: var(--y, 50%);
  width: 5px;

  &:nth-child(even) {
    background: #fff;
    box-shadow: 0 0 6px 1px rgba(255, 255, 255, 0.85);
    height: 4px;
    width: 4px;
  }
`;
