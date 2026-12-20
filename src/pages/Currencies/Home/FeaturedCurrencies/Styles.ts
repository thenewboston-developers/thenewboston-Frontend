import styled, {css, keyframes} from 'styled-components';

import {colors, fonts, radii} from 'styles';

import {NARROW, STRIP_GAP, STRIP_MIN_WIDTH} from './utils';

const pulse = keyframes`
  50% {
    opacity: 0.72;
  }
`;

// The showcase measures itself (see NARROW), so it is the same in a narrow window and next to a wide menu
export const Container = styled.section`
  container: featured-currencies / inline-size;
  margin-bottom: 36px;
`;

// Takes the room of the showcase until the currencies arrive, so the list below does not move
export const Placeholder = styled.div`
  animation: ${pulse} 1.6s ease-in-out infinite;
  background: #0c1116;
  border-radius: 24px;
  height: 480px;

  /* As tall as one panel and the buttons under it */
  ${NARROW} {
    border-radius: 20px;
    height: 678px;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// The way to the other currencies while only one panel fits
export const Rail = styled.div`
  display: none;

  ${NARROW} {
    display: grid;
    gap: 8px;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    margin-top: 10px;
  }
`;

export const RailButton = styled.button<{$isActive: boolean}>`
  align-items: center;
  background: ${colors.white};
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.medium};
  color: ${colors.primary};
  cursor: pointer;
  display: flex;
  font-family: ${fonts.family.default};
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  gap: 8px;
  justify-content: center;
  min-height: 48px;
  min-width: 0;
  outline: none;
  padding: 6px 8px;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;

  img {
    border-radius: 50%;
    flex-shrink: 0;
    height: 28px;
    object-fit: cover;
    width: 28px;
  }

  span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &:focus-visible {
    box-shadow:
      0 0 0 2px ${colors.white},
      0 0 0 4px ${colors.palette.blue[500]};
  }

  &:hover {
    border-color: ${colors.borderDarker};
  }

  ${({$isActive}) =>
    $isActive &&
    css`
      background: ${colors.primary};
      border-color: ${colors.primary};
      color: ${colors.white};

      &:hover {
        border-color: ${colors.primary};
      }
    `}
`;

/*
 * As tall as the panel that says the most, and no lower than the placeholder, so the page stays where it is when the
 * currencies arrive and when another one comes on show.
 *
 * Wide: the panels stand side by side. The one on show takes all the room the others leave (--open), the others
 * wait as strips (--strip), which get what is left once the panel on show has the room it likes to have. Narrow: the
 * panels lie on top of each other and only the one on show is visible, which makes the stage as tall as its tallest
 * panel, so it keeps its height when the currency changes.
 */
export const Stage = styled.div<{$count: number}>`
  --count: ${({$count}) => $count};
  --gap: ${STRIP_GAP}px;
  --open: calc(100cqw - (var(--count) - 1) * (var(--strip) + var(--gap)));
  --strip: clamp(${STRIP_MIN_WIDTH}px, calc((100cqw - 760px) / max(var(--count) - 1, 1) - var(--gap)), 104px);
  display: flex;
  gap: var(--gap);
  min-height: 480px;

  /* The countdown to the next currency waits while the showcase is being read or used */
  &:focus-within [data-rotation-progress] {
    animation-play-state: paused;
  }

  @media (hover: hover) {
    &:hover [data-rotation-progress] {
      animation-play-state: paused;
    }
  }

  /* What a panel says takes a different number of lines on every screen. The height it gets is enough for nearly all
     of them, so the page does not move when the currencies arrive */
  ${NARROW} {
    --open: 100cqw;
    display: grid;
    min-height: 620px;
  }
`;
