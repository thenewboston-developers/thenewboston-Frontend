import styled, {css, keyframes} from 'styled-components';

import {breakpoints, colors, shadows} from 'styles';

const WIDTH = 360;

const arrive = keyframes`
  from {
    opacity: 0;
    transform: translateY(16px) scale(0.96);
  }

  to {
    opacity: 1;
    transform: none;
  }
`;

// On a phone the bubbles hang from the top of the screen, so they come down from it
const arriveFromTop = keyframes`
  from {
    opacity: 0;
    transform: translateY(-16px) scale(0.96);
  }

  to {
    opacity: 1;
    transform: none;
  }
`;

const leave = keyframes`
  to {
    opacity: 0;
    transform: translateX(32px) scale(0.98);
  }
`;

const pop = keyframes`
  40% {
    transform: scale(1.14);
  }
`;

const shrink = keyframes`
  from {
    transform: scaleX(1);
  }

  to {
    transform: scaleX(0);
  }
`;

export const Stack = styled.section`
  bottom: 24px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  pointer-events: none;
  position: fixed;
  right: 24px;
  width: ${WIDTH}px;
  /* Over the page and its floating buttons, under dialogs and their menus */
  z-index: 990;

  > * {
    pointer-events: auto;
  }

  @media (max-width: ${breakpoints.mobile}) {
    bottom: auto;
    flex-direction: column-reverse;
    left: 8px;
    right: 8px;
    top: calc(8px + env(safe-area-inset-top, 0px));
    width: auto;
  }
`;

export const More = styled.button`
  align-self: flex-end;
  background: ${colors.primary};
  border: none;
  border-radius: 999px;
  box-shadow: ${shadows.popover};
  color: ${colors.white};
  cursor: pointer;
  font-size: 12px;
  font-weight: 600;
  padding: 6px 12px;

  &:hover {
    background: ${colors.buttonDarkHover};
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }

  @media (max-width: ${breakpoints.mobile}) {
    align-self: center;
  }
`;

export const Bubble = styled.article<{$isLeaving: boolean}>`
  animation: ${arrive} 340ms cubic-bezier(0.2, 1.1, 0.4, 1) both;
  background: ${colors.white};
  border: 1px solid ${colors.borderSubtle};
  border-radius: 18px;
  box-shadow:
    0 1px 2px rgb(15 20 25 / 6%),
    0 18px 40px -12px rgb(15 20 25 / 28%);
  overflow: hidden;
  padding: 12px 12px 14px;
  position: relative;
  transition: box-shadow 0.2s ease;

  &:hover {
    box-shadow:
      0 1px 2px rgb(15 20 25 / 6%),
      0 22px 48px -12px rgb(15 20 25 / 34%);
  }

  &:focus-within {
    box-shadow:
      ${shadows.focusRing},
      0 18px 40px -12px rgb(15 20 25 / 28%);
  }

  @media (max-width: ${breakpoints.mobile}) {
    animation-name: ${arriveFromTop};
  }

  ${({$isLeaving}) =>
    $isLeaving &&
    css`
      && {
        animation: ${leave} 200ms ease-in forwards;
      }
    `}

  @media (prefers-reduced-motion: reduce) {
    animation-duration: 1ms;
  }
`;

// Covers the bubble, so a click or tap anywhere on it opens the conversation. The buttons on it sit above it.
export const Open = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  inset: 0;
  padding: 0;
  position: absolute;

  &:focus-visible {
    outline: none;
  }
`;

export const Header = styled.div`
  align-items: flex-start;
  display: flex;
  gap: 10px;
  padding-right: 28px;
`;

export const Portrait = styled.div`
  flex-shrink: 0;
  position: relative;
`;

export const PortraitFlag = styled.span`
  border-radius: 3px;
  bottom: -2px;
  box-shadow: 0 0 0 2px ${colors.white};
  display: flex;
  overflow: hidden;
  position: absolute;
  right: -4px;
`;

export const Mark = styled.span`
  align-items: center;
  background: ${colors.accent};
  border-radius: 999px;
  bottom: -3px;
  box-shadow: 0 0 0 2px ${colors.white};
  color: ${colors.white};
  display: flex;
  height: 18px;
  justify-content: center;
  position: absolute;
  right: -4px;
  width: 18px;
`;

export const Heading = styled.div`
  flex: 1;
  min-width: 0;
`;

export const Eyebrow = styled.div`
  color: ${colors.secondary};
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  overflow: hidden;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
`;

export const Title = styled.div`
  color: ${colors.primary};
  font-size: 14px;
  line-height: 1.3;
  margin-top: 1px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  strong {
    font-weight: 700;
  }
`;

export const Place = styled.div`
  align-items: center;
  color: ${colors.secondary};
  display: flex;
  font-size: 12.5px;
  gap: 5px;
  margin-top: 1px;
  min-width: 0;

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

export const Speech = styled.div`
  background: ${colors.background};
  border-radius: 4px 16px 16px 16px;
  color: ${colors.primary};
  display: -webkit-box;
  font-size: 14px;
  line-height: 1.4;
  margin: 10px 0 0 50px;
  overflow: hidden;
  overflow-wrap: anywhere;
  padding: 8px 12px;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  white-space: pre-line;
`;

export const Pictures = styled.span`
  align-items: center;
  color: ${colors.secondary};
  display: inline-flex;
  gap: 6px;
`;

export const Mention = styled.span`
  color: ${colors.accent};
  font-weight: 600;
`;

export const Footer = styled.div`
  align-items: center;
  display: flex;
  gap: 8px;
  justify-content: space-between;
  margin: 10px 0 0 50px;
  min-height: 30px;
`;

export const Count = styled.span`
  animation: ${pop} 360ms ease-out;
  background: ${colors.accentSoft};
  border-radius: 999px;
  color: ${colors.accent};
  font-size: 12px;
  font-weight: 700;
  padding: 4px 10px;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Reply = styled.button`
  align-items: center;
  background: ${colors.primary};
  border: none;
  border-radius: 999px;
  color: ${colors.white};
  cursor: pointer;
  display: inline-flex;
  font-size: 13px;
  font-weight: 600;
  gap: 6px;
  height: 30px;
  margin-left: auto;
  padding: 0 14px;
  position: relative;
  transition: background 0.15s ease;

  &:hover {
    background: ${colors.buttonDarkHover};
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const Close = styled.button`
  align-items: center;
  background: none;
  border: none;
  border-radius: 999px;
  color: ${colors.secondary};
  cursor: pointer;
  display: flex;
  height: 28px;
  justify-content: center;
  position: absolute;
  right: 8px;
  top: 8px;
  transition:
    background 0.15s ease,
    color 0.15s ease;
  width: 28px;

  &:hover {
    background: ${colors.whiteHover};
    color: ${colors.primary};
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

// How long the bubble stays. It runs down while the player is elsewhere, and stops while they point at the bubbles
// or have the page hidden.
export const Timer = styled.span<{$duration: number; $isPaused: boolean}>`
  animation: ${shrink} ${({$duration}) => $duration}ms linear forwards;
  animation-play-state: ${({$isPaused}) => ($isPaused ? 'paused' : 'running')};
  background: ${colors.accent};
  bottom: 0;
  height: 3px;
  left: 0;
  opacity: 0.55;
  position: absolute;
  right: 0;
  transform-origin: left;
`;
