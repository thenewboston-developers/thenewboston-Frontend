import styled, {css, keyframes} from 'styled-components';

import {easing, fadeUp, palette, shadows} from '../theme';

import {Place} from './model';

export * from '../Styles';

// Each place keeps one color everywhere it appears: leather for the player's own pack, slate for the country's
// warehouse and wheat for the country's silo. Fills keep at least 3:1 against the meter track; text colors keep 4.5:1.
export const PLACE_COLORS: Record<Place, {fill: string; light: string; line: string; text: string; wash: string}> = {
  pack: {fill: '#a4673a', light: '#e2b48a', line: '#ecd6bf', text: '#7a4a26', wash: '#f8efe4'},
  silo: {fill: '#a8761c', light: '#e9c77a', line: '#efdcae', text: '#7d5710', wash: '#fbf3df'},
  warehouse: {fill: '#4f6b7a', light: '#a9bfcb', line: '#d3e0e6', text: '#34505e', wash: '#edf3f6'},
};

const FULL = {fill: palette.ember, text: palette.emberDeep, wash: palette.emberWash};
const ROW_COLUMNS = 'minmax(0, 1fr) 84px 104px 22px';
const ROW_COLUMNS_NARROW = 'minmax(0, 1fr) 56px 78px 16px';
// The goods list narrows its columns once a section is this thin, wherever the list sits on the page
const NARROW = '520px';

const rise = keyframes`
  0% {
    opacity: 0;
    transform: translateY(6px) scale(0.85);
  }

  15% {
    opacity: 1;
    transform: translateY(-2px) scale(1.05);
  }

  80% {
    opacity: 1;
    transform: translateY(-10px) scale(1);
  }

  100% {
    opacity: 0;
    transform: translateY(-14px) scale(0.96);
  }
`;

const still = css`
  @media (prefers-reduced-motion: reduce) {
    animation: none;
    transition: none;
  }
`;

const listedPattern = (place: Place) =>
  `repeating-linear-gradient(135deg, ${PLACE_COLORS[place].fill} 0 3px, ${PLACE_COLORS[place].light} 3px 6px)`;

const reservedPattern = (place: Place) =>
  `repeating-linear-gradient(45deg, ${PLACE_COLORS[place].light} 0 2px, ${palette.white} 2px 5px)`;

const partBackground = (place: Place, part: 'available' | 'listed' | 'reserved', full?: boolean) => {
  if (part === 'listed') return listedPattern(place);
  if (part === 'reserved') return reservedPattern(place);
  return full ? FULL.fill : PLACE_COLORS[place].fill;
};

export const About = styled.div`
  color: ${palette.muted};
  display: grid;
  font-size: 13px;
  gap: 8px;
  line-height: 1.55;

  p {
    margin: 0;
  }
`;

export const Aside = styled.div`
  align-content: start;
  display: grid;
  gap: 18px;
  min-width: 0;
`;

export const Balance = styled.div<{$place: Place}>`
  background: ${({$place}) => PLACE_COLORS[$place].wash};
  border: 1px solid ${({$place}) => PLACE_COLORS[$place].line};
  border-radius: 14px;
  display: grid;
  gap: 4px;
  min-width: 0;
  padding: 12px 14px;

  > span {
    align-items: center;
    color: ${({$place}) => PLACE_COLORS[$place].text};
    display: flex;
    font-size: 12.5px;
    font-weight: 700;
    gap: 7px;
    min-width: 0;
  }

  strong {
    color: ${palette.text};
    font-feature-settings: 'tnum';
    font-size: 22px;
    font-weight: 750;
    letter-spacing: -0.03em;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }

  strong small {
    color: ${palette.muted};
    font-size: 12px;
    font-weight: 650;
    letter-spacing: 0;
    margin-left: 4px;
  }

  > small {
    color: ${palette.muted};
    font-size: 11.5px;
    font-weight: 600;
    line-height: 1.35;
  }
`;

export const Balances = styled.div`
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr));
`;

export const Chevron = styled.span<{$open: boolean}>`
  color: ${palette.faint};
  display: inline-flex;
  justify-content: center;
  rotate: ${({$open}) => ($open ? '180deg' : '0deg')};
  transition: rotate 0.25s ${easing.out};

  ${still};
`;

export const Closed = styled.p`
  align-items: center;
  background: #f6f1e4;
  border: 1px solid ${palette.line};
  border-radius: 12px;
  color: ${palette.muted};
  display: flex;
  font-size: 13px;
  font-weight: 600;
  gap: 9px;
  line-height: 1.5;
  margin: 14px 0 0;
  padding: 10px 12px;

  svg {
    color: ${palette.goldDeep};
    flex-shrink: 0;
  }
`;

export const Coins = styled.form`
  display: grid;
  gap: 12px;
`;

export const ColumnLabel = styled.span<{$place: Place}>`
  align-items: center;
  color: ${({$place}) => PLACE_COLORS[$place].text};
  display: flex;
  font-size: 11px;
  font-weight: 750;
  gap: 5px;
  justify-content: flex-end;
  letter-spacing: 0.06em;
  line-height: 1.2;
  min-width: 0;
  text-align: right;
  text-transform: uppercase;

  > span:last-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Icons and flags set their own display, so hiding them needs the override */
  @container (max-width: ${NARROW}) {
    letter-spacing: 0.03em;

    > :not(:last-child) {
      display: none !important;
    }
  }
`;

export const Composer = styled.form`
  container-type: inline-size;
  display: grid;
  gap: 14px;
`;

export const ComposerGrid = styled.div`
  display: grid;
  gap: 14px 22px;

  @container (min-width: 600px) {
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  }
`;

export const ComposerColumn = styled.div`
  align-content: start;
  display: grid;
  gap: 12px;
  min-width: 0;
`;

export const Delta = styled.span<{$gain: boolean}>`
  animation: ${rise} 1.6s ${easing.out} both;
  background: ${({$gain}) => ($gain ? '#2a6248' : palette.emberDeep)};
  border-radius: 999px;
  box-shadow: 0 4px 10px -4px rgba(13, 31, 26, 0.6);
  color: ${palette.white};
  font-feature-settings: 'tnum';
  font-size: 11px;
  font-weight: 750;
  line-height: 1;
  padding: 4px 7px;
  pointer-events: none;
  position: absolute;
  right: -2px;
  top: -12px;
  white-space: nowrap;
  z-index: 2;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
    opacity: 0;
  }
`;

export const Details = styled.div`
  animation: ${fadeUp} 0.3s ${easing.out} both;
  background: #fbf8f1;
  border: 1px solid ${palette.line};
  border-radius: 14px;
  display: grid;
  gap: 14px;
  margin: 2px 0 10px;
  padding: 14px 16px 16px;

  @media (max-width: 480px) {
    padding: 12px;
  }

  ${still};
`;

export const Fact = styled.span`
  align-items: center;
  background: ${palette.white};
  border: 1px solid ${palette.lineSoft};
  border-radius: 999px;
  color: ${palette.text};
  display: inline-flex;
  font-size: 12px;
  font-weight: 600;
  gap: 5px;
  line-height: 1.2;
  padding: 3px 9px 3px 4px;
`;

export const Facts = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  gap: 6px;

  > b {
    color: ${palette.muted};
    font-size: 11px;
    font-weight: 750;
    letter-spacing: 0.06em;
    margin-right: 2px;
    text-transform: uppercase;
  }
`;

export const GroupLabel = styled.span`
  color: ${palette.muted};
  display: block;
  font-size: 12px;
  font-weight: 650;
  letter-spacing: 0.01em;
  margin-bottom: 6px;
`;

export const Inventory = styled.div`
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
`;

export const ItemCell = styled.span`
  align-items: center;
  display: flex;
  gap: 11px;
  min-width: 0;

  @container (max-width: ${NARROW}) {
    gap: 9px;

    > svg {
      height: 28px;
      width: 28px;
    }
  }
`;

export const ItemText = styled.span`
  display: grid;
  min-width: 0;

  strong {
    color: ${palette.text};
    font-size: 14px;
    font-weight: 650;
    line-height: 1.3;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    color: ${palette.muted};
    font-size: 12px;
    font-weight: 500;
    line-height: 1.35;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* A thin list has no room for the use on one line, so it may take two */
  @container (max-width: ${NARROW}) {
    small {
      -webkit-box-orient: vertical;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      white-space: normal;
    }
  }
`;

export const Layout = styled.div`
  align-items: start;
  display: grid;
  gap: 18px;
  grid-template-columns: minmax(0, 1fr);

  @container (min-width: 1000px) {
    grid-template-columns: minmax(0, 1fr) minmax(320px, 380px);
  }
`;

export const Lead = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px 24px;
  justify-content: space-between;

  > div {
    flex: 1 1 340px;
    min-width: 0;
  }

  h2 {
    margin-bottom: 4px;
  }

  p:last-child {
    margin-bottom: 0;
  }
`;

export const LedgerHead = styled.div`
  align-items: flex-end;
  display: flex;
  flex-wrap: wrap;
  gap: 12px 20px;
  justify-content: space-between;
  margin-bottom: 6px;

  > div:first-child {
    flex: 1 1 240px;
    min-width: 0;
  }

  p {
    margin-bottom: 0;
  }
`;

export const Legend = styled.ul`
  color: ${palette.muted};
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  font-weight: 600;
  gap: 4px 12px;
  line-height: 1.4;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    align-items: center;
    display: inline-flex;
    gap: 6px;
  }

  b {
    color: ${palette.text};
    font-feature-settings: 'tnum';
    font-weight: 700;
  }
`;

export const Level = styled.span<{$level: 'full' | 'high'}>`
  background: ${({$level}) => ($level === 'full' ? FULL.wash : palette.goldWash)};
  border: 1px solid ${({$level}) => ($level === 'full' ? '#f0cabf' : '#efdcae')};
  border-radius: 999px;
  color: ${({$level}) => ($level === 'full' ? FULL.text : palette.goldDeep)};
  font-size: 11px;
  font-weight: 750;
  letter-spacing: 0.02em;
  line-height: 1;
  padding: 4px 8px;
  white-space: nowrap;
`;

export const Meter = styled.div`
  background: #ece6d6;
  border-radius: 999px;
  display: flex;
  gap: 2px;
  height: 10px;
  overflow: hidden;
  width: 100%;
`;

export const MeterPart = styled.span<{$full?: boolean; $part: 'available' | 'listed' | 'reserved'; $place: Place}>`
  background: ${({$full, $part, $place}) => partBackground($place, $part, $full)};
  display: block;
  flex-shrink: 0;
  height: 100%;
  transition: width 0.6s ${easing.out};

  &:last-child {
    border-radius: 0 999px 999px 0;
  }

  ${still};
`;

export const MoreToggle = styled.button`
  align-items: center;
  background: none;
  border: 1px dashed ${palette.line};
  border-radius: 10px;
  color: ${palette.moss};
  cursor: pointer;
  display: flex;
  font: inherit;
  font-size: 13px;
  font-weight: 650;
  gap: 8px;
  justify-content: center;
  margin-top: 10px;
  min-height: 40px;
  padding: 8px 12px;
  width: 100%;

  &:hover {
    background: #faf6ec;
    color: ${palette.forest};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const Option = styled.label<{$place?: Place}>`
  cursor: pointer;
  display: block;
  min-width: 0;
  position: relative;

  input {
    cursor: pointer;
    height: 100%;
    inset: 0;
    margin: 0;
    opacity: 0;
    position: absolute;
    width: 100%;
    z-index: 1;
  }

  input:disabled {
    cursor: not-allowed;
  }

  > span {
    align-items: center;
    background: ${palette.white};
    border: 1px solid ${palette.line};
    border-radius: 11px;
    color: ${palette.text};
    display: flex;
    font-size: 13px;
    font-weight: 650;
    gap: 8px;
    height: 100%;
    line-height: 1.25;
    min-height: 44px;
    padding: 7px 10px;
    transition:
      background 0.15s ease,
      border-color 0.15s ease,
      box-shadow 0.15s ease;
  }

  > span > span {
    min-width: 0;
  }

  small {
    color: ${palette.muted};
    display: block;
    font-feature-settings: 'tnum';
    font-size: 11.5px;
    font-weight: 600;
  }

  &:hover input:enabled:not(:checked) + span {
    border-color: #cfc6ae;
  }

  input:checked + span {
    background: ${({$place}) => ($place ? PLACE_COLORS[$place].wash : '#eef5ef')};
    border-color: ${({$place}) => ($place ? PLACE_COLORS[$place].fill : palette.moss)};
    box-shadow: inset 0 0 0 1px ${({$place}) => ($place ? PLACE_COLORS[$place].fill : palette.moss)};
  }

  input:focus-visible + span {
    box-shadow:
      inset 0 0 0 1px ${({$place}) => ($place ? PLACE_COLORS[$place].fill : palette.moss)},
      ${shadows.focus};
  }

  input:disabled + span {
    background: #f6f3ea;
    color: ${palette.faint};
  }
`;

export const Options = styled.div<{$min?: number}>`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fit, minmax(min(${({$min = 128}) => $min}px, 100%), 1fr));
`;

export const Owner = styled.span<{$place: Place}>`
  align-items: center;
  color: ${({$place}) => PLACE_COLORS[$place].text};
  display: inline-flex;
  font-size: 12px;
  font-weight: 650;
  gap: 5px;
  line-height: 1.3;
  min-width: 0;
`;

// Teammates to give goods to. A big country scrolls inside the list instead of pushing the form down.
export const People = styled(Options)`
  max-height: 196px;
  overflow-y: auto;
  padding: 2px;
`;

export const Pick = styled.button<{$active?: boolean}>`
  background: ${({$active}) => ($active ? '#eef5ef' : palette.white)};
  border: 1px solid ${({$active}) => ($active ? palette.moss : palette.line)};
  border-radius: 999px;
  color: ${({$active}) => ($active ? palette.forest : palette.text)};
  cursor: pointer;
  font: inherit;
  font-feature-settings: 'tnum';
  font-size: 12.5px;
  font-weight: 650;
  min-height: 32px;
  padding: 5px 12px;
  transition:
    background 0.15s ease,
    border-color 0.15s ease;

  &:hover:enabled {
    border-color: #cfc6ae;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
`;

export const Picks = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

// A count in a goods row. Narrow rows note listed and reserved goods by icon and number, and the words stay for screen
// readers.
export const Qty = styled.span<{$place: Place; $zero: boolean}>`
  display: grid;
  justify-items: end;
  min-width: 0;
  position: relative;
  text-align: right;

  > strong {
    color: ${({$place, $zero}) => ($zero ? palette.faint : PLACE_COLORS[$place].text)};
    font-feature-settings: 'tnum';
    font-size: 15px;
    font-weight: ${({$zero}) => ($zero ? 500 : 750)};
    letter-spacing: -0.01em;
    line-height: 1.3;
  }

  > small {
    align-items: center;
    color: ${palette.muted};
    display: inline-flex;
    font-feature-settings: 'tnum';
    font-size: 11.5px;
    font-weight: 600;
    gap: 3px;
    line-height: 1.3;
    white-space: nowrap;
  }

  @container (max-width: ${NARROW}) {
    > small > span {
      clip-path: inset(50%);
      height: 1px;
      overflow: hidden;
      position: absolute;
      white-space: nowrap;
      width: 1px;
    }
  }
`;

export const Reason = styled.p`
  align-items: flex-start;
  color: ${palette.muted};
  display: flex;
  font-size: 12.5px;
  font-weight: 600;
  gap: 6px;
  line-height: 1.45;
  margin: 0;

  svg {
    flex-shrink: 0;
    margin-top: 2px;
  }
`;

export const Route = styled.p`
  align-items: center;
  color: ${palette.muted};
  display: flex;
  flex-wrap: wrap;
  font-size: 12.5px;
  font-weight: 600;
  gap: 6px 8px;
  line-height: 1.4;
  margin: 0;

  > svg {
    color: ${palette.faint};
    flex-shrink: 0;
  }
`;

export const RouteEnd = styled.span<{$place?: Place}>`
  align-items: center;
  background: ${({$place}) => ($place ? PLACE_COLORS[$place].wash : palette.white)};
  border: 1px solid ${({$place}) => ($place ? PLACE_COLORS[$place].line : palette.line)};
  border-radius: 999px;
  color: ${({$place}) => ($place ? PLACE_COLORS[$place].text : palette.text)};
  display: inline-flex;
  gap: 6px;
  max-width: 100%;
  min-width: 0;
  padding: 3px 10px 3px 4px;

  > span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

export const RowButton = styled.button<{$open: boolean}>`
  align-items: center;
  background: ${({$open}) => ($open ? '#f7f2e6' : 'transparent')};
  border: 0;
  border-radius: 12px;
  color: inherit;
  column-gap: 14px;
  cursor: pointer;
  display: grid;
  font: inherit;
  grid-template-columns: ${ROW_COLUMNS};
  min-height: 58px;
  padding: 8px 10px;
  text-align: left;
  transition: background 0.15s ease;
  width: 100%;

  &:hover {
    background: ${({$open}) => ($open ? '#f4eedf' : '#faf6ec')};
  }

  &:hover ${Chevron} {
    color: ${palette.muted};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  @container (max-width: ${NARROW}) {
    column-gap: 8px;
    grid-template-columns: ${ROW_COLUMNS_NARROW};
    padding: 8px 6px;
  }
`;

export const RowItem = styled.li<{$empty?: boolean}>`
  border-top: 1px solid ${palette.lineSoft};
  opacity: ${({$empty}) => ($empty ? 0.62 : 1)};
  padding: 3px 0;
`;

export const Rows = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const Section = styled.section`
  container-type: inline-size;
  margin-top: 14px;
`;

export const SectionHead = styled.div`
  align-items: end;
  column-gap: 14px;
  display: grid;
  grid-template-columns: ${ROW_COLUMNS};
  padding: 0 10px 8px;

  h3 {
    align-items: baseline;
    color: ${palette.text};
    display: flex;
    font-size: 14px;
    font-weight: 700;
    gap: 8px;
    letter-spacing: -0.005em;
    margin: 0;
    min-width: 0;
  }

  h3 > span {
    flex-shrink: 0;
    white-space: nowrap;
  }

  h3 small {
    color: ${palette.muted};
    font-size: 12px;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  @container (max-width: ${NARROW}) {
    column-gap: 8px;
    grid-template-columns: ${ROW_COLUMNS_NARROW};
    padding: 0 6px 8px;

    h3 small {
      display: none;
    }
  }
`;

export const Status = styled.p<{$tone: 'error' | 'info' | 'success' | 'warning'}>`
  align-items: flex-start;
  color: ${({$tone}) => {
    if ($tone === 'error') return palette.emberDeep;
    if ($tone === 'success') return '#2a6248';
    if ($tone === 'warning') return palette.goldDeep;
    return palette.muted;
  }};
  display: flex;
  font-size: 12.5px;
  font-weight: ${({$tone}) => ($tone === 'info' ? 500 : 650)};
  gap: 7px;
  line-height: 1.5;
  margin: 0;
  min-height: 38px;

  > svg {
    flex-shrink: 0;
    margin-top: 2px;
  }
`;

export const Stepper = styled.div<{$invalid?: boolean}>`
  align-items: stretch;
  background: ${palette.white};
  border: 1px solid ${({$invalid}) => ($invalid ? '#e8b4a6' : palette.line)};
  border-radius: 11px;
  display: flex;
  overflow: hidden;
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease;

  &:focus-within {
    border-color: ${palette.gold};
    box-shadow: ${shadows.focus};
  }

  button {
    align-items: center;
    background: #f8f5ec;
    border: 0;
    color: ${palette.text};
    cursor: pointer;
    display: inline-flex;
    flex-shrink: 0;
    justify-content: center;
    width: 44px;
  }

  button:hover:enabled {
    background: #efe9d9;
  }

  button:focus-visible {
    box-shadow: inset ${shadows.focus};
    outline: none;
  }

  button:disabled {
    color: ${palette.faint};
    cursor: not-allowed;
  }

  input {
    appearance: textfield;
    background: none;
    border: 0;
    border-left: 1px solid ${palette.lineSoft};
    border-right: 1px solid ${palette.lineSoft};
    color: ${palette.text};
    flex: 1;
    font: inherit;
    font-feature-settings: 'tnum';
    font-size: 16px;
    font-weight: 700;
    min-height: 44px;
    min-width: 0;
    outline: none;
    padding: 0 10px;
    text-align: center;
  }

  input::placeholder {
    color: ${palette.faint};
    font-size: 13px;
    font-weight: 500;
  }

  input::-webkit-inner-spin-button,
  input::-webkit-outer-spin-button {
    appearance: none;
    margin: 0;
  }
`;

export const Store = styled.section<{$place: Place}>`
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 16px;
  box-shadow: inset 0 3px 0 ${({$place}) => PLACE_COLORS[$place].fill};
  display: grid;
  gap: 10px;
  min-width: 0;
  padding: 15px 16px 14px;
`;

export const StoreCount = styled.p`
  align-items: baseline;
  color: ${palette.muted};
  display: flex;
  flex-wrap: wrap;
  font-feature-settings: 'tnum';
  font-size: 12.5px;
  font-weight: 600;
  gap: 2px 10px;
  justify-content: space-between;
  margin: 2px 0 -4px;

  strong {
    color: ${palette.text};
    font-size: 22px;
    font-weight: 750;
    letter-spacing: -0.02em;
  }
`;

export const StoreHead = styled.div`
  align-items: center;
  display: grid;
  gap: 11px;
  grid-template-columns: auto minmax(0, 1fr);

  h3 {
    color: ${palette.text};
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.25;
    margin: 0 0 2px;
  }
`;

export const StoreIcon = styled.span<{$place: Place}>`
  align-items: center;
  background: ${({$place}) => PLACE_COLORS[$place].wash};
  border: 1px solid ${({$place}) => PLACE_COLORS[$place].line};
  border-radius: 12px;
  display: inline-flex;
  flex-shrink: 0;
  height: 46px;
  justify-content: center;
  width: 46px;
`;

export const StoreNote = styled.p<{$tone?: 'alert' | 'plain'}>`
  align-items: center;
  border-top: 1px solid ${palette.lineSoft};
  color: ${({$tone}) => ($tone === 'alert' ? palette.emberDeep : palette.muted)};
  display: flex;
  font-size: 12.5px;
  font-weight: ${({$tone}) => ($tone === 'alert' ? 650 : 500)};
  gap: 7px;
  line-height: 1.45;
  margin: 2px 0 0;
  padding-top: 9px;

  svg {
    flex-shrink: 0;
  }
`;

export const StoreLocked = styled.div`
  color: ${palette.muted};
  display: grid;
  font-size: 13px;
  gap: 8px;
  line-height: 1.5;
`;

// One column on a phone. In between, the player's pack spans the top and the country's warehouse and silo share the
// row below it. Once there is room, all three stand side by side.
export const Stores = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: minmax(0, 1fr);
  margin-top: 16px;

  @container (min-width: 560px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));

    > :first-child:nth-last-child(3) {
      grid-column: 1 / -1;
    }
  }

  @container (min-width: 900px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));

    > :first-child:nth-last-child(3) {
      grid-column: auto;
    }
  }
`;

export const Swatch = styled.i<{$full?: boolean; $part: 'available' | 'free' | 'listed' | 'reserved'; $place: Place}>`
  background: ${({$full, $part, $place}) => ($part === 'free' ? '#ece6d6' : partBackground($place, $part, $full))};
  border-radius: 3px;
  box-shadow: inset 0 0 0 1px rgba(28, 43, 37, 0.08);
  display: inline-block;
  flex-shrink: 0;
  height: 10px;
  width: 10px;
`;

export const TextButton = styled.button`
  align-items: center;
  background: none;
  border: 0;
  border-radius: 6px;
  color: ${palette.moss};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 13px;
  font-weight: 650;
  gap: 5px;
  padding: 2px 0;

  &:hover {
    color: ${palette.forest};
    text-decoration: underline;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const TextButtons = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px 18px;
`;
