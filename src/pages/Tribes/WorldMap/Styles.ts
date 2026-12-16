import styled from 'styled-components';

import {breakpoints} from 'styles';

import {Frame as UFrame} from '../IsoMap/Styles';
import {easing, fonts, palette, shadows} from '../theme';

import {SEA} from './terrain';

export const Board = styled.svg`
  display: block;
  height: 100%;
  inset: 0;
  position: absolute;
  width: 100%;
`;

// A resource or a kind of building to light up. The one that is lit is filled, as the map's other choices are.
export const FilterChip = styled.button`
  align-items: center;
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 999px;
  color: ${palette.text};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  font: 600 12.5px/1 ${fonts.ui};
  gap: 6px;
  height: 32px;
  padding: 0 11px 0 7px;
  touch-action: manipulation;
  transition:
    background 0.15s ${easing.out},
    border-color 0.15s ${easing.out};
  white-space: nowrap;

  &:hover {
    border-color: #cfc6ae;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  &[aria-pressed='true'] {
    background: ${palette.forest};
    border-color: ${palette.forest};
    color: ${palette.white};
  }

  @media (pointer: coarse) {
    height: 40px;
    padding: 0 14px 0 10px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// One line that scrolls sideways under a finger, where wrapping would push the map off the screen
export const FilterChips = styled.div`
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;

  @media (max-width: ${breakpoints.mobile}) {
    flex-wrap: nowrap;
    margin: 0 -16px;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    padding: 3px 16px;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }
  }
`;

export const FilterClear = styled.button`
  align-items: center;
  background: none;
  border: 0;
  border-radius: 6px;
  color: ${palette.moss};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  font: 650 12.5px/1 ${fonts.ui};
  gap: 4px;
  min-height: 24px;
  padding: 0 4px;

  &:hover {
    text-decoration: underline;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  @media (pointer: coarse) {
    margin: -8px 0;
    min-height: 40px;
  }
`;

// What was found. It is as tall with nothing to say as with something, so the map under it stays where it is.
export const FilterFound = styled.div`
  align-items: center;
  color: ${palette.muted};
  display: flex;
  flex-wrap: wrap;
  font: 500 13px/1.45 ${fonts.ui};
  gap: 4px 14px;
  min-height: 26px;

  strong {
    color: ${palette.text};
    font-weight: 650;
  }

  @media (max-width: 1240px) {
    align-content: flex-start;
    min-height: 48px;
  }

  @media (max-width: ${breakpoints.mini}) {
    min-height: 72px;
  }
`;

export const FilterRow = styled.div`
  align-items: baseline;
  display: flex;
  gap: 6px 12px;

  @media (max-width: ${breakpoints.mobile}) {
    align-items: stretch;
    flex-direction: column;
  }
`;

export const Filters = styled.div`
  display: grid;
  gap: 8px;
  grid-template-columns: minmax(0, 1fr);
  margin: 14px 0 10px;
`;

export const FilterShades = styled.span`
  align-items: center;
  display: inline-flex;
  font-size: 12px;
  gap: 6px;

  > span {
    border-radius: 4px;
    display: inline-flex;
    overflow: hidden;
  }

  i {
    height: 12px;
    width: 15px;
  }
`;

export const FilterTitle = styled.span`
  color: ${palette.muted};
  flex: 0 0 74px;
  font: 700 11px/1.2 ${fonts.ui};
  letter-spacing: 0.08em;
  text-transform: uppercase;

  @media (max-width: ${breakpoints.mobile}) {
    flex-basis: auto;
  }
`;

// As wide as its column and shaped like the world, within limits that keep it usable on phones and tall screens. The
// zero minimum width stops the minimum height from widening a narrow frame through the aspect ratio. The frame is open
// sea itself, so the world reaches its edges with no border around it.
export const Frame = styled(UFrame)<{$compact: boolean; $ratio: number}>`
  aspect-ratio: ${({$ratio}) => $ratio};
  background: ${SEA[0]};
  max-height: ${({$compact}) => ($compact ? '320px' : 'min(640px, 74vh)')};
  min-height: ${({$compact}) => ($compact ? '170px' : '300px')};
  min-width: 0;
  width: 100%;
`;

// A piece of work under way on the plot the tooltip is about
export const TipWork = styled.div`
  margin-top: 4px;
  padding-left: 18px;
  position: relative;

  svg {
    left: 0;
    position: absolute;
    top: 1px;
  }
`;
