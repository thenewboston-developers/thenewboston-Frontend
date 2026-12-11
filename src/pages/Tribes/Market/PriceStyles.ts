import styled, {css, keyframes} from 'styled-components';

import {palette, pulse, shadows} from '../theme';

import {Trend} from './pricing';
import {Segmented} from './Styles';

export {Busy, Button, Empty, List, LogWait, Rows, Segment} from './Styles';

// A price that rose is green and one that fell is red. An arrow and the words say the same, so the color is never
// the only sign.
const TONES: Record<Trend, string> = {down: palette.emberDeep, flat: palette.muted, up: palette.moss};

// The same on the dark tape
const TAPE_TONES: Record<Trend, string> = {down: '#ffa48f', flat: 'rgba(231, 239, 233, 0.62)', up: palette.mint};

// A row of the price list and the row of column titles share one grid, so every number sits under its title. Below
// 560px of sheet width the trend line and the units traded are left to the good's chart.
const goods = css`
  column-gap: 10px;
  display: grid;
  grid-template-areas: 'icon name last change trend traded chevron' 'icon quote last change trend traded chevron';
  grid-template-columns: 40px minmax(0, 1fr) 72px 92px 96px 62px 18px;

  @container market (max-width: 560px) {
    column-gap: 9px;
    grid-template-areas: 'icon name last chevron' 'icon quote change chevron';
    grid-template-columns: 38px minmax(0, 1fr) auto 18px;
  }
`;

const numbers = css`
  font-feature-settings: 'tnum';
  font-variant-numeric: tabular-nums;
`;

const roll = keyframes`
  from {
    transform: translateX(0);
  }

  to {
    transform: translateX(-50%);
  }
`;

const smallTitle = css`
  color: ${palette.faint};
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
`;

// The tape's window. A tape that stands still can be scrolled sideways instead.
export const Band = styled.div<{$still: boolean}>`
  flex: 1;
  mask-image: linear-gradient(90deg, transparent, #000 14px, #000 calc(100% - 14px), transparent);
  min-width: 0;
  overflow-x: ${({$still}) => ($still ? 'auto' : 'hidden')};
  overflow-y: hidden;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  @media (prefers-reduced-motion: reduce) {
    overflow-x: auto;
  }
`;

export const Change = styled.span<{$trend: Trend}>`
  ${numbers};
  align-items: center;
  color: ${({$trend}) => TONES[$trend]};
  display: inline-flex;
  font-weight: 700;
  gap: 4px;
  white-space: nowrap;

  svg {
    flex-shrink: 0;
  }
`;

export const Chart = styled.div`
  cursor: crosshair;
  min-width: 0;
  position: relative;
  touch-action: pan-y;
  width: 100%;

  svg {
    display: block;
    max-width: 100%;
  }

  text {
    ${numbers};
  }
`;

// A good's chart and what it is offered and asked for, under its row
export const Detail = styled.div`
  background: #fdfbf5;
  border-top: 1px solid ${palette.lineSoft};
  display: grid;
  gap: 14px;
  padding: 16px 22px 18px;

  @container market (max-width: 560px) {
    padding: 14px 16px 16px;
  }
`;

export const DetailHead = styled.div`
  align-items: flex-end;
  display: flex;
  flex-wrap: wrap;
  gap: 10px 16px;
  justify-content: space-between;
`;

export const Good = styled.li<{$open: boolean}>`
  background: ${({$open}) => ($open ? '#fdfbf5' : 'transparent')};
  border-bottom: 1px solid ${palette.lineSoft};

  &:last-child {
    border-bottom: 0;
  }
`;

export const GoodButton = styled.button`
  ${goods};
  align-content: center;
  background: none;
  border: 0;
  color: inherit;
  cursor: pointer;
  font: inherit;
  min-height: 63px;
  padding: 10px 22px;
  row-gap: 1px;
  text-align: left;
  transition: background 0.15s ease;
  width: 100%;

  &:focus-visible {
    box-shadow: inset ${shadows.focus};
    outline: none;
  }

  &:hover {
    background: #fdfbf5;
  }

  @container market (max-width: 560px) {
    min-height: 0;
    padding: 10px 16px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const GoodChange = styled.span`
  align-self: center;
  font-size: 13px;
  grid-area: change;
  justify-self: end;

  @container market (max-width: 560px) {
    align-self: baseline;
    font-size: 12.5px;
  }
`;

export const GoodChevron = styled.span<{$open: boolean}>`
  align-self: center;
  color: ${palette.faint};
  display: flex;
  grid-area: chevron;
  rotate: ${({$open}) => ($open ? '180deg' : '0deg')};
  transition: rotate 0.2s ease;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const GoodIcon = styled.span`
  align-self: center;
  display: block;
  grid-area: icon;
  height: 36px;
  width: 36px;

  svg {
    height: 100%;
    width: 100%;
  }

  @container market (max-width: 560px) {
    align-self: start;
    height: 34px;
    margin-top: 1px;
    width: 34px;
  }
`;

export const GoodLast = styled.span`
  ${numbers};
  align-self: center;
  font-size: 13.5px;
  font-weight: 700;
  grid-area: last;
  text-align: right;
  white-space: nowrap;

  @container market (max-width: 560px) {
    align-self: baseline;
  }
`;

export const GoodName = styled.span`
  align-self: end;
  font-size: 14px;
  font-weight: 650;
  grid-area: name;
  letter-spacing: -0.005em;
  line-height: 1.3;
  min-width: 0;
  overflow-wrap: break-word;

  @container market (max-width: 560px) {
    align-self: baseline;
  }
`;

// In place of the numbers of a good that has not been traded
export const GoodNone = styled.span`
  align-self: center;
  color: ${palette.faint};
  font-size: 12.5px;
  grid-column: last-start / traded-end;
  grid-row: 1 / -1;
  text-align: right;

  @container market (max-width: 560px) {
    grid-column: last;
  }
`;

export const GoodQuote = styled.span`
  ${numbers};
  align-self: start;
  color: ${palette.muted};
  font-size: 12px;
  grid-area: quote;
  line-height: 1.4;
  min-width: 0;
`;

export const GoodTitles = styled.div`
  ${goods};
  ${smallTitle};
  border-bottom: 1px solid ${palette.line};
  padding: 10px 22px 8px;

  span {
    grid-row: 1;
    text-align: right;
    white-space: nowrap;
  }

  span:first-child {
    grid-column: icon-start / name-end;
    text-align: left;
  }

  span:nth-child(4) {
    text-align: center;
  }

  @container market (max-width: 560px) {
    display: none;
  }
`;

export const GoodTraded = styled.span`
  ${numbers};
  align-self: center;
  font-size: 13px;
  font-weight: 650;
  grid-area: traded;
  text-align: right;
  white-space: nowrap;

  em {
    display: none;
  }

  @container market (max-width: 560px) {
    display: none;
  }
`;

export const GoodTrend = styled.span`
  align-self: center;
  display: flex;
  grid-area: trend;
  justify-content: center;

  @container market (max-width: 560px) {
    display: none;
  }
`;

// Read out, not shown: what an arrow and a color say to the eye
export const Hidden = styled.span`
  clip-path: inset(50%);
  height: 1px;
  overflow: hidden;
  position: absolute;
  white-space: nowrap;
  width: 1px;
`;

export const Last = styled.p`
  ${numbers};
  font-size: 28px;
  font-weight: 750;
  letter-spacing: -0.02em;
  line-height: 1;
  margin: 0;

  small {
    color: ${palette.muted};
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0;
  }
`;

export const Moved = styled.p`
  align-items: center;
  color: ${palette.muted};
  display: flex;
  flex-wrap: wrap;
  font-size: 13px;
  gap: 2px 8px;
  margin: 7px 0 0;
`;

// The market's last day in four numbers, over the price list
export const Pulse = styled.dl`
  border-bottom: 1px solid ${palette.line};
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: 0;

  > div {
    min-width: 0;
    padding: 12px 14px 12px 22px;
  }

  > div + div {
    border-left: 1px solid ${palette.lineSoft};
    padding-left: 14px;
  }

  dt {
    ${smallTitle};
  }

  dd {
    ${numbers};
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    font-size: 15px;
    font-weight: 750;
    gap: 2px 6px;
    margin: 4px 0 0;
    min-height: 22px;
  }

  dd > span:first-of-type {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  dd svg {
    flex-shrink: 0;
  }

  @container market (max-width: 560px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));

    > div {
      padding: 10px 12px 10px 16px;
    }

    > div:nth-child(odd) {
      border-left: 0;
      padding-left: 16px;
    }

    > div:nth-child(n + 3) {
      border-top: 1px solid ${palette.lineSoft};
    }
  }
`;

export const Quiet = styled.span`
  color: ${palette.muted};
  font-size: 13px;
  font-weight: 500;
`;

// What a good is offered for and asked for right now, with the way to those listings
export const QuoteLine = styled.div`
  align-items: center;
  background: ${palette.white};
  border: 1px solid ${palette.lineSoft};
  border-radius: 12px;
  display: flex;
  gap: 10px;
  justify-content: space-between;
  min-height: 52px;
  padding: 8px 12px;

  > span {
    color: ${palette.muted};
    display: grid;
    font-size: 11.5px;
    gap: 1px;
    min-width: 0;
  }

  strong {
    ${numbers};
    color: ${palette.text};
    font-size: 13.5px;
    font-weight: 700;
  }

  button {
    flex-shrink: 0;
  }
`;

export const Quotes = styled.div`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(2, minmax(0, 1fr));

  @container market (max-width: 560px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

// Over the list: what it counts, and the stretch its changes are told over
export const RangeBar = styled.div`
  align-items: center;
  border-bottom: 1px solid ${palette.line};
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  justify-content: space-between;
  padding: 10px 22px;

  p {
    color: ${palette.muted};
    font-size: 13px;
    margin: 0;
  }

  strong {
    ${numbers};
    color: ${palette.text};
    font-weight: 750;
  }

  @container market (max-width: 560px) {
    padding: 10px 16px;
  }
`;

export const Ranges = styled(Segmented)`
  flex-shrink: 0;

  label > span {
    min-height: 28px;
    min-width: 44px;
    padding: 4px 10px;
  }
`;

// What the span under the pointer traded at, over the chart
export const Readout = styled.div`
  background: ${palette.ink};
  border-radius: 9px;
  box-shadow: ${shadows.lifted};
  color: ${palette.white};
  display: grid;
  font-size: 11.5px;
  gap: 1px;
  line-height: 1.4;
  padding: 7px 10px;
  pointer-events: none;
  position: absolute;
  text-align: center;
  top: 0;
  transform: translateX(-50%);
  white-space: nowrap;
  z-index: 1;

  small {
    color: rgba(255, 255, 255, 0.7);
    font-size: 10.5px;
  }

  span {
    ${numbers};
    color: rgba(255, 255, 255, 0.82);
  }

  strong {
    ${numbers};
    font-size: 13.5px;
    font-weight: 750;
  }
`;

// One copy of the tape's goods. A rolling tape shows two, end to end, so it never runs out.
export const Run = styled.div`
  display: flex;
  flex-shrink: 0;

  @media (prefers-reduced-motion: reduce) {
    &:nth-child(2) {
      display: none;
    }
  }
`;

export const Stats = styled.dl`
  display: grid;
  gap: 10px 14px;
  grid-template-columns: repeat(auto-fit, minmax(92px, 1fr));
  margin: 0;

  dt {
    ${smallTitle};
  }

  dd {
    ${numbers};
    font-size: 13.5px;
    font-weight: 700;
    margin: 2px 0 0;
  }
`;

export const Tape = styled.div<{$moving: boolean}>`
  animation: ${({$moving}) =>
    $moving
      ? css`
          ${roll} linear infinite
        `
      : 'none'};
  display: flex;
  width: max-content;

  &:hover {
    animation-play-state: paused;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const TapeNote = styled.span`
  color: rgba(231, 239, 233, 0.78);
  font-size: 12.5px;
  min-width: 0;
  overflow: hidden;
  padding: 0 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

// One good on the tape: its name, its last price and how far that moved
export const Tick = styled.button<{$trend: Trend}>`
  align-items: center;
  background: none;
  border: 0;
  color: inherit;
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  font: inherit;
  font-size: 12.5px;
  gap: 6px;
  height: 38px;
  padding: 0 13px;
  white-space: nowrap;

  b {
    font-weight: 650;
  }

  i {
    ${numbers};
    align-items: center;
    color: ${({$trend}) => TAPE_TONES[$trend]};
    display: inline-flex;
    font-style: normal;
    font-weight: 700;
    gap: 3px;
  }

  > span {
    ${numbers};
    font-weight: 700;
  }

  > svg {
    flex-shrink: 0;
  }

  &:focus-visible {
    box-shadow: inset 0 0 0 2px ${palette.goldBright};
    outline: none;
  }

  &:hover {
    background: rgba(255, 255, 255, 0.08);
  }
`;

// The tape across the top of the Marketplace. It keeps its height whatever it holds, so nothing under it moves.
export const Ticker = styled.div`
  align-items: center;
  background: linear-gradient(90deg, ${palette.ink} 0%, ${palette.pine} 100%);
  border-radius: 12px;
  color: #e7efe9;
  display: flex;
  height: 38px;
  min-width: 0;
  overflow: hidden;
`;

export const TickerLabel = styled.span<{$live: boolean}>`
  align-items: center;
  align-self: stretch;
  border-right: 1px solid rgba(255, 255, 255, 0.14);
  display: flex;
  flex-shrink: 0;
  font-size: 10.5px;
  font-weight: 750;
  gap: 6px;
  letter-spacing: 0.1em;
  padding: 0 12px;
  text-transform: uppercase;

  i {
    animation: ${({$live}) =>
      $live
        ? css`
            ${pulse} 1.8s ease-in-out infinite
          `
        : 'none'};
    background: ${({$live}) => ($live ? palette.mint : 'rgba(231, 239, 233, 0.45)')};
    border-radius: 50%;
    height: 7px;
    width: 7px;
  }

  small {
    color: rgba(231, 239, 233, 0.6);
    font-size: 10.5px;
    font-weight: 700;
  }

  @media (prefers-reduced-motion: reduce) {
    i {
      animation: none;
    }
  }
`;
