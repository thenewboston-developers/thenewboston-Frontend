import styled, {css} from 'styled-components';

import {breakpoints} from 'styles';
import {TribesJob} from 'types/tribes';

import {Hint as UHint} from '../Styles';
import {easing, fadeUp, palette, pulse, shadows} from '../theme';

export * from '../Styles';

type Kind = TribesJob['kind'];
export type NoteTone = 'alert' | 'good' | 'plain' | 'warn';

// Each kind of work keeps one color in the timeline, on its tag and around the job being worked on. Fills keep at
// least 3:1 against the timeline's track; text colors keep 4.5:1 against their wash.
export const KIND_COLORS: Record<Kind, {fill: string; line: string; text: string; wash: string}> = {
  build: {fill: '#4a86ad', line: '#c7e0ee', text: '#24678c', wash: palette.skyWash},
  craft: {fill: '#c98f25', line: '#efdcae', text: palette.goldDeep, wash: palette.goldWash},
  gather: {fill: palette.leaf, line: '#cfe2cb', text: '#2a6248', wash: '#e8f2e6'},
  rearm: {fill: '#9a653d', line: '#ecd6bf', text: '#7a4a26', wash: '#f8efe4'},
  repair: {fill: '#4a86ad', line: '#c7e0ee', text: '#24678c', wash: palette.skyWash},
  research: {fill: '#7b6fb5', line: '#dcd8ef', text: '#4d4387', wash: '#f1eff9'},
  settle: {fill: '#a4673a', line: '#ecd6bf', text: '#7a4a26', wash: '#f8efe4'},
  upgrade: {fill: '#7b6fb5', line: '#dcd8ef', text: '#4d4387', wash: '#f1eff9'},
};

const NOTE_COLORS: Record<NoteTone, string> = {
  alert: palette.emberDeep,
  good: '#2a6248',
  plain: palette.muted,
  warn: palette.goldDeep,
};

const SELECTED = {line: palette.moss, wash: '#eef6ee'};

const still = css`
  @media (prefers-reduced-motion: reduce) {
    animation: none;
    transition: none;
  }
`;

// A radio button that fills its tile, so the whole tile is the control
const tileInput = css`
  cursor: pointer;
  height: 100%;
  inset: 0;
  margin: 0;
  opacity: 0;
  position: absolute;
  width: 100%;
  z-index: 1;

  &:disabled {
    cursor: not-allowed;
  }
`;

export const Amount = styled.div<{$centered?: boolean}>`
  align-items: stretch;
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 12px;
  display: flex;
  min-height: 46px;
  overflow: hidden;
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease;

  &:focus-within {
    border-color: ${palette.gold};
    box-shadow: ${shadows.focus};
  }

  label {
    align-items: center;
    color: ${palette.faint};
    cursor: text;
    display: flex;
    flex: 1;
    font-size: 13px;
    font-weight: 600;
    gap: 6px;
    justify-content: center;
    min-width: 0;
  }

  input {
    appearance: textfield;
    background: none;
    border: 0;
    color: ${palette.text};
    font: inherit;
    font-feature-settings: 'tnum';
    font-size: 18px;
    font-weight: 750;
    letter-spacing: -0.02em;
    min-width: 0;
    outline: none;
    padding: 0;
    text-align: ${({$centered}) => ($centered ? 'center' : 'right')};
    width: ${({$centered}) => ($centered ? '100%' : '4.2ch')};

    &::placeholder {
      color: #c2c8c0;
    }

    &::-webkit-inner-spin-button,
    &::-webkit-outer-spin-button {
      appearance: none;
      margin: 0;
    }
  }

  ${still};
`;

export const AmountButton = styled.button`
  align-items: center;
  background: ${palette.paper};
  border: 0;
  color: ${palette.text};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  justify-content: center;
  transition: background 0.15s ease;
  width: 46px;

  &:first-child {
    border-right: 1px solid ${palette.lineSoft};
  }

  &:last-child {
    border-left: 1px solid ${palette.lineSoft};
  }

  &:hover:enabled {
    background: ${palette.sand};
  }

  &:focus-visible {
    background: ${palette.goldWash};
    outline: none;
  }

  &:disabled {
    color: #c2c8c0;
    cursor: not-allowed;
  }

  ${still};
`;

export const CancelFoot = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;

  @media (pointer: coarse) {
    button {
      flex: 1 1 130px;
      min-height: 44px;
    }
  }
`;

export const CancelGood = styled.b`
  align-items: center;
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 999px;
  color: ${palette.text};
  display: inline-flex;
  font-size: 12.5px;
  font-weight: 650;
  gap: 5px;
  padding: 3px 10px 3px 5px;
  white-space: nowrap;
`;

// What cancelling a job would do, opened under it. Like the price of finishing one early, it takes the whole width of
// the job's row, of the card of the job under way, and of a site's card beside the plot map. It scrolls clear of the
// bar that phones keep along the bottom of the page.
export const CancelWork = styled.div`
  animation: ${fadeUp} 0.25s ${easing.out} both;
  background: ${palette.paper};
  border: 1px solid ${palette.line};
  border-radius: 14px;
  color: ${palette.text};
  display: grid;
  flex: 1 1 100%;
  font-size: 13px;
  gap: 10px;
  grid-column: 1 / -1;
  grid-template-columns: minmax(0, 1fr);
  line-height: 1.45;
  min-width: 0;
  padding: 14px 16px;
  scroll-margin: 96px 0 16px;

  > strong {
    font-size: 14px;
    font-weight: 650;
  }

  > small {
    color: ${palette.muted};
    font-size: 12.5px;
  }

  dd {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 5px 6px;
    margin: 0;
    min-width: 0;
  }

  dl {
    display: grid;
    gap: 8px;
    margin: 0;
  }

  dl > div {
    align-items: baseline;
    display: grid;
    gap: 4px 12px;
    grid-template-columns: 88px minmax(0, 1fr);

    @media (max-width: ${breakpoints.mini}) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  dt {
    color: ${palette.muted};
    font-size: 12.5px;
    font-weight: 600;
  }

  @media (max-width: ${breakpoints.mobile}) {
    scroll-margin-bottom: 84px;
  }

  ${still};
`;

export const Composer = styled.div`
  align-items: start;
  display: grid;
  gap: 18px;
  grid-template-columns: repeat(auto-fit, minmax(min(400px, 100%), 1fr));
  min-width: 0;
`;

// The price of finishing construction at once, opened under the job it belongs to. It takes the whole width of the
// job's row in the list and of the card of the job under way, and on the plot map the width of the site's card, which
// is as narrow as a phone: its lines follow the room the panel has, not the window.
export const Finish = styled.section`
  animation: ${fadeUp} 0.25s ${easing.out} both;
  background: ${palette.paper};
  border: 1px solid ${palette.line};
  border-radius: 14px;
  container-type: inline-size;
  display: grid;
  flex: 1 1 100%;
  gap: 12px;
  grid-column: 1 / -1;
  min-width: 0;
  padding: 14px 16px;

  &:focus {
    outline: none;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
  }

  ${still};
`;

export const FinishFoot = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
  margin-left: auto;
`;

export const FinishHead = styled.header`
  align-items: flex-start;
  display: flex;
  gap: 12px;
  justify-content: space-between;

  h4 {
    color: ${palette.text};
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.3;
    margin: 0 0 3px;
  }

  p {
    color: ${palette.muted};
    font-size: 12.5px;
    line-height: 1.5;
    margin: 0;
    max-width: 68ch;
  }

  button {
    flex-shrink: 0;
  }
`;

// A line of the price with its minutes under the name of the part, so the name keeps the width of the line
const stackedLine = css`
  align-items: center;
  grid-template-columns: minmax(0, 1fr) auto;

  dd:not(:last-child) {
    grid-column: 1;
    grid-row: 2;
    text-align: left;
  }

  dd:last-child {
    grid-column: 2;
    grid-row: 1 / span 2;
  }
`;

// What the price pays for: a line for each part with its minutes and its TNB, and the sum on the last line. On a
// phone, and in a panel as narrow as one, the minutes go under the name of the part.
export const FinishLines = styled.dl`
  margin: 0;

  > div {
    align-items: baseline;
    border-top: 1px solid ${palette.lineSoft};
    display: grid;
    gap: 2px 16px;
    grid-template-columns: minmax(0, 1fr) minmax(52px, auto) minmax(76px, auto);
    padding: 8px 0;

    @media (max-width: 520px) {
      ${stackedLine};
    }

    @container (max-width: 400px) {
      ${stackedLine};
    }
  }

  > div:last-child {
    border-top-color: ${palette.line};
    padding-bottom: 0;
  }

  dt {
    color: ${palette.text};
    font-size: 13px;
    font-weight: 600;
    line-height: 1.4;
    min-width: 0;
  }

  dt small {
    color: ${palette.muted};
    font-size: 12.5px;
    font-weight: 500;
    margin-left: 4px;
  }

  dd {
    color: ${palette.muted};
    font-feature-settings: 'tnum';
    font-size: 12.5px;
    font-weight: 600;
    margin: 0;
    text-align: right;
    white-space: nowrap;
  }

  dd:last-child {
    color: ${palette.text};
    font-size: 13px;
    font-weight: 650;
  }

  > div:last-child dt,
  > div:last-child dd:last-child {
    font-size: 15px;
    font-weight: 750;
    letter-spacing: -0.01em;
  }

  s {
    color: ${palette.faint};
    font-size: 12.5px;
    font-weight: 600;
    margin-right: 8px;
  }
`;

// The account that pays sits on the same line as the button that pays
export const FinishPay = styled.div`
  align-items: flex-end;
  display: flex;
  flex-wrap: wrap;
  gap: 10px 16px;

  > div:first-child {
    flex: 0 1 300px;
    min-width: min(240px, 100%);
  }
`;

// A cheaper way to the same result, offered before the payment
export const FinishTip = styled.div`
  align-items: center;
  background: ${palette.goldWash};
  border: 1px solid #efdcae;
  border-radius: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  justify-content: space-between;
  padding: 10px 12px;

  > div {
    flex: 1 1 260px;
    min-width: 0;
  }

  strong {
    color: ${palette.text};
    display: block;
    font-size: 13px;
    font-weight: 700;
    line-height: 1.4;
  }

  span {
    color: ${palette.muted};
    display: block;
    font-size: 12.5px;
    line-height: 1.5;
  }
`;

export const Head = styled.header`
  margin-bottom: 4px;

  h2 {
    margin-bottom: 4px;
  }

  p:last-child {
    max-width: 62ch;
  }
`;

// The handle a job is dragged by. It is as tall as a finger needs and takes the arrow keys too.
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
  margin: -6px -4px -6px -6px;
  padding: 0;
  touch-action: none;
  user-select: none;
  width: 28px;

  &:hover:enabled {
    background: ${palette.sand};
    color: ${palette.moss};
  }

  @media (pointer: coarse) {
    background: ${({$held}) => ($held ? SELECTED.wash : palette.sand)};
    border-radius: 10px;
    color: ${({$held}) => ($held ? palette.moss : palette.muted)};
    height: 52px;
    margin: -4px 0;
    width: 44px;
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

export const IconButton = styled.button`
  align-items: center;
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 9px;
  color: ${palette.muted};
  cursor: pointer;
  display: inline-flex;
  height: 34px;
  justify-content: center;
  transition:
    border-color 0.15s ease,
    color 0.15s ease,
    transform 0.12s ease;
  width: 34px;

  &:hover:enabled {
    border-color: #cfc6ae;
    color: ${palette.text};
    transform: translateY(-1px);
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }

  @media (pointer: coarse) {
    height: 44px;
    width: 44px;
  }

  ${still};
`;

export const KindTag = styled.span<{$kind: Kind}>`
  background: ${({$kind}) => KIND_COLORS[$kind].wash};
  border: 1px solid ${({$kind}) => KIND_COLORS[$kind].line};
  border-radius: 999px;
  color: ${({$kind}) => KIND_COLORS[$kind].text};
  display: inline-block;
  font-size: 10.5px;
  font-weight: 750;
  letter-spacing: 0.05em;
  line-height: 1;
  padding: 4px 8px;
  text-transform: uppercase;
  white-space: nowrap;
`;

export const Legend = styled.p`
  align-items: center;
  color: ${palette.muted};
  display: flex;
  flex-wrap: wrap;
  font-size: 11.5px;
  font-weight: 600;
  gap: 4px 14px;
  margin: 8px 0 0;

  span {
    align-items: center;
    display: inline-flex;
    gap: 6px;
  }

  i {
    border-radius: 3px;
    display: inline-block;
    height: 10px;
    width: 10px;
  }
`;

// The country's plots drawn where they lie, so a place to work is picked by sight. The list beside it is the control
// for keyboards and screen readers; the map is a faster way to the same choice for a pointer.
export const PlotMap = styled.div<{$width: number}>`
  background: ${palette.paper};
  border: 1px solid ${palette.lineSoft};
  border-radius: 14px;
  padding: 12px;

  svg {
    display: block;
    height: auto;
    margin: 0 auto;
    max-width: 100%;
    overflow: visible;
    width: ${({$width}) => $width}px;
  }
`;

// The dot on the capital, which lets a click through to the plot under it
export const PlotCapital = styled.circle`
  fill: ${palette.ink};
  pointer-events: none;
  stroke: ${palette.white};
  stroke-width: 0.07;
`;

// How much of a resource a plot holds, from least to most: one hue that darkens, in the resource's own color so the map
// reads as what is being gathered. Lightness falls by an even step from shade to shade, and the lightest keeps 2:1
// against the map's paper so it never reads as a plot without the resource.
export const SUPPLY_COLORS: Record<string, string[]> = {
  animal_hide: ['#c9a174', '#ad8257', '#8f6640', '#704d2f', '#523721'],
  coal: ['#8f95a2', '#6e7483', '#525866', '#383d49', '#1f222a'],
  fish: ['#70b5e2', '#429cd0', '#1680b5', '#0f638d', '#084868'],
  iron_ore: ['#d08a76', '#b9684f', '#9a4d36', '#783927', '#56271a'],
  oil: ['#9d90b8', '#7e7099', '#63567c', '#483e5d', '#2f2840'],
  stone: ['#a8a39a', '#8c877e', '#706b63', '#55514a', '#3b3833'],
  timber: ['#7dbe8f', '#56a66f', '#358b53', '#276c3f', '#1a4e2c'],
  wheat: ['#e0aa2e', '#d48a1c', '#bd6d14', '#995311', '#713b0d'],
};

// A resource the scales above leave out is drawn green, as every resource once was
export const supplyColors = (item: string) => SUPPLY_COLORS[item] ?? SUPPLY_COLORS.timber;

// Plots without the resource, which cannot be picked
export const PLOT_EMPTY = {land: '#ebe5d6', sea: '#e3edf1'};

export const PlotCell = styled.rect<{$fill: string; $open: boolean}>`
  cursor: ${({$open}) => ($open ? 'pointer' : 'default')};
  fill: ${({$fill}) => $fill};
  stroke: transparent;
  stroke-width: 0.08;
  transition:
    fill 0.2s ease,
    stroke 0.2s ease;

  &:focus {
    outline: none;
  }

  ${({$open}) =>
    $open &&
    css`
      &:hover {
        stroke: ${palette.ink};
      }
    `}

  ${still};
`;

// The ring around the chosen plot, which keeps the plot's own shade in view. A ring of paper inside the dark one
// keeps it clear of the darkest shades. The chosen plot is the one the keyboard is on, so a halo around the ring shows
// the map has the keyboard's focus.
export const PlotChosen = styled.g`
  fill: none;
  pointer-events: none;

  rect:nth-child(1) {
    stroke: transparent;
    stroke-width: 0.14;
  }

  rect:nth-child(2) {
    stroke: ${palette.paper};
    stroke-width: 0.1;
  }

  rect:nth-child(3) {
    stroke: ${palette.ink};
    stroke-width: 0.1;
  }

  svg:has(:focus-visible) > & rect:nth-child(1) {
    stroke: rgba(230, 170, 60, 0.6);
  }
`;

// The map's key for the shades: least on the left, most on the right
export const LegendShades = styled.span`
  && {
    gap: 2px;
  }
`;

export const PlotDetails = styled.dl`
  background: ${palette.paper};
  border: 1px solid ${palette.lineSoft};
  border-radius: 12px;
  display: grid;
  gap: 14px;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  margin: 0;
  padding: 12px 14px;

  dt {
    color: ${palette.muted};
    font-size: 11px;
    font-weight: 600;
    margin-bottom: 5px;
  }

  dd {
    color: ${palette.text};
    font-feature-settings: 'tnum';
    font-size: 15px;
    font-weight: 700;
    margin: 0;
  }

  small {
    color: ${palette.muted};
    display: block;
    font-size: 11px;
    font-weight: 500;
    line-height: 1.4;
    margin-top: 3px;
  }
`;

export const PlotEstimateNote = styled.p`
  color: ${palette.muted};
  font-size: 11.5px;
  line-height: 1.5;
  margin: 0;
`;

// The plot chosen on the map, by name, and the best estimate when another plot is chosen
export const PlotRecommendation = styled.div`
  align-items: baseline;
  color: ${palette.moss};
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  font-weight: 650;
  gap: 4px 12px;
  justify-content: space-between;

  strong {
    color: ${palette.ink};
    font-size: 13.5px;
    font-weight: 700;
  }
`;

// The buttons that move a waiting job: to the front, one place up or one place down
export const Moves = styled.div`
  display: flex;
  gap: 6px;

  @media (pointer: coarse) {
    margin-right: auto;
  }
`;

// A job waiting its turn. One held by its handle lifts off the list and follows the pointer, and the jobs it passes
// slide out of its way.
export const Next = styled.li<{$lifted?: boolean; $sliding?: boolean}>`
  align-items: center;
  background: ${palette.white};
  border-top: 1px solid ${palette.lineSoft};
  display: flex;
  flex-wrap: wrap;
  gap: 10px 12px;
  padding: 12px 0;
  position: relative;
  transition: ${({$sliding}) => ($sliding ? `transform 0.18s ${easing.out}` : 'none')};

  &:last-child {
    padding-bottom: 2px;
  }

  ${({$lifted}) =>
    $lifted &&
    css`
      border-radius: 12px;
      border-top-color: transparent;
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

export const NextActions = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: flex-end;
  margin-left: auto;

  @media (pointer: coarse) {
    > button {
      min-height: 44px;
    }
  }
`;

export const NextBody = styled.div`
  align-items: center;
  display: flex;
  flex: 1 1 220px;
  gap: 12px;
  min-width: 0;

  > div {
    min-width: 0;
  }

  strong {
    align-items: center;
    color: ${palette.text};
    display: flex;
    flex-wrap: wrap;
    font-size: 14px;
    font-weight: 650;
    gap: 4px 8px;
    line-height: 1.3;
  }

  small {
    color: ${palette.muted};
    display: block;
    font-size: 12px;
    font-weight: 500;
    line-height: 1.5;
    margin-top: 2px;
  }
`;

export const NextList = styled.ol<{$dragging?: boolean}>`
  -webkit-user-select: ${({$dragging}) => ($dragging ? 'none' : 'auto')};
  list-style: none;
  margin: 0;
  padding: 0;
  user-select: ${({$dragging}) => ($dragging ? 'none' : 'auto')};
`;

export const NextOrder = styled.span`
  align-items: center;
  background: ${palette.sand};
  border-radius: 999px;
  color: ${palette.muted};
  display: inline-flex;
  flex-shrink: 0;
  font-feature-settings: 'tnum';
  font-size: 11.5px;
  font-weight: 750;
  height: 22px;
  justify-content: center;
  width: 22px;
`;

// Doubled so it outranks the heading styles every card sets
export const NextTitle = styled.h3`
  && {
    align-items: baseline;
    color: ${palette.muted};
    display: flex;
    flex-wrap: wrap;
    font-size: 11px;
    font-weight: 750;
    gap: 2px 8px;
    letter-spacing: 0.1em;
    margin: 20px 0 10px;
    text-transform: uppercase;
  }

  span {
    color: ${palette.faint};
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0;
    text-transform: none;
  }
`;

export const Note = styled.p<{$tone?: NoteTone}>`
  align-items: flex-start;
  color: ${({$tone = 'plain'}) => NOTE_COLORS[$tone]};
  display: flex;
  font-size: 12.5px;
  font-weight: ${({$tone = 'plain'}) => ($tone === 'plain' ? 500 : 650)};
  gap: 7px;
  line-height: 1.45;
  margin: 0;
  min-height: 18px;

  svg {
    flex-shrink: 0;
    margin-top: 2px;
  }
`;

export const Now = styled.div<{$kind: Kind}>`
  background: linear-gradient(180deg, ${({$kind}) => KIND_COLORS[$kind].wash} 0%, ${palette.white} 150%);
  border: 1px solid ${({$kind}) => KIND_COLORS[$kind].line};
  border-radius: 16px;
  display: grid;
  gap: 14px 16px;
  grid-template-columns: auto minmax(0, 1fr) auto;
  padding: 16px 18px;

  @media (max-width: 520px) {
    grid-template-columns: auto minmax(0, 1fr);
    padding: 14px;
  }
`;

export const NowBar = styled.div`
  grid-column: 1 / -1;

  > div {
    margin: 0;
  }
`;

export const NowBody = styled.div`
  align-self: center;
  min-width: 0;
`;

export const NowClock = styled.div`
  align-self: center;
  text-align: right;

  strong {
    color: ${palette.text};
    display: block;
    font-feature-settings: 'tnum';
    font-size: 26px;
    font-weight: 750;
    letter-spacing: -0.03em;
    line-height: 1.1;
    white-space: nowrap;
  }

  span {
    color: ${palette.muted};
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
  }

  @media (max-width: 520px) {
    align-items: baseline;
    display: flex;
    gap: 8px;
    grid-column: 1 / -1;
    text-align: left;

    strong {
      font-size: 22px;
    }
  }
`;

export const NowFoot = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 10px 12px;
  grid-column: 1 / -1;
  justify-content: space-between;
  min-height: 40px;

  > span {
    color: ${palette.muted};
    font-size: 12.5px;
    font-weight: 600;
  }
`;

export const NowIcon = styled.span<{$kind: Kind}>`
  align-items: center;
  background: ${palette.white};
  border: 1px solid ${({$kind}) => KIND_COLORS[$kind].line};
  border-radius: 16px;
  box-shadow: ${shadows.card};
  display: inline-flex;
  height: 60px;
  justify-content: center;
  width: 60px;

  @media (max-width: 520px) {
    border-radius: 14px;
    height: 50px;
    width: 50px;
  }
`;

export const NowLabel = styled.p<{$kind: Kind}>`
  align-items: center;
  color: ${({$kind}) => KIND_COLORS[$kind].text};
  display: flex;
  font-size: 11px;
  font-weight: 750;
  gap: 7px;
  letter-spacing: 0.1em;
  margin: 0 0 3px;
  text-transform: uppercase;

  i {
    animation: ${pulse} 1.6s ease-in-out infinite;
    background: ${({$kind}) => KIND_COLORS[$kind].fill};
    border-radius: 50%;
    height: 7px;
    width: 7px;

    ${still};
  }
`;

export const NowMeta = styled.p`
  color: ${palette.muted};
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.5;
  margin: 2px 0 0;
`;

export const NowTitle = styled.p`
  color: ${palette.text};
  font-size: 20px;
  font-weight: 750;
  letter-spacing: -0.025em;
  line-height: 1.2;
  margin: 0;
  overflow-wrap: anywhere;
`;

// One choice among several, drawn as a tile: a resource to gather or a recipe to craft
export const Option = styled.label<{$locked?: boolean; $off?: boolean}>`
  display: block;
  min-width: 0;
  position: relative;

  input {
    ${tileInput};
  }

  > span {
    align-items: center;
    background: ${palette.white};
    border: 1px solid ${palette.line};
    border-radius: 14px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    height: 100%;
    padding: 12px 6px 10px;
    text-align: center;
    transition:
      background 0.15s ease,
      border-color 0.15s ease,
      box-shadow 0.15s ease,
      transform 0.12s ease;
  }

  strong {
    color: ${palette.text};
    font-size: 12.5px;
    font-weight: 650;
    line-height: 1.25;
    margin-top: 5px;
  }

  small {
    color: ${({$locked}) => ($locked ? palette.goldDeep : palette.muted)};
    font-feature-settings: 'tnum';
    font-size: 11px;
    font-weight: 600;
    line-height: 1.3;
  }

  &:hover input:enabled:not(:checked) + span {
    border-color: #cfc6ae;
    transform: translateY(-1px);
  }

  input:checked + span {
    background: ${SELECTED.wash};
    border-color: ${SELECTED.line};
    box-shadow: 0 0 0 1px ${SELECTED.line};
  }

  input:focus-visible + span {
    box-shadow: ${shadows.focus};
  }

  /* What cannot be chosen or made now is set back, whether or not the form itself is busy */
  ${({$off}) =>
    $off &&
    css`
      input:not(:checked) + span {
        background: ${palette.paper};
        border-style: dashed;
      }

      > span > svg:first-child,
      strong {
        opacity: 0.5;
      }
    `}

  ${still};
`;

// The recipes made in one place, under the name of that place
export const OptionGroup = styled.div`
  display: grid;
  gap: 6px;
  min-width: 0;
`;

export const OptionGroupLabel = styled.div`
  align-items: baseline;
  color: ${palette.faint};
  display: flex;
  flex-wrap: wrap;
  font-size: 11.5px;
  font-weight: 650;
  gap: 2px 10px;
  justify-content: space-between;

  span {
    color: ${palette.goldDeep};
  }
`;

export const OptionMark = styled.i<{$tone: 'boost' | 'lock' | 'slow'}>`
  align-items: center;
  background: ${({$tone}) => ($tone === 'boost' ? palette.goldBright : palette.white)};
  border: 1px solid ${({$tone}) => ($tone === 'boost' ? '#c98f25' : palette.line)};
  border-radius: 999px;
  color: ${({$tone}) => {
    if ($tone === 'boost') return '#2b1e05';
    return $tone === 'slow' ? palette.emberDeep : palette.muted;
  }};
  display: inline-flex;
  font-size: 10px;
  font-style: normal;
  font-weight: 800;
  gap: 2px;
  height: 18px;
  justify-content: center;
  line-height: 1;
  min-width: 18px;
  padding: 0 5px;
  position: absolute;
  right: 6px;
  top: 6px;
`;

// What speeds up or slows down gathering a resource, in the corner of its card: the tool in the pack that doubles it,
// or hunger that halves it. Pointing at one says why, in figures.
export const RateMark = styled.i<{$tone: 'boost' | 'slow'}>`
  align-items: center;
  background: ${({$tone}) => ($tone === 'boost' ? palette.goldBright : '#fbe9e2')};
  border: 1px solid ${({$tone}) => ($tone === 'boost' ? '#c98f25' : '#e7b7a6')};
  border-radius: 999px;
  color: ${({$tone}) => ($tone === 'boost' ? '#2b1e05' : palette.emberDeep)};
  cursor: help;
  display: inline-flex;
  flex: none;
  font-size: 10.5px;
  font-style: normal;
  font-weight: 800;
  gap: 3px;
  height: 20px;
  justify-content: center;
  line-height: 1;
  min-width: 20px;
  padding: 0 6px 0 5px;
`;

// Stands above the card's hidden radio button, which covers the whole card, so the pointer finds the marks and their
// tips. A click on a mark still picks the resource, as the marks are inside the card's label.
export const RateMarks = styled.span`
  && {
    background: none;
    border: 0;
    display: flex;
    flex-direction: row;
    gap: 3px;
    height: auto;
    padding: 0;
    position: absolute;
    right: 5px;
    top: 5px;
    z-index: 2;
  }
`;

// Says what the marks on the resource cards mean, under them
export const RateKey = styled.p`
  color: ${palette.muted};
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  gap: 4px 14px;
  line-height: 1.4;
  margin: 8px 0 0;

  > span {
    align-items: center;
    display: inline-flex;
    gap: 6px;
  }

  ${RateMark} {
    cursor: default;
  }
`;

export const Options = styled.div`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fill, minmax(88px, 1fr));
`;

// How much the gatherer's pack still takes, under the hours it limits. Room for two lines is kept, and for three
// where the form is narrow, so a line that changes with the hours never moves what is below it.
export const PackRoom = styled(Note)`
  min-height: calc(2 * 1.45em);

  @media (max-width: 520px) {
    min-height: calc(3 * 1.45em);
  }
`;

// Where a craft's materials come from: the player's own pack or the country's storage, each with what it holds of them
// and how many that makes, in the alert color when that falls short
export const Place = styled.label<{$short?: boolean}>`
  display: block;
  min-width: 0;
  position: relative;

  input {
    ${tileInput};
  }

  > span {
    align-items: center;
    background: ${palette.white};
    border: 1px solid ${palette.line};
    border-radius: 12px;
    display: flex;
    gap: 10px;
    height: 100%;
    padding: 9px 12px 9px 10px;
    transition:
      background 0.15s ease,
      border-color 0.15s ease,
      box-shadow 0.15s ease;
  }

  > span > span {
    flex: 1;
    min-width: 0;
  }

  b {
    color: ${palette.text};
    display: block;
    font-size: 13px;
    font-weight: 650;
    line-height: 1.3;
  }

  small {
    color: ${({$short}) => ($short ? palette.emberDeep : palette.muted)};
    display: block;
    font-feature-settings: 'tnum';
    font-size: 11.5px;
    font-weight: 600;
    line-height: 1.35;
  }

  &:hover input:enabled:not(:checked) + span {
    border-color: #cfc6ae;
  }

  input:checked + span {
    background: ${SELECTED.wash};
    border-color: ${SELECTED.line};
    box-shadow: 0 0 0 1px ${SELECTED.line};
  }

  input:focus-visible + span {
    box-shadow: ${shadows.focus};
  }

  ${still};
`;

export const Places = styled.div`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(2, minmax(0, 1fr));

  @media (max-width: 380px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const QueueHead = styled.div`
  align-items: flex-end;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  justify-content: space-between;
  margin-bottom: 14px;

  h2 {
    margin: 0;
  }

  p {
    margin-bottom: 6px;
  }
`;

export const QueueHint = styled(UHint)`
  margin-top: 14px;
`;

export const Quick = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

export const QuickButton = styled.button<{$on: boolean}>`
  background: ${({$on}) => ($on ? palette.forest : '#f1ede2')};
  border: 1px solid ${({$on}) => ($on ? palette.forest : palette.line)};
  border-radius: 999px;
  color: ${({$on}) => ($on ? palette.white : palette.text)};
  cursor: pointer;
  font: inherit;
  font-feature-settings: 'tnum';
  font-size: 12px;
  font-weight: 650;
  line-height: 1;
  min-height: 28px;
  padding: 6px 12px;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;

  &:hover:enabled {
    border-color: ${({$on}) => ($on ? palette.forest : '#cfc6ae')};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.45;
  }

  ${still};
`;

// What one of a recipe needs: each material with its count before its name, then the work it takes. It is a
// statement and not a choice, so it is a line of text with no box around it, unlike the tiles above and below it.
export const Recipe = styled.div`
  align-items: center;
  color: ${palette.text};
  display: flex;
  flex-wrap: wrap;
  font-size: 14px;
  font-weight: 600;
  gap: 6px 10px;
  min-width: 0;

  b {
    font-feature-settings: 'tnum';
    font-size: 16px;
    font-weight: 750;
    letter-spacing: -0.02em;
  }
`;

export const RecipeJoin = styled.span`
  color: ${palette.faint};
  font-size: 15px;
  font-weight: 700;
`;

export const RecipePart = styled.span`
  align-items: center;
  display: inline-flex;
  gap: 7px;
  white-space: nowrap;
`;

export const RecipeTime = styled(RecipePart)`
  color: ${palette.muted};
  gap: 6px;
  margin-left: 8px;

  b {
    color: ${palette.text};
  }
`;

// What a building keeps making by itself, and what it is doing about it right now. It is as tall with nothing set as
// with something, so setting or stopping the work moves nothing under it.
// One piece of the country's construction: what it is, whose it is and when it is due
export const Site = styled.li`
  align-items: center;
  border-top: 1px solid ${palette.lineSoft};
  display: flex;
  gap: 12px;
  padding: 12px 0;

  &:first-child {
    border-top: 0;
  }

  &:last-child {
    padding-bottom: 2px;
  }

  > button {
    flex-shrink: 0;
  }
`;

export const SiteBody = styled.div`
  flex: 1 1 auto;
  min-width: 0;

  small {
    color: ${palette.muted};
    display: block;
    font-size: 12.5px;
    font-weight: 500;
    line-height: 1.45;
  }

  strong {
    align-items: center;
    color: ${palette.text};
    display: flex;
    flex-wrap: wrap;
    font-size: 14px;
    font-weight: 650;
    gap: 4px 8px;
    line-height: 1.3;
  }
`;

export const Sites = styled.ul`
  list-style: none;
  margin: 10px 0 0;
  padding: 0;
`;

export const SiteTrack = styled.div`
  background: #ebe4d2;
  border-radius: 999px;
  height: 5px;
  margin-top: 7px;
  overflow: hidden;

  i {
    border-radius: inherit;
    display: block;
    height: 100%;
    transition: width 0.8s ${easing.out};
  }

  @media (prefers-reduced-motion: reduce) {
    i {
      transition: none;
    }
  }
`;

export const SiteWho = styled.div`
  align-items: center;
  color: ${palette.muted};
  display: flex;
  font-size: 13px;
  gap: 6px;
  line-height: 1.4;
  margin: 4px 0 1px;

  b {
    color: ${palette.text};
    font-weight: 650;
  }
`;

export const Standing = styled.div`
  align-items: center;
  background: ${palette.paper};
  border: 1px solid ${palette.line};
  border-radius: 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px 14px;
  margin: 12px 0 16px;
  min-height: 116px;
  padding: 12px 14px;
`;

export const StandingIcon = styled.span`
  align-items: center;
  background: ${palette.sand};
  border-radius: 12px;
  color: ${palette.muted};
  display: inline-flex;
  flex: none;
  height: 38px;
  justify-content: center;
  width: 38px;
`;

export const StandingText = styled.div`
  display: grid;
  flex: 1 1 220px;
  gap: 5px;
  min-width: 0;

  strong {
    color: ${palette.text};
    font-size: 14px;
    font-weight: 650;
    line-height: 1.3;
  }

  small {
    color: ${palette.muted};
    font-size: 12px;
    line-height: 1.4;
  }
`;

export const Step = styled.div`
  display: grid;
  gap: 8px;
  min-width: 0;
`;

export const StepLabel = styled.div`
  align-items: baseline;
  color: ${palette.muted};
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  font-weight: 650;
  gap: 2px 10px;
  justify-content: space-between;
  letter-spacing: 0.01em;

  span {
    color: ${palette.faint};
    font-weight: 600;
  }
`;

// Gathers that a full pack ended early, said at the foot of the queue they have left
export const Stopped = styled.div`
  align-items: flex-start;
  background: ${palette.goldWash};
  border: 1px solid #efdcae;
  border-radius: 12px;
  color: ${palette.text};
  display: flex;
  font-size: 12.5px;
  gap: 8px;
  line-height: 1.45;
  margin-top: 14px;
  padding: 10px 12px;

  > svg {
    color: ${palette.goldDeep};
    flex-shrink: 0;
    margin-top: 2px;
  }

  > div {
    min-width: 0;
  }

  p {
    margin: 0;
  }

  small {
    color: ${palette.muted};
    display: block;
    font-size: inherit;
    margin-top: 2px;
  }
`;

// What the work will make and when, kept in one place that is always there so nothing jumps as choices change. Its
// note keeps room for two lines, and for three where the form is narrow, which is as far as the longest one runs.
export const Summary = styled.div`
  background: ${palette.paper};
  border: 1px dashed ${palette.line};
  border-radius: 14px;
  display: grid;
  gap: 10px;
  padding: 12px 14px;

  > p {
    min-height: calc(2 * 1.45em);
  }

  @media (max-width: 520px) {
    > p {
      min-height: calc(3 * 1.45em);
    }
  }
`;

// A good in a summary line, with its icon. One the chosen place has too little of is in the alert color.
export const SummaryGood = styled.span<{$short: boolean}>`
  align-items: center;
  color: ${({$short}) => ($short ? palette.emberDeep : palette.text)};
  display: inline-flex;
  gap: 5px;
  white-space: nowrap;

  b {
    font-weight: 700;
  }
`;

// What a craft takes and from where, and where its goods go, as plain lines under what it makes
export const SummaryLines = styled.dl`
  border-top: 1px solid ${palette.lineSoft};
  display: grid;
  gap: 6px;
  margin: 0;
  padding-top: 10px;

  > div {
    display: grid;
    gap: 10px;
    grid-template-columns: 54px minmax(0, 1fr);
  }

  dt {
    color: ${palette.faint};
    font-size: 11.5px;
    font-weight: 650;
    line-height: 20px;
  }

  dd {
    align-items: center;
    color: ${palette.muted};
    display: flex;
    flex-wrap: wrap;
    font-feature-settings: 'tnum';
    font-size: 12.5px;
    font-weight: 600;
    gap: 2px 8px;
    line-height: 20px;
    margin: 0;
    min-width: 0;
  }
`;

export const SummaryMain = styled.div`
  align-items: center;
  display: flex;
  gap: 12px;
  min-width: 0;

  div {
    flex: 1;
    min-width: 0;
  }

  strong {
    color: ${palette.text};
    display: block;
    font-feature-settings: 'tnum';
    font-size: 17px;
    font-weight: 750;
    letter-spacing: -0.02em;
    line-height: 1.25;
  }

  small {
    color: ${palette.muted};
    display: block;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.4;
  }
`;

// A link inside a sentence that acts on the page instead of leaving it
export const TextButton = styled.button`
  background: none;
  border: 0;
  border-radius: 4px;
  color: ${palette.moss};
  cursor: pointer;
  font: inherit;
  font-weight: 650;
  padding: 0;
  text-decoration: underline;
  text-underline-offset: 2px;

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const Timeline = styled.div`
  margin: 16px 0 18px;
`;

export const TimelineBlocked = styled.span`
  background: repeating-linear-gradient(135deg, #d9d2bf 0 3px, transparent 3px 7px);
  inset: 0 0 0 auto;
  position: absolute;
`;

// The job being done and the one under the pointer are drawn at full strength
export const TimelineSegment = styled.span<{$kind: Kind; $running: boolean}>`
  background: ${({$kind}) => KIND_COLORS[$kind].fill};
  border-right: 2px solid #ece6d6;
  bottom: 0;
  min-width: 4px;
  opacity: ${({$running}) => ($running ? 1 : 0.72)};
  position: absolute;
  top: 0;
  transition:
    left 0.8s ${easing.out},
    opacity 0.15s ease,
    width 0.8s ${easing.out};

  &:hover {
    opacity: 1;
  }

  ${still};
`;

// What the bar holds, in words: the work queued at its start, and the room left at its end
export const TimelineSummary = styled.div`
  align-items: baseline;
  color: ${palette.muted};
  display: flex;
  flex-wrap: wrap;
  font-feature-settings: 'tnum';
  font-size: 12.5px;
  font-weight: 600;
  gap: 2px 12px;
  justify-content: space-between;
  margin-bottom: 8px;

  strong {
    color: ${palette.text};
    font-size: 20px;
    font-weight: 750;
    letter-spacing: -0.03em;
    line-height: 1.15;
    margin-right: 2px;
  }
`;

export const TimelineTicks = styled.div`
  color: ${palette.faint};
  display: flex;
  font-feature-settings: 'tnum';
  font-size: 10.5px;
  font-weight: 650;
  justify-content: space-between;
  letter-spacing: 0.02em;
  margin-top: 6px;
`;

export const TimelineTrack = styled.div`
  background: #ece6d6;
  border-radius: 999px;
  height: 12px;
  overflow: hidden;
  position: relative;
`;

export const TipDot = styled.i<{$kind: Kind}>`
  background: ${({$kind}) => KIND_COLORS[$kind].fill};
  border-radius: 50%;
  flex: none;
  height: 7px;
  width: 7px;
`;

export const VisuallyHidden = styled.span`
  clip-path: inset(50%);
  height: 1px;
  overflow: hidden;
  position: absolute;
  white-space: nowrap;
  width: 1px;
`;

// The citizen whose queue is shown, among the others of the country
export const WhoAvatar = styled.span`
  display: inline-flex;
  flex-shrink: 0;
  position: relative;
`;

export const WhoButton = styled.button`
  align-items: center;
  background: ${palette.paper};
  border: 1px solid ${palette.line};
  border-radius: 999px;
  color: ${palette.text};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  gap: 7px;
  max-width: 100%;
  min-height: 36px;
  padding: 4px 12px 4px 5px;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    box-shadow 0.15s ease;

  strong {
    font-size: 13px;
    font-weight: 700;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    color: ${palette.muted};
    font-feature-settings: 'tnum';
    font-size: 12px;
    white-space: nowrap;
  }

  &:hover {
    border-color: #cfc6ae;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  &[aria-pressed='true'] {
    background: ${palette.goldWash};
    border-color: ${palette.gold};
    box-shadow: 0 0 0 1px ${palette.gold};
  }
`;

export const WhoStatus = styled.i<{$busy: boolean}>`
  background: ${({$busy}) => ($busy ? palette.leaf : palette.dune)};
  border: 2px solid ${palette.paper};
  border-radius: 50%;
  bottom: -2px;
  height: 10px;
  position: absolute;
  right: -2px;
  width: 10px;
`;

export const Whos = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0 0 14px;
`;
