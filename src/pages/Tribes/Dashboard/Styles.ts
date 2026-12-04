import styled, {css} from 'styled-components';

import {breakpoints} from 'styles';

import {Stack as UStack} from '../Styles';
import {easing, palette, shadows, stagger} from '../theme';

import {Signal} from './model';

export * from '../Inventory/Styles';

export type Hue = 'army' | 'houses' | 'land' | 'meals';

// Each of the four figures keeps one color for its picture and its meter
const HUES: Record<Hue, {fill: string; line: string; wash: string}> = {
  army: {fill: '#4f6b7a', line: '#d3e0e6', wash: '#edf3f6'},
  houses: {fill: '#a4673a', line: '#ecd6bf', wash: '#f8efe4'},
  land: {fill: palette.moss, line: '#d3e3cc', wash: '#e9f2e4'},
  meals: {fill: '#a8761c', line: '#efdcae', wash: '#fbf3df'},
};

// Text colors keep 4.5:1 on white
const SIGNALS: Record<Signal, {dot: string; fill: string; text: string}> = {
  alert: {dot: palette.ember, fill: palette.ember, text: palette.emberDeep},
  good: {dot: palette.leaf, fill: palette.leaf, text: palette.muted},
  plain: {dot: '#c9c0a8', fill: palette.leaf, text: palette.muted},
  warn: {dot: palette.gold, fill: palette.gold, text: palette.goldDeep},
};

const TRACK = '#ece6d6';

// What a mark says on the dark card: red for now, gold for soon, an outline for a next move, green for a step done
const MARKS: Record<Signal, {back: string; edge: string; ink: string}> = {
  alert: {back: palette.ember, edge: palette.ember, ink: palette.white},
  good: {back: palette.leaf, edge: palette.leaf, ink: palette.white},
  plain: {back: 'transparent', edge: 'rgba(255, 255, 255, 0.24)', ink: '#a9bfb1'},
  warn: {back: palette.gold, edge: palette.gold, ink: '#2b1e05'},
};

export const Brief = styled.ol`
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const BriefDone = styled.span`
  align-items: center;
  color: ${palette.mint};
  display: inline-flex;
  font-size: 12.5px;
  font-weight: 650;
  gap: 5px;
  min-height: 32px;
  padding: 0 4px;
`;

export const BriefHead = styled.div`
  align-items: center;
  display: flex;
  gap: 4px 14px;
  justify-content: space-between;
  margin-bottom: 2px;
  min-height: 26px;
`;

export const BriefIntro = styled.p`
  color: #a9bfb1;
  font-size: 13.5px;
  line-height: 1.5;
  margin: 0 0 6px;
  max-width: 760px;
`;

// One thing to do: its mark, what it is, and the button that leads to it. A line keeps its height whether its text
// takes one row or two, so the card does not change size as the lines change.
export const BriefLine = styled.li<{$done?: boolean}>`
  align-items: center;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  display: grid;
  gap: 6px 12px;
  grid-template-columns: auto minmax(0, 1fr) auto;
  min-height: 57px;
  padding: 8px 0;

  &:first-child {
    border-top: 0;
  }

  &:last-child {
    min-height: 49px;
    padding-bottom: 0;
  }

  ${({$done}) =>
    $done &&
    css`
      > p {
        opacity: 0.62;
      }
    `}

  @container (max-width: 560px) {
    grid-template-columns: auto minmax(0, 1fr);
    padding: 10px 0;

    > :last-child {
      grid-column: 2;
      justify-self: start;
    }
  }
`;

export const BriefMark = styled.span<{$signal: Signal}>`
  align-items: center;
  background: ${({$signal}) => MARKS[$signal].back};
  border: 1px solid ${({$signal}) => MARKS[$signal].edge};
  border-radius: 50%;
  color: ${({$signal}) => MARKS[$signal].ink};
  display: inline-flex;
  flex-shrink: 0;
  font-feature-settings: 'tnum';
  font-size: 12px;
  font-weight: 750;
  height: 26px;
  justify-content: center;
  width: 26px;
`;

export const BriefNote = styled.span`
  color: #a9bfb1;
  font-size: 11px;
  font-weight: 650;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
`;

export const BriefSkip = styled.button`
  background: none;
  border: 0;
  border-radius: 6px;
  color: #a9bfb1;
  cursor: pointer;
  font: inherit;
  font-size: 12.5px;
  font-weight: 650;
  padding: 4px 6px;

  &:hover {
    color: ${palette.white};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const BriefText = styled.p`
  color: #a9bfb1;
  font-size: 13.5px;
  line-height: 1.45;
  margin: 0;
  min-width: 0;

  strong {
    color: ${palette.white};
    font-weight: 650;
  }
`;

// The card's heading, set as small as the label of any other card. The doubled selector outranks the card's own
// heading style.
export const BriefTitle = styled.h2`
  && {
    align-items: center;
    color: ${palette.goldBright};
    display: flex;
    flex-wrap: wrap;
    font-size: 11px;
    font-weight: 750;
    gap: 6px;
    letter-spacing: 0.12em;
    line-height: 1.5;
    margin: 0;
    text-transform: uppercase;
  }
`;

// One block for each house: filled while a citizen lives in it
export const House = styled.span<{$taken: boolean}>`
  background: ${({$taken}) => ($taken ? HUES.houses.fill : TRACK)};
  border-radius: 3px;
  flex: 1;
  height: 10px;
  min-width: 0;
`;

export const Houses = styled.div`
  display: flex;
  gap: 3px;
  width: 100%;
`;

export const Lineup = styled.ul`
  display: flex;
  gap: 6px;
  list-style: none;
  margin: 0;
  min-width: 0;
  padding: 0;
`;

export const LineupCount = styled.i`
  background: ${palette.text};
  border-radius: 999px;
  bottom: -4px;
  box-shadow: 0 0 0 1.5px ${palette.white};
  color: ${palette.white};
  font-size: 9px;
  font-style: normal;
  font-weight: 750;
  height: 14px;
  line-height: 14px;
  min-width: 14px;
  padding: 0 3px;
  position: absolute;
  right: -4px;
  text-align: center;
`;

export const LineupItem = styled.li<{$empty?: boolean}>`
  align-items: center;
  background: ${({$empty}) => ($empty ? 'transparent' : palette.paper)};
  border: 1px ${({$empty}) => ($empty ? 'dashed' : 'solid')} ${({$empty}) => ($empty ? '#d9d0b9' : palette.lineSoft)};
  border-radius: 8px;
  color: ${palette.muted};
  display: inline-flex;
  flex-shrink: 0;
  font-feature-settings: 'tnum';
  font-size: 11px;
  font-weight: 700;
  height: 28px;
  justify-content: center;
  position: relative;
  width: 28px;
`;

// The rows of the overview size themselves by the room the page has, not by the window, which also holds the site menu
export const Overview = styled(UStack)`
  container-type: inline-size;
`;

export const Runway = styled.div`
  height: 26px;
  position: relative;
  width: 100%;
`;

export const RunwayFill = styled.span<{$signal: Signal}>`
  background: ${({$signal}) => SIGNALS[$signal].fill};
  border-radius: inherit;
  display: block;
  height: 100%;
  transition: width 0.8s ${easing.out};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// Where the final battle falls on the meals bar
export const RunwayMark = styled.span`
  bottom: 0;
  color: ${palette.text};
  display: grid;
  justify-items: center;
  position: absolute;
  top: 0;
  transform: translateX(-50%);
  width: 12px;

  &::after {
    background: ${palette.text};
    border-radius: 1px;
    content: '';
    height: 14px;
    width: 2px;
  }
`;

export const RunwayTrack = styled.div`
  background: ${TRACK};
  border-radius: 999px;
  bottom: 2px;
  height: 10px;
  left: 0;
  overflow: hidden;
  position: absolute;
  right: 0;
`;

export const StorageHead = styled.div`
  align-items: flex-start;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  justify-content: space-between;

  > div {
    flex: 1 1 320px;
    min-width: 0;
  }

  p {
    margin-bottom: 0;
  }
`;

// The place's name, with its "Full" or "Nearly full" mark beside it while there is room and under it when there is not
export const StoreName = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 2px 8px;
  margin-bottom: 2px;

  h3 {
    margin: 0;
  }
`;

export const StoreStrip = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr));
  margin-top: 16px;
`;

export const Vital = styled.article`
  ${stagger};
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 16px;
  box-shadow: ${shadows.card};
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  padding: 16px;
  position: relative;
  transition:
    border-color 0.18s ease,
    box-shadow 0.18s ease;

  &:hover {
    border-color: #d3c9ae;
    box-shadow: ${shadows.lifted};
  }

  &:focus-within {
    border-color: ${palette.gold};
    box-shadow: ${shadows.focus};
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const VitalFoot = styled.div`
  align-items: flex-end;
  display: flex;
  gap: 10px;
  justify-content: space-between;
  margin-top: auto;
`;

// The arrow is the card's one control. Its hit area is stretched over the whole card.
export const VitalGo = styled.button`
  align-items: center;
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 50%;
  color: ${palette.muted};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  height: 26px;
  justify-content: center;
  outline: none;
  padding: 0;
  transition:
    background 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease;
  width: 26px;

  &::after {
    border-radius: 16px;
    content: '';
    inset: 0;
    position: absolute;
  }

  svg {
    transition: transform 0.18s ${easing.out};
  }

  ${Vital}:hover &,
  &:focus-visible {
    background: ${palette.forest};
    border-color: ${palette.forest};
    color: ${palette.white};

    svg {
      transform: translateX(1px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;

    svg {
      transition: none;
    }
  }
`;

export const VitalHead = styled.div`
  align-items: center;
  display: grid;
  gap: 12px;
  grid-template-columns: auto minmax(0, 1fr);
`;

export const VitalIcon = styled.span<{$hue: Hue}>`
  align-items: center;
  background: ${({$hue}) => HUES[$hue].wash};
  border: 1px solid ${({$hue}) => HUES[$hue].line};
  border-radius: 12px;
  display: inline-flex;
  flex-shrink: 0;
  height: 46px;
  justify-content: center;
  width: 46px;
`;

export const VitalLabel = styled.h3`
  color: ${palette.muted};
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  line-height: 1.3;
  margin: 0 0 2px;
  text-transform: uppercase;
`;

export const VitalNote = styled.p<{$signal: Signal}>`
  color: ${({$signal}) => SIGNALS[$signal].text};
  font-size: 12.5px;
  font-weight: ${({$signal}) => ($signal === 'alert' || $signal === 'warn' ? 650 : 500)};
  line-height: 1.45;
  margin: 0;
  min-width: 0;

  &::before {
    background: ${({$signal}) => SIGNALS[$signal].dot};
    border-radius: 50%;
    content: '';
    display: inline-block;
    height: 7px;
    margin-right: 7px;
    vertical-align: 1px;
    width: 7px;
  }
`;

export const VitalValue = styled.p`
  align-items: baseline;
  color: ${palette.text};
  display: flex;
  flex-wrap: wrap;
  font-feature-settings: 'tnum';
  font-size: 24px;
  font-weight: 750;
  gap: 0 6px;
  letter-spacing: -0.03em;
  line-height: 1.15;
  margin: 0;

  small {
    color: ${palette.muted};
    font-size: 12.5px;
    font-weight: 600;
    letter-spacing: 0;
  }
`;

export const VitalVisual = styled.div`
  align-items: center;
  display: flex;
  min-height: 30px;
`;

export const Vitals = styled.div`
  display: grid;
  gap: 14px;
  grid-template-columns: repeat(4, minmax(0, 1fr));

  @container (max-width: 900px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @container (max-width: 460px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;
