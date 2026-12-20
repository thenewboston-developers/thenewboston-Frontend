import styled, {keyframes} from 'styled-components';

import {chess} from './theme';

const MOVE_MS = 200;

const appear = keyframes`
  from {
    opacity: 0;
    transform: scale(0.7);
  }
`;

const leave = keyframes`
  to {
    opacity: 0;
    transform: scale(0.6);
  }
`;

const open = keyframes`
  from {
    opacity: 0;
    transform: scale(0.92);
  }
`;

// The square a move may land on: a dot on an empty square, a ring around a piece that can be taken
export const Target = styled.span<{$capture: boolean}>`
  background: ${({$capture}) => ($capture ? 'transparent' : '#0a2a2e59')};
  border-radius: 50%;
  box-shadow: ${({$capture}) => ($capture ? 'inset 0 0 0 0.85cqw #0a2a2e73' : 'none')};
  inset: ${({$capture}) => ($capture ? '4%' : '35%')};
  pointer-events: none;
  position: absolute;
`;

export const Board = styled.div`
  aspect-ratio: 1;
  border-radius: 6px;
  box-shadow:
    0 0 0 1px #0006,
    0 18px 40px #0007;
  container-type: inline-size;
  isolation: isolate;
  position: relative;
  user-select: none;
  width: 100%;
`;

export const File = styled.span`
  bottom: 3%;
  position: absolute;
  right: 6%;
`;

export const Grid = styled.div`
  border-radius: inherit;
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  grid-template-rows: repeat(8, 1fr);
  height: 100%;
  overflow: hidden;
  width: 100%;
`;

// The pieces live above the squares so one can slide from square to square
export const Pieces = styled.div`
  inset: 0;
  pointer-events: none;
  position: absolute;
  z-index: 1;
`;

export const PieceSlot = styled.div`
  display: grid;
  height: 12.5%;
  left: 0;
  place-items: center;
  position: absolute;
  top: 0;
  transition: transform ${MOVE_MS}ms cubic-bezier(0.22, 0.8, 0.3, 1);
  width: 12.5%;
  will-change: transform;
  z-index: 1;

  svg {
    filter: drop-shadow(0 0.5cqw 0.3cqw #0216114d);
    height: 88%;
    transition:
      filter 120ms,
      transform 120ms;
    width: 88%;
  }

  &[data-state='moved'] {
    z-index: 2;
  }

  &[data-state='entered'] svg {
    animation: ${appear} ${MOVE_MS}ms ease-out;
  }

  &[data-state='leaving'] {
    z-index: 0;

    svg {
      animation: ${leave} 160ms ${MOVE_MS - 80}ms ease-in both;
    }
  }

  &[data-dragging='true'] {
    transition: none;
    z-index: 4;

    svg {
      filter: drop-shadow(0 1.6cqw 1.2cqw #02161180);
      transform: scale(1.14);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;

    svg {
      animation: none !important;
      transition: none;
    }

    &[data-state='leaving'] {
      display: none;
    }
  }
`;

export const Promotion = styled.div<{$up: boolean}>`
  animation: ${open} 140ms ease-out;
  background: ${chess.ivory};
  border-radius: 1.2cqw;
  box-shadow:
    0 0 0 1px #0005,
    0 2cqw 5cqw #000a;
  display: flex;
  flex-direction: ${({$up}) => ($up ? 'column-reverse' : 'column')};
  overflow: hidden;
  position: absolute;
  transform-origin: ${({$up}) => ($up ? 'bottom' : 'top')};
  width: 12.5%;
  z-index: 6;
  ${({$up}) => ($up ? 'bottom: 0;' : 'top: 0;')}

  button {
    align-items: center;
    aspect-ratio: 1;
    background: transparent;
    border: 0;
    color: ${chess.ink};
    cursor: pointer;
    display: flex;
    font: inherit;
    justify-content: center;
    padding: 0;
    width: 100%;
  }

  button:hover,
  button:focus-visible {
    background: ${chess.gold};
    outline: 0;
  }

  button svg {
    height: 86%;
    width: 86%;
  }

  button[data-cancel] {
    aspect-ratio: 2;
    background: #0b2a2e1f;
    font-size: clamp(14px, 4cqw, 22px);
    font-weight: 700;
    line-height: 1;
  }

  button[data-cancel]:hover,
  button[data-cancel]:focus-visible {
    background: #0b2a2e40;
  }

  span {
    clip-path: inset(50%);
    height: 1px;
    overflow: hidden;
    position: absolute;
    white-space: nowrap;
    width: 1px;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Rank = styled.span`
  left: 5%;
  position: absolute;
  top: 4%;
`;

// Dims the board while the player chooses what a pawn becomes
export const Scrim = styled.button`
  background: #05161c8c;
  border: 0;
  border-radius: inherit;
  cursor: default;
  inset: 0;
  padding: 0;
  position: absolute;
  z-index: 5;
`;

export const Square = styled.button<{$dark: boolean}>`
  background-color: ${({$dark}) => ($dark ? chess.boardDark : chess.boardLight)};
  border: 0;
  border-radius: 0;
  color: ${({$dark}) => ($dark ? chess.boardLight : chess.boardDark)};
  font-family: inherit;
  font-size: clamp(8px, 2.1cqw, 13px);
  font-weight: 700;
  line-height: 1;
  min-height: 0;
  min-width: 0;
  padding: 0;
  position: relative;
  touch-action: manipulation;
  user-select: none;

  &:disabled {
    opacity: 1;
  }

  &[aria-disabled='false'] {
    cursor: pointer;
  }

  &[data-movable='true'] {
    cursor: grab;
  }

  &[data-last='true'] {
    background-image: linear-gradient(#f3df5a80, #f3df5a80);
  }

  &[data-selected='true'] {
    background-image: linear-gradient(#f6cf46cc, #f6cf46cc);
  }

  &[data-check='true'] {
    background-image: radial-gradient(circle at center, #ff3b2ef2 0, #e5352ac7 32%, #e5352a00 74%);
  }

  &[data-over='true'],
  &[aria-disabled='false'][data-target='true']:hover {
    background-image: linear-gradient(#0a2a2e47, #0a2a2e47);
  }

  &[data-over='true'] ${Target}, &[aria-disabled='false'][data-target='true']:hover ${Target} {
    opacity: 0;
  }

  &:focus-visible {
    box-shadow:
      inset 0 0 0 0.5cqw ${chess.ink},
      inset 0 0 0 0.9cqw ${chess.gold};
    outline: 0;
    z-index: 3;
  }
`;
