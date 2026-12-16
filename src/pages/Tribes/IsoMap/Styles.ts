import styled, {css} from 'styled-components';

import {breakpoints} from 'styles';

import {easing, fadeIn, fonts, palette, shimmer} from '../theme';

import {COMPASS_PLATE} from './compass';

export const Canvas = styled.canvas`
  display: block;
  height: 100%;
  inset: 0;
  position: absolute;
  width: 100%;
`;

// The compass in the map's top left corner, on a plate like the buttons'. It takes no pointer, so the map under it
// stays in reach, and a tooltip there shows over it.
export const Compass = styled.svg`
  background: rgba(13, 31, 26, 0.74);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 10px;
  height: ${COMPASS_PLATE.height}px;
  left: ${COMPASS_PLATE.left}px;
  pointer-events: none;
  position: absolute;
  top: ${COMPASS_PLATE.top}px;
  width: ${COMPASS_PLATE.width}px;
  z-index: 1;
`;

export const CompassDial = styled.ellipse`
  fill: rgba(255, 255, 255, 0.05);
  stroke: rgba(244, 239, 226, 0.3);
  stroke-width: 1;
`;

export const CompassLetter = styled.text<{$north: boolean}>`
  fill: ${({$north}) => ($north ? palette.goldBright : 'rgba(244, 239, 226, 0.62)')};
  font: ${({$north}) => ($north ? 700 : 600)} 9px/1 ${fonts.ui};
`;

export const CompassNeedle = styled.polygon<{$north: boolean}>`
  fill: ${({$north}) => ($north ? palette.goldBright : 'rgba(244, 239, 226, 0.5)')};
`;

export const ControlButton = styled.button`
  align-items: center;
  background: rgba(13, 31, 26, 0.74);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 10px;
  color: ${palette.sand};
  cursor: pointer;
  display: flex;
  height: 36px;
  justify-content: center;
  padding: 0;
  pointer-events: auto;
  transition: background 0.15s ${easing.out};
  width: 36px;

  &:hover:not(:disabled) {
    background: rgba(23, 68, 58, 0.95);
  }

  &:focus-visible {
    box-shadow: 0 0 0 3px rgba(246, 200, 101, 0.7);
    outline: none;
  }

  &:disabled {
    cursor: default;
    opacity: 0.4;
  }

  &[aria-pressed='true'] {
    background: ${palette.mint};
    border-color: ${palette.mint};
    color: ${palette.ink};

    &:hover:not(:disabled) {
      background: #bfe3c9;
    }
  }
`;

// A map's buttons, in a column at the top right. `$rowOnPhones` lines them up along the bottom on phones instead, where
// a column would cover much of a short map. Only the buttons take the pointer: the gaps between them stay part of the
// map, so what a hover there outlines is what a click there opens.
export const Controls = styled.div<{$rowOnPhones?: boolean}>`
  display: flex;
  flex-direction: column;
  gap: 6px;
  pointer-events: none;
  position: absolute;
  right: 12px;
  top: 12px;
  z-index: 3;

  ${({$rowOnPhones}) =>
    $rowOnPhones &&
    css`
      @media (max-width: ${breakpoints.mini}) {
        bottom: 12px;
        flex-direction: row;
        top: auto;
      }
    `}
`;

// A map's frame. An interactive map takes every touch for itself unless `$touchAction` hands some back to the page,
// as a map that cannot move vertically does with vertical swipes. `$phoneHeight` replaces the height on phones.
export const Frame = styled.div<{
  $cursor: string;
  $height: string;
  $interactive: boolean;
  $phoneHeight?: string;
  $touchAction?: string;
}>`
  background: radial-gradient(130% 110% at 50% 0%, #22594a 0%, ${palette.pine} 52%, ${palette.ink} 100%);
  border-radius: 16px;
  cursor: ${({$cursor}) => $cursor};
  height: ${({$height}) => $height};
  isolation: isolate;
  outline: none;
  overflow: hidden;
  position: relative;
  touch-action: ${({$interactive, $touchAction}) => $touchAction ?? ($interactive ? 'none' : 'auto')};
  user-select: none;
  -webkit-tap-highlight-color: transparent;

  &:focus-visible {
    box-shadow:
      0 0 0 3px ${palette.paper},
      0 0 0 6px ${palette.gold};
  }

  ${({$phoneHeight}) =>
    $phoneHeight &&
    css`
      @media (max-width: ${breakpoints.mini}) {
        height: ${$phoneHeight};
      }
    `}
`;

// A passing note along the bottom of a map. `$raisedOnPhones` lifts it above a row of buttons there.
export const Hint = styled.div<{$raisedOnPhones?: boolean}>`
  animation: ${fadeIn} 0.2s ${easing.out};
  background: rgba(13, 31, 26, 0.88);
  border-radius: 999px;
  bottom: 14px;
  color: ${palette.sand};
  font: 500 13px/1.3 ${fonts.ui};
  left: 50%;
  padding: 8px 14px;
  pointer-events: none;
  position: absolute;
  transform: translateX(-50%);
  white-space: nowrap;

  ${({$raisedOnPhones}) =>
    $raisedOnPhones &&
    css`
      @media (max-width: ${breakpoints.mini}) {
        bottom: 60px;
      }
    `}
`;

export const Key = styled.span`
  align-items: center;
  color: ${palette.muted};
  display: inline-flex;
  font: 500 13px/1.3 ${fonts.ui};
  gap: 8px;
`;

export const Label = styled.div<{$own?: boolean; $tone: 'country' | 'entity'}>`
  align-items: center;
  background: ${({$tone}) => ($tone === 'country' ? 'rgba(251, 249, 243, 0.94)' : 'rgba(13, 31, 26, 0.82)')};
  border: 1px solid ${({$own}) => ($own ? palette.gold : 'rgba(13, 31, 26, 0.12)')};
  border-radius: 999px;
  box-shadow: 0 4px 14px -6px rgba(13, 31, 26, 0.6);
  color: ${({$tone}) => ($tone === 'country' ? palette.text : palette.sand)};
  display: flex;
  font: 600 ${({$tone}) => ($tone === 'country' ? 12 : 11)}px / 1.2 ${fonts.ui};
  gap: 6px;
  left: 0;
  padding: ${({$tone}) => ($tone === 'country' ? '3px 9px 3px 4px' : '2px 7px')};
  pointer-events: none;
  position: absolute;
  top: 0;
  white-space: nowrap;
  will-change: transform;
`;

// A label that asks for something, as over a building that is full and has stopped
export const LabelAlert = styled.span`
  align-items: center;
  color: ${palette.goldBright};
  display: flex;
  gap: 4px;
`;

export const Labels = styled.div`
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  position: absolute;
`;

export const Legend = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  margin-top: 12px;
`;

export const Live = styled.div`
  clip: rect(0 0 0 0);
  height: 1px;
  margin: -1px;
  overflow: hidden;
  position: absolute;
  white-space: nowrap;
  width: 1px;
`;

const overlay = css`
  align-items: center;
  color: ${palette.sand};
  display: flex;
  font: 500 14px/1.45 ${fonts.ui};
  inset: 0;
  justify-content: center;
  padding: 24px;
  position: absolute;
  text-align: center;
`;

export const Loading = styled.div`
  ${overlay};
  animation: ${shimmer} 2.4s linear infinite;
  background: linear-gradient(100deg, transparent 30%, rgba(255, 255, 255, 0.05) 50%, transparent 70%);
  background-size: 200% 100%;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Notice = styled.div`
  ${overlay};
  flex-direction: column;
  gap: 12px;
  pointer-events: none;

  p {
    margin: 0;
    max-width: 420px;
  }

  button {
    pointer-events: auto;
  }
`;

// A control button wide enough for a word, for the notices over the map
export const NoticeButton = styled(ControlButton)`
  padding: 0 12px;
  width: auto;
`;

// The buttons beside something pinned on the map, such as a building a finger is placing. The viewport moves it with
// the pin and keeps it inside the frame.
export const Pin = styled.div`
  align-items: center;
  animation: ${fadeIn} 0.16s ${easing.out} both;
  background: rgba(13, 31, 26, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 14px;
  box-shadow: 0 12px 28px -12px rgba(0, 0, 0, 0.75);
  cursor: default;
  display: flex;
  gap: 6px;
  left: 0;
  padding: 5px;
  position: absolute;
  top: 0;
  white-space: nowrap;
  will-change: transform;
  z-index: 2;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const PinButton = styled.button<{$tone: 'go' | 'quiet'}>`
  align-items: center;
  background: ${({$tone}) =>
    $tone === 'go' ? `linear-gradient(180deg, #6fcf82 0%, ${palette.leaf} 100%)` : 'rgba(255, 255, 255, 0.1)'};
  border: 1px solid ${({$tone}) => ($tone === 'go' ? '#3f8a5a' : 'rgba(255, 255, 255, 0.14)')};
  border-radius: 10px;
  color: ${({$tone}) => ($tone === 'go' ? '#06230f' : palette.sand)};
  cursor: pointer;
  display: flex;
  font: 700 14px/1 ${fonts.ui};
  gap: 6px;
  justify-content: center;
  min-height: 40px;
  min-width: 40px;
  padding: 0 ${({$tone}) => ($tone === 'go' ? 14 : 0)}px;
  touch-action: manipulation;
  transition: filter 0.15s ${easing.out};

  &:hover:not(:disabled) {
    filter: brightness(1.08);
  }

  &:focus-visible {
    box-shadow: 0 0 0 3px rgba(246, 200, 101, 0.7);
    outline: none;
  }

  &:disabled {
    cursor: default;
    opacity: 0.5;
  }
`;

// Lies over a pinned footprint, where a finger can take hold of it and drag it across the map. It draws nothing.
export const PinHandle = styled.div`
  position: absolute;
  touch-action: none;
`;

// Why the pinned footprint cannot stand where it is, in place of the button that would build it
export const PinNote = styled.span`
  color: #ffb9a9;
  font: 600 12.5px/1.2 ${fonts.ui};
  padding: 0 4px 0 9px;
`;

// What is being placed and how, over the top left of the plot map, under its compass. Phones keep only its name and
// the button that stops placing, beside the compass, so little of the plot is covered. With the switch for placing
// several, the bar is `$wide` and lies over the compass there.
export const Placing = styled.div<{$wide?: boolean}>`
  align-items: center;
  animation: ${fadeIn} 0.18s ${easing.out} both;
  background: rgba(13, 31, 26, 0.92);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 14px;
  box-shadow: 0 12px 28px -14px rgba(0, 0, 0, 0.7);
  color: ${palette.sand};
  display: flex;
  gap: 10px;
  left: ${COMPASS_PLATE.left}px;
  max-width: min(360px, calc(100% - 72px));
  padding: 7px 7px 7px 10px;
  position: absolute;
  top: ${COMPASS_PLATE.top + COMPASS_PLATE.height + 8}px;
  z-index: 1;

  @media (max-width: ${breakpoints.mini}) {
    left: ${({$wide}) => COMPASS_PLATE.left + ($wide ? 0 : COMPASS_PLATE.width + 8)}px;
    max-width: calc(100% - ${({$wide}) => COMPASS_PLATE.left + ($wide ? 12 : COMPASS_PLATE.width + 20)}px);
    top: ${COMPASS_PLATE.top}px;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// Switches between placing one and placing several, inside the bar that says what is being placed
export const PlacingSwitch = styled(ControlButton)`
  flex: none;
  font: 650 12.5px/1 ${fonts.ui};
  gap: 6px;
  padding: 0 10px;
  width: auto;
`;

export const PlacingText = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  min-width: 0;

  strong {
    color: ${palette.white};
    font: 650 13.5px/1.25 ${fonts.ui};
  }

  em {
    color: ${palette.goldBright};
    font: 600 12px/1.35 ${fonts.ui};
    margin-top: 2px;
  }

  small {
    color: ${palette.mint};
    font: 600 12px/1.35 ${fonts.ui};
    margin-top: 2px;
  }

  span {
    color: #c9dccf;
    font: 500 12px/1.35 ${fonts.ui};
  }

  @media (max-width: ${breakpoints.mini}) {
    span {
      display: none;
    }
  }
`;

// The compass's letter for one side of the map, faint beside that side: there for a player who looks for it, and out
// of the way of one who does not. North has the gold of the compass's needle.
export const SideLetter = styled.div<{$north: boolean}>`
  color: ${({$north}) => ($north ? 'rgba(246, 200, 101, 0.82)' : 'rgba(244, 239, 226, 0.5)')};
  font: 600 11px/1 ${fonts.ui};
  left: 0;
  pointer-events: none;
  position: absolute;
  top: 0;
  will-change: transform;
`;

// Holds a map and whatever floats over it
export const Stage = styled.div`
  position: relative;
`;

// A legend sample of what the map draws: a fill, an outline, or the stripes of reserved, blocked or targeted ground
export const Swatch = styled.span<{
  $border?: string;
  $dashed?: boolean;
  $fill?: string;
  $pattern?: 'blocked' | 'reserved' | 'target';
}>`
  background: ${({$fill}) => $fill ?? 'rgba(163, 201, 128, 0.9)'};
  border: 2px ${({$dashed}) => ($dashed ? 'dashed' : 'solid')} ${({$border}) => $border ?? 'transparent'};
  border-radius: 4px;
  display: inline-block;
  flex: none;
  height: 16px;
  width: 22px;

  ${({$pattern}) =>
    $pattern === 'reserved' &&
    css`
      background: repeating-linear-gradient(45deg, ${palette.gold} 0 4px, rgba(230, 170, 60, 0.25) 4px 8px);
    `}

  ${({$pattern}) =>
    $pattern === 'blocked' &&
    css`
      background:
        repeating-linear-gradient(45deg, rgba(224, 86, 63, 0.9) 0 2px, transparent 2px 6px),
        repeating-linear-gradient(-45deg, rgba(224, 86, 63, 0.9) 0 2px, transparent 2px 6px), rgba(224, 86, 63, 0.22);
    `}

  ${({$pattern}) =>
    $pattern === 'target' &&
    css`
      background: repeating-linear-gradient(-45deg, rgba(226, 85, 63, 0.9) 0 2px, rgba(226, 85, 63, 0.14) 2px 6px);
      border-color: #e2553f;
    `}
`;

export const Tooltip = styled.div`
  background: rgba(13, 31, 26, 0.92);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  box-shadow: 0 10px 24px -12px rgba(0, 0, 0, 0.6);
  color: ${palette.sand};
  font: 500 12px/1.4 ${fonts.ui};
  left: 0;
  max-width: 260px;
  padding: 7px 10px;
  pointer-events: none;
  position: absolute;
  top: 0;
  z-index: 2;

  strong {
    color: ${palette.white};
    display: block;
    font-weight: 600;
  }
`;
