import styled, {css} from 'styled-components';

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

// A likely loss of goods: amber, darker than a passing warning so it holds 4.5:1 on its own wash
const LOSS = {line: '#efdcae', text: '#7a5210'};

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

export const Building = styled.li`
  align-items: center;
  background: ${palette.paper};
  border: 1px solid ${palette.lineSoft};
  border-radius: 12px;
  color: ${palette.text};
  display: flex;
  font-size: 13px;
  font-weight: 650;
  gap: 8px;
  min-width: 0;
  padding: 7px 12px 7px 8px;

  span {
    color: ${palette.muted};
    font-feature-settings: 'tnum';
    font-weight: 700;
  }
`;

export const Buildings = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  list-style: none;
  margin: 16px 0 0;
  padding: 0;
`;

export const BuildingsCard = styled.div`
  align-items: center;
  display: grid;
  gap: 16px 24px;
  grid-template-columns: minmax(0, 1fr) auto;

  @media (max-width: 640px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Composer = styled.div`
  align-items: start;
  display: grid;
  gap: 18px;
  grid-template-columns: repeat(auto-fit, minmax(min(400px, 100%), 1fr));
  min-width: 0;
`;

export const Confirm = styled.div`
  align-items: center;
  animation: ${fadeUp} 0.25s ${easing.out} both;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;

  > span {
    color: ${palette.muted};
    font-size: 12.5px;
    font-weight: 600;
  }

  ${still};
`;

// The price of finishing a building at once, opened under the job it belongs to. It takes the whole width of the
// job's row in the list and of the card of the job under way.
export const Finish = styled.section`
  animation: ${fadeUp} 0.25s ${easing.out} both;
  background: ${palette.paper};
  border: 1px solid ${palette.line};
  border-radius: 14px;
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

// What the price pays for: a line for each part with its minutes and its TNB, and the sum on the last line. On a
// phone the minutes go under the name of the part, so the name keeps the width of the line.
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

  ${still};
`;

export const Ingredient = styled.li<{$short: boolean}>`
  align-items: center;
  background: ${({$short}) => ($short ? palette.emberWash : palette.white)};
  border: 1px solid ${({$short}) => ($short ? '#f3cdc2' : palette.lineSoft)};
  border-radius: 12px;
  display: flex;
  gap: 10px;
  min-width: 0;
  padding: 8px 12px 8px 9px;

  div {
    flex: 1;
    min-width: 0;
  }

  strong {
    color: ${palette.text};
    display: block;
    font-size: 13px;
    font-weight: 650;
    line-height: 1.3;
  }

  small {
    color: ${({$short}) => ($short ? palette.emberDeep : palette.muted)};
    display: block;
    font-size: 11.5px;
    font-weight: 600;
    line-height: 1.35;
  }

  > span {
    color: ${({$short}) => ($short ? palette.emberDeep : palette.text)};
    font-feature-settings: 'tnum';
    font-size: 15px;
    font-weight: 750;
    letter-spacing: -0.02em;
    white-space: nowrap;
  }
`;

export const Ingredients = styled.ul`
  display: grid;
  gap: 6px;
  grid-template-columns: repeat(auto-fit, minmax(min(180px, 100%), 1fr));
  list-style: none;
  margin: 0;
  padding: 0;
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

export const Ledger = styled.dl<{$columns?: number}>`
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid ${LOSS.line};
  border-radius: 10px;
  display: grid;
  grid-template-columns: repeat(${({$columns = 3}) => $columns}, minmax(0, 1fr));
  margin: 0;

  > div {
    min-width: 0;
    padding: 7px 9px 8px;
  }

  > div + div {
    border-left: 1px solid ${LOSS.line};
  }

  dt {
    color: ${palette.muted};
    font-size: 11px;
    font-weight: 650;
    line-height: 1.35;
    white-space: nowrap;
  }

  dd {
    color: ${palette.text};
    font-feature-settings: 'tnum';
    font-size: 15px;
    font-weight: 750;
    letter-spacing: -0.02em;
    line-height: 1.3;
    margin: 2px 0 0;
  }

  dd small {
    color: ${palette.muted};
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0;
    white-space: nowrap;
  }

  /* Four figures do not fit side by side in a narrow panel: two rows of two */
  ${({$columns = 3}) =>
    $columns > 3 &&
    css`
      @container tribes-loss (max-width: 320px) {
        grid-template-columns: repeat(2, minmax(0, 1fr));

        > div:nth-child(odd) {
          border-left: 0;
        }

        > div:nth-child(n + 3) {
          border-top: 1px solid ${LOSS.line};
        }
      }
    `}
`;
export const LedgerLoss = styled.div`
  dd {
    color: ${palette.emberDeep};
  }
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
// A delivery that will not all fit: what would be lost and the ways to avoid it
export const Loss = styled.div`
  background: ${palette.goldWash};
  border: 1px solid ${LOSS.line};
  border-radius: 12px;
  container: tribes-loss / inline-size;
  display: grid;
  gap: 10px;
  padding: 12px;
`;
export const LossFoot = styled.p`
  color: ${palette.muted};
  font-size: 12px;
  font-weight: 500;
  line-height: 1.45;
  margin: 0;
`;
export const LossHead = styled.div`
  align-items: flex-start;
  display: flex;
  gap: 8px;

  svg {
    color: ${LOSS.text};
    flex-shrink: 0;
    margin-top: 2px;
  }

  div {
    min-width: 0;
  }

  strong {
    color: ${LOSS.text};
    display: block;
    font-size: 14px;
    font-weight: 750;
    letter-spacing: -0.01em;
    line-height: 1.35;
  }

  span {
    color: ${palette.text};
    display: block;
    font-size: 12.5px;
    font-weight: 500;
    line-height: 1.45;
    margin-top: 1px;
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

export const PlotCell = styled.rect<{$chosen: boolean; $open: boolean; $sea: boolean}>`
  cursor: ${({$open}) => ($open ? 'pointer' : 'default')};
  fill: ${({$open, $sea}) => {
    if (!$open) return $sea ? '#e3edf1' : '#ebe5d6';
    return $sea ? palette.sky : palette.leaf;
  }};
  stroke: ${({$chosen}) => ($chosen ? palette.ink : 'transparent')};
  stroke-width: 0.12;
  transition:
    fill 0.2s ease,
    opacity 0.2s ease;

  ${({$chosen}) =>
    $chosen &&
    css`
      fill: ${palette.gold};
    `}

  ${({$chosen, $open}) =>
    $open &&
    !$chosen &&
    css`
      &:hover {
        opacity: 0.72;
      }
    `}

  ${still};
`;

export const Next = styled.li`
  align-items: center;
  border-top: 1px solid ${palette.lineSoft};
  display: flex;
  flex-wrap: wrap;
  gap: 10px 12px;
  padding: 12px 0;

  &:last-child {
    padding-bottom: 2px;
  }
`;

export const NextActions = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: flex-end;
  margin-left: auto;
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

export const NextList = styled.ol`
  list-style: none;
  margin: 0;
  padding: 0;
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

export const Options = styled.div`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fill, minmax(88px, 1fr));
`;

// Where goods come from or go to: the player's own pack or the country's storage, each with what matters about it now
export const Place = styled.label`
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
    color: ${palette.muted};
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

export const QueueFigure = styled.div`
  text-align: right;

  strong {
    color: ${palette.text};
    display: block;
    font-feature-settings: 'tnum';
    font-size: 22px;
    font-weight: 750;
    letter-spacing: -0.03em;
    line-height: 1.15;
  }

  span {
    color: ${palette.muted};
    font-size: 12px;
    font-weight: 600;
  }
`;

export const QueueHead = styled.div`
  align-items: flex-end;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  justify-content: space-between;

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

export const QueueSide = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  justify-content: flex-end;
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
export const Remedies = styled.div`
  display: grid;
  gap: 6px;
  grid-template-columns: repeat(auto-fit, minmax(min(170px, 100%), 1fr));
`;
// One way out of a loss. Choosing it changes the form, so the player sees what will be queued before queueing it.
export const Remedy = styled.button`
  align-items: center;
  background: ${palette.white};
  border: 1px solid ${LOSS.line};
  border-radius: 10px;
  color: ${palette.text};
  cursor: pointer;
  display: flex;
  font: inherit;
  gap: 9px;
  min-width: 0;
  padding: 8px 8px 8px 10px;
  text-align: left;
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease;

  > svg {
    color: ${palette.moss};
    flex-shrink: 0;
  }

  > svg:last-child {
    color: ${palette.faint};
  }

  > span {
    flex: 1;
    min-width: 0;
  }

  b {
    display: block;
    font-size: 13px;
    font-weight: 650;
    line-height: 1.3;
  }

  small {
    color: #2a6248;
    display: block;
    font-feature-settings: 'tnum';
    font-size: 11.5px;
    font-weight: 600;
    line-height: 1.35;
  }

  &:hover {
    border-color: ${palette.moss};
    box-shadow: 0 1px 2px rgba(28, 43, 37, 0.08);
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  ${still};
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

// What the work will make and when, kept in one place that is always there so nothing jumps as choices change
export const Summary = styled.div`
  background: ${palette.paper};
  border: 1px dashed ${palette.line};
  border-radius: 14px;
  display: grid;
  gap: 10px;
  padding: 12px 14px;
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

export const Where = styled.div`
  display: grid;
  gap: 8px;
`;
