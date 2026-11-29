import styled, {css} from 'styled-components';

import {easing, palette, shadows} from '../../theme';

export * from '../Styles';

// Read by screen readers only: says where a job landed after it was moved
export const Announcement = styled.span`
  clip-path: inset(50%);
  height: 1px;
  overflow: hidden;
  position: absolute;
  white-space: nowrap;
  width: 1px;
`;

export const Entry = styled.li<{$lifted: boolean; $sliding: boolean}>`
  align-items: center;
  background: ${palette.white};
  border-bottom: 1px solid ${palette.lineSoft};
  display: flex;
  flex-wrap: wrap;
  gap: 8px 10px;
  padding: 10px 0;
  position: relative;
  transition: ${({$sliding}) => ($sliding ? `transform 0.18s ${easing.out}` : 'none')};

  &:last-child {
    border-bottom: 0;
  }

  ${({$lifted}) =>
    $lifted &&
    css`
      border-bottom-color: transparent;
      border-radius: 12px;
      box-shadow: ${shadows.lifted};
      margin: 0 -8px;
      padding-left: 8px;
      padding-right: 8px;
      transition: none;
      z-index: 2;
    `}

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const EntryActions = styled.span`
  align-items: center;
  display: inline-flex;
  flex-shrink: 0;
  gap: 6px;
  margin-left: auto;
`;

export const EntryMain = styled.div`
  align-items: center;
  display: flex;
  flex: 1 1 190px;
  gap: 10px;
  min-width: 0;

  > div {
    min-width: 0;
  }

  strong {
    display: block;
    font-size: 14px;
    overflow-wrap: anywhere;
  }

  small {
    color: ${palette.faint};
    display: block;
    font-size: 12px;
    line-height: 1.45;
    margin-top: 2px;
  }

  small:first-of-type {
    color: ${palette.muted};
    font-weight: 600;
  }
`;

// The handle is the only part of a row that starts a drag, so the rest of the row still scrolls the page on touch
export const Grip = styled.button<{$held: boolean}>`
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  align-items: center;
  background: transparent;
  border: 0;
  border-radius: 8px;
  color: ${({$held}) => ($held ? palette.moss : palette.faint)};
  cursor: ${({$held}) => ($held ? 'grabbing' : 'grab')};
  display: inline-flex;
  flex-shrink: 0;
  height: 44px;
  justify-content: center;
  margin: 0 -4px 0 -6px;
  padding: 0;
  touch-action: none;
  user-select: none;
  width: 28px;

  &:hover:enabled {
    background: ${palette.sand};
    color: ${palette.moss};
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.45;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const Idle = styled.div`
  align-items: center;
  background: ${palette.goldWash};
  border: 1px solid #efdcae;
  border-radius: 12px;
  color: ${palette.goldDeep};
  display: flex;
  flex-wrap: wrap;
  font-size: 13px;
  font-weight: 600;
  gap: 8px 12px;
  justify-content: space-between;
  line-height: 1.45;
  margin-top: 10px;
  padding: 9px 12px;

  > span {
    flex: 1 1 180px;
  }
`;

// The player whose work this is: their picture beside the title
export const Me = styled.div`
  align-items: center;
  display: flex;
  gap: 12px;
  min-width: 0;

  > div {
    min-width: 0;
  }

  p {
    margin-bottom: 2px;
    overflow-wrap: anywhere;
  }
`;

export const Nudge = styled.button`
  align-items: center;
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 8px;
  color: ${palette.muted};
  cursor: pointer;
  display: inline-flex;
  height: 34px;
  justify-content: center;
  padding: 0;
  transition:
    border-color 0.15s ease,
    color 0.15s ease;
  width: 34px;

  &:hover:enabled {
    border-color: #cfc6ae;
    color: ${palette.moss};
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const QueueLabel = styled.p`
  align-items: baseline;
  color: ${palette.goldDeep};
  display: flex;
  flex-wrap: wrap;
  font-size: 11px;
  font-weight: 750;
  gap: 2px 10px;
  justify-content: space-between;
  letter-spacing: 0.12em;
  margin: 16px 0 2px;
  text-transform: uppercase;

  span {
    color: ${palette.faint};
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0;
    text-transform: none;
  }
`;

export const Waiting = styled.ol<{$dragging: boolean}>`
  -webkit-user-select: ${({$dragging}) => ($dragging ? 'none' : 'auto')};
  list-style: none;
  margin: 0;
  padding: 0;
  user-select: ${({$dragging}) => ($dragging ? 'none' : 'auto')};
`;
