import styled, {css, keyframes} from 'styled-components';

import {breakpoints} from 'styles';

import {easing, fadeIn, fonts, palette, shadows} from '../../theme';

// Below this width the two maps sit one under the other and the dialog fills the screen
const NARROW = '860px';
// A compact dialog fills the screen only on a phone
const COMPACT_NARROW = '560px';

const rise = keyframes`
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.985);
  }

  to {
    opacity: 1;
    transform: none;
  }
`;

// A panel at the side comes in from its edge
const slide = keyframes`
  from {
    opacity: 0;
    transform: translateX(28px);
  }

  to {
    opacity: 1;
    transform: none;
  }
`;

export const Actions = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: flex-end;

  @media (max-width: ${breakpoints.mini}) {
    > button {
      flex: 1 1 0;
    }
  }
`;

// The world map beside the plot map, or over it where there is no room for both
export const Body = styled.div`
  align-items: start;
  display: grid;
  flex: 1 1 auto;
  gap: 18px 22px;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 18px 22px 20px;

  @media (max-width: ${NARROW}) {
    grid-template-columns: minmax(0, 1fr);
    padding: 14px 16px 18px;
  }
`;

export const Close = styled.button`
  align-items: center;
  align-self: flex-start;
  background: none;
  border: 0;
  border-radius: 999px;
  color: ${palette.muted};
  cursor: pointer;
  display: flex;
  flex-shrink: 0;
  height: 36px;
  justify-content: center;
  margin: -4px -8px 0 0;
  padding: 0;
  transition:
    background 0.15s ease,
    color 0.15s ease;
  width: 36px;

  &:hover:enabled {
    background: ${palette.sand};
    color: ${palette.text};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// One step of the purchase: its heading, a line about it, and its map
export const Column = styled.section`
  display: grid;
  gap: 10px;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;

  h3 {
    align-items: center;
    display: flex;
    font: 650 14.5px/1.3 ${fonts.ui};
    gap: 9px;
    letter-spacing: -0.005em;
    margin: 0;
  }
`;

export const Dialog = styled.div<{$compact?: boolean; $side?: boolean}>`
  animation: ${({$side}) => ($side ? slide : rise)} 0.24s ${easing.out} both;
  background: ${palette.paper};
  border-radius: 20px;
  box-shadow: 0 30px 80px -20px rgba(13, 31, 26, 0.6);
  color: ${palette.text};
  display: flex;
  flex-direction: column;
  font-family: ${fonts.ui};
  max-height: 100%;
  outline: none;
  overflow: hidden;
  width: ${({$compact}) => ($compact ? 'min(480px, 100%)' : 'min(1120px, 100%)')};

  @media (max-width: ${({$compact}) => ($compact ? COMPACT_NARROW : NARROW)}) {
    border-radius: 0;
    height: 100%;
    width: 100%;
  }

  ${({$side}) =>
    $side &&
    css`
      border-radius: 20px 0 0 20px;
      height: 100%;
      width: min(560px, 100%);

      @media (max-width: ${COMPACT_NARROW}) {
        border-radius: 0;
      }
    `}

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// What is being bought, in a line under the title: who sells it, its size and what it does
export const Facts = styled.p`
  align-items: center;
  color: ${palette.muted};
  display: flex;
  flex-wrap: wrap;
  font-size: 12.5px;
  gap: 3px 6px;
  line-height: 1.45;
  margin: 4px 0 0;

  strong {
    color: ${palette.text};
    font-weight: 650;
  }
`;

export const Head = styled.header`
  align-items: center;
  border-bottom: 1px solid ${palette.line};
  display: flex;
  flex-shrink: 0;
  gap: 14px;
  padding: 16px 22px 14px;

  h2 {
    font: 600 22px/1.2 ${fonts.display};
    letter-spacing: -0.01em;
    margin: 0;
  }

  @media (max-width: ${NARROW}) {
    gap: 12px;
    padding: 12px 16px;

    h2 {
      font-size: 19px;
    }
  }
`;

export const HeadText = styled.div`
  flex: 1 1 auto;
  min-width: 0;
`;

// The dimmed page behind the dialog. It sits over everything on the page and under the game's floating messages.
export const Overlay = styled.div<{$compact?: boolean; $side?: boolean}>`
  align-items: center;
  animation: ${fadeIn} 0.2s ease-out both;
  backdrop-filter: blur(3px);
  background: rgba(13, 31, 26, 0.58);
  display: flex;
  inset: 0;
  justify-content: center;
  padding: 16px;
  position: fixed;
  z-index: 50;

  @media (max-width: ${({$compact}) => ($compact ? COMPACT_NARROW : NARROW)}) {
    padding: 0;
  }

  ${({$side}) =>
    $side &&
    css`
      backdrop-filter: none;
      background: rgba(13, 31, 26, 0.4);
      justify-content: flex-end;
      padding: 0;
    `}

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// What the open plot means for the thing being placed: which countries it would reach from there
export const Reach = styled.p<{$warning?: boolean}>`
  align-items: flex-start;
  background: ${({$warning}) => ($warning ? palette.goldWash : palette.sand)};
  border-radius: 10px;
  color: ${palette.text};
  display: flex;
  font-size: 12.5px;
  gap: 8px;
  line-height: 1.45;
  margin: 0;
  padding: 8px 10px;

  > svg {
    color: ${({$warning}) => ($warning ? palette.goldDeep : palette.moss)};
    flex-shrink: 0;
    margin-top: 2px;
  }

  strong {
    font-weight: 650;
  }
`;

// The bar under the maps: what is bought, where it will stand and what the treasury pays, with the way to buy it
export const Review = styled.footer`
  align-items: center;
  background: ${palette.white};
  border-top: 1px solid ${palette.line};
  display: grid;
  flex-shrink: 0;
  gap: 10px 20px;
  grid-template-columns: minmax(0, 1fr) auto;
  padding: 14px 22px;

  @media (max-width: ${NARROW}) {
    grid-template-columns: minmax(0, 1fr);
    padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
  }
`;

export const ReviewText = styled.div<{$tone?: 'done' | 'problem'}>`
  display: grid;
  gap: 3px;
  min-width: 0;

  > strong {
    color: ${({$tone}) => {
      if ($tone === 'problem') return palette.emberDeep;
      return $tone === 'done' ? '#2a6248' : palette.text;
    }};
    font-size: 14px;
    font-weight: 700;
    letter-spacing: -0.005em;
    line-height: 1.4;
  }

  > strong > svg {
    margin-right: 6px;
    vertical-align: -2.5px;
  }

  > span {
    color: ${palette.muted};
    font-size: 12.5px;
    line-height: 1.5;
  }

  > span strong {
    color: ${palette.text};
    font-feature-settings: 'tnum';
    font-variant-numeric: tabular-nums;
    font-weight: 650;
  }
`;

// The number of a step, beside its heading
export const StepNumber = styled.span`
  align-items: center;
  background: ${palette.forest};
  border-radius: 999px;
  color: ${palette.white};
  display: inline-flex;
  flex-shrink: 0;
  font: 700 11.5px/1 ${fonts.ui};
  height: 20px;
  justify-content: center;
  width: 20px;
`;
