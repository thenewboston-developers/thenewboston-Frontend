import styled, {css} from 'styled-components';

import {Banner, Segmented, Spinner} from '../Styles';
import {easing, fadeIn, fonts, palette, shadows, stagger} from '../theme';

export * from '../Styles';

export type RowMode = 'log' | 'manage' | 'supply' | 'trade' | 'view';

// A listing row and the row of column titles share one grid, so every number sits under its title. The item's name and
// its seller stack on the left, and every number, the quantity field and the button share the middle of the row, so
// the eye runs straight across from the price to the cost. On the list of requests, what the player holds of the item
// follows its name. Below 560px of sheet width the cells fold into short lines beside the quantity field, and the
// seller takes the full last line. A listing of one's own keeps the item's whole line and puts the cancel button
// beneath its price.
//
// A trade in the log reads across: the goods and their price each, the buyer, the seller, then the total and the time.
// On a narrow sheet the buyer and the seller each take a line of their own under the goods.
const LAYOUTS: Record<RowMode, {narrow: [string, string]; wide: [string, string]}> = {
  log: {
    narrow: [`'icon name total' 'icon each time' 'icon buyer buyer' 'icon seller seller'`, '38px minmax(0, 1fr) auto'],
    wide: [
      `'icon name buyer seller total' 'icon each buyer seller time'`,
      '40px minmax(0, 1fr) minmax(0, 1.1fr) minmax(0, 1.1fr) 92px',
    ],
  },
  manage: {
    narrow: [
      `'icon name name price' 'icon stock held action' 'icon seller seller action'`,
      '38px auto minmax(0, 1fr) auto',
    ],
    wide: [
      `'icon name price stock held action' 'icon seller price stock held action'`,
      '40px minmax(0, 1fr) 72px 56px 120px 96px',
    ],
  },
  supply: {
    narrow: [
      `'icon name name price amount' 'icon stock have have amount' 'icon seller seller seller seller'`,
      '38px auto minmax(0, 1fr) auto 84px',
    ],
    wide: [
      `'icon name have price stock amount cost' 'icon seller seller price stock amount cost'`,
      '40px auto minmax(0, 1fr) 72px 68px 80px 82px',
    ],
  },
  trade: {
    narrow: [
      `'icon name name price amount' 'icon stock stock stock amount' 'icon seller seller seller seller'`,
      '38px auto minmax(0, 1fr) auto 84px',
    ],
    wide: [
      `'icon name price stock amount cost' 'icon seller price stock amount cost'`,
      '40px minmax(0, 1fr) 72px 68px 80px 82px',
    ],
  },
  view: {
    narrow: [
      `'icon name name price' 'icon stock stock stock' 'icon seller seller seller'`,
      '38px auto minmax(0, 1fr) auto',
    ],
    wide: [`'icon name price stock' 'icon seller price stock'`, '40px minmax(0, 1fr) 84px 110px'],
  },
};

// A wide row is as tall as one with a quantity field in it, whatever it holds, so the list keeps one rhythm
const ROW_HEIGHT = 63;

// The dot between two parts of a seller's line, with the space on each side of it
const SEPARATOR = 11;

const grid = css<{$mode: RowMode}>`
  column-gap: 10px;
  display: grid;
  grid-template-areas: ${({$mode}) => LAYOUTS[$mode].wide[0]};
  grid-template-columns: ${({$mode}) => LAYOUTS[$mode].wide[1]};

  @container market (max-width: 560px) {
    column-gap: 9px;
    grid-template-areas: ${({$mode}) => LAYOUTS[$mode].narrow[0]};
    grid-template-columns: ${({$mode}) => LAYOUTS[$mode].narrow[1]};
  }
`;

const numbers = css`
  font-feature-settings: 'tnum';
  font-variant-numeric: tabular-nums;
`;

const quietButton = css`
  background: none;
  border: 0;
  border-radius: 6px;
  color: ${palette.moss};
  cursor: pointer;
  font: inherit;
  font-weight: 700;
  padding: 0;
  text-decoration: underline;
  text-underline-offset: 2px;

  &:hover:enabled {
    color: ${palette.forest};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const Action = styled.div`
  align-items: center;
  align-self: center;
  display: flex;
  grid-area: action;
  justify-content: flex-end;
  min-width: 0;
`;

export const Amount = styled.div`
  align-self: center;
  grid-area: amount;
  min-width: 0;

  input {
    ${numbers};
    min-height: 38px;
    padding: 7px 10px;
    text-align: right;
  }

  /* The steppers take room a long amount needs, and typing is quicker than clicking them */
  input::-webkit-inner-spin-button,
  input::-webkit-outer-spin-button {
    appearance: none;
    margin: 0;
  }

  input[type='number'] {
    appearance: textfield;
  }
`;

export const Balances = styled.p`
  align-items: center;
  color: ${palette.muted};
  display: flex;
  flex-wrap: wrap;
  font-size: 12.5px;
  font-weight: 500;
  gap: 4px 14px;
  line-height: 1.4;
  margin: 0;

  > span {
    align-items: center;
    display: inline-flex;
    gap: 6px;
    white-space: nowrap;
  }

  strong {
    ${numbers};
    color: ${palette.text};
    font-weight: 700;
  }
`;

// The order button's own spinner takes the button's text color
export const Busy = styled(Spinner)`
  color: inherit;
`;

// A notice with something to do about it: the button sits beside the words, or under them when space runs out
export const Callout = styled(Banner)`
  align-items: center;
  flex-wrap: wrap;

  > div {
    flex: 1 1 220px;
  }
`;

export const Chip = styled.label`
  cursor: pointer;
  flex-shrink: 0;
  position: relative;

  input {
    cursor: pointer;
    height: 100%;
    inset: 0;
    margin: 0;
    opacity: 0;
    position: absolute;
    width: 100%;
  }

  span {
    align-items: center;
    background: ${palette.white};
    border: 1px solid ${palette.line};
    border-radius: 999px;
    color: ${palette.muted};
    display: inline-flex;
    font-size: 12.5px;
    font-weight: 650;
    gap: 6px;
    line-height: 1;
    padding: 7px 12px;
    transition:
      background 0.15s ease,
      border-color 0.15s ease,
      color 0.15s ease;
    white-space: nowrap;
  }

  &:hover input:not(:checked) + span {
    border-color: #cfc6ae;
    color: ${palette.text};
  }

  input:checked + span {
    background: ${palette.forest};
    border-color: ${palette.forest};
    color: ${palette.white};
  }

  input:focus-visible + span {
    box-shadow: ${shadows.focus};
  }

  @media (prefers-reduced-motion: reduce) {
    span {
      transition: none;
    }
  }
`;

// One line of categories. On a narrow sheet it scrolls sideways instead of wrapping onto more lines.
export const Chips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;

  @container market (max-width: 560px) {
    flex-wrap: nowrap;
    margin: 0 -16px;
    overflow-x: auto;
    padding: 2px 16px;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }
  }
`;

export const ColumnTitles = styled.div<{$mode: RowMode}>`
  ${grid};
  border-bottom: 1px solid ${palette.line};
  color: ${palette.faint};
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 10px 22px 8px;
  text-transform: uppercase;

  span {
    text-align: right;
  }

  span:first-child {
    grid-column: icon-start / price-start;
    text-align: left;
  }

  @container market (max-width: 560px) {
    display: none;
  }
`;

export const Cost = styled.div<{$empty?: boolean}>`
  ${numbers};
  align-self: center;
  color: ${({$empty}) => ($empty ? palette.faint : palette.text)};
  font-size: 13.5px;
  font-weight: 650;
  grid-area: cost;
  min-width: 0;
  text-align: right;
  white-space: nowrap;

  @container market (max-width: 560px) {
    display: none;
  }
`;

// A second line inside a row: the question before a listing is cancelled
export const Detail = styled.div<{$tone?: 'ember'}>`
  align-items: center;
  animation: ${fadeIn} 0.2s ${easing.out} both;
  background: ${({$tone}) => ($tone === 'ember' ? palette.emberWash : '#faf7ee')};
  border: 1px solid ${({$tone}) => ($tone === 'ember' ? '#f3cdc2' : palette.line)};
  border-radius: 12px;
  color: ${palette.text};
  display: flex;
  flex-wrap: wrap;
  font-size: 12.5px;
  gap: 8px 12px;
  grid-column: 2 / -1;
  justify-content: space-between;
  line-height: 1.45;
  margin-top: 10px;
  padding: 10px 12px;

  > p {
    flex: 1 1 220px;
    margin: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const DetailActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

export const Empty = styled.div`
  padding: 8px 22px 18px;

  button {
    margin-top: 10px;
  }

  @container market (max-width: 560px) {
    padding: 8px 16px 14px;
  }
`;

// What a listed weapon does and, for its own country, where it stands, after the weapon's name. It drops below the
// name when the line is too narrow for both.
export const Facts = styled.span`
  ${numbers};
  color: ${palette.muted};
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0;
  min-width: 0;
`;

// What the player holds of the goods a request asks for, on the item's own line. Its line height sets its words on
// the same baseline as the name beside it.
export const Have = styled.div`
  ${numbers};
  align-self: end;
  color: ${palette.muted};
  font-size: 12px;
  font-weight: 500;
  grid-area: have;
  line-height: 1.4;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  @container market (max-width: 560px) {
    align-self: center;
    line-height: 1.45;
    overflow: visible;

    /* The dot sits midway between this and the quantity before it */
    &::before {
      content: '·';
      margin: 0 5px 0 -4px;
    }
  }
`;

export const Head = styled.div`
  display: grid;
  gap: 14px;
  padding: 22px 22px 16px;

  h2 {
    font-family: ${fonts.display};
    font-size: 24px;
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.15;
    margin: 0;
  }

  @container market (max-width: 560px) {
    gap: 12px;
    padding: 18px 16px 14px;

    h2 {
      font-size: 21px;
    }
  }
`;

export const HeadTop = styled.div`
  align-items: flex-start;
  display: flex;
  gap: 12px;
  justify-content: space-between;

  p {
    margin-bottom: 6px;
  }

  > button {
    flex-shrink: 0;
  }
`;

export const Held = styled.div`
  ${numbers};
  align-self: center;
  color: ${palette.muted};
  font-size: 12.5px;
  font-weight: 500;
  grid-area: held;
  line-height: 1.35;
  min-width: 0;
  text-align: right;

  strong {
    color: ${palette.text};
    font-weight: 650;
  }

  @container market (max-width: 560px) {
    font-size: 12px;
    text-align: left;

    /* The dot sits midway between this and the quantity before it */
    &::before {
      content: '·';
      margin: 0 5px 0 -4px;
    }
  }
`;

// The drawing has no frame around it. Its column is a little wider than it is, so a drawing that reaches the edge of
// its square still stands clear of the name.
export const Icon = styled.div`
  align-self: center;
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

export const Kind = styled.span<{$buying?: boolean}>`
  background: ${({$buying}) => ($buying ? palette.skyWash : '#e8f2e6')};
  border-radius: 999px;
  color: ${({$buying}) => ($buying ? '#24678c' : '#2a6248')};
  flex-shrink: 0;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.04em;
  line-height: 1;
  padding: 4px 7px;
  text-transform: uppercase;
`;

export const List = styled.div`
  min-width: 0;
`;

// A listing form in its dialog: room to breathe around the fields, and a scroll of its own on a short screen
export const ListingBody = styled.div`
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 18px 22px 22px;

  > form:first-child {
    margin-top: 0;
  }

  @media (max-width: 560px) {
    padding: 14px 16px 18px;
  }
`;

// The mark at the head of a listing dialog
export const ListingMark = styled.span`
  align-items: center;
  background: ${palette.goldWash};
  border-radius: 12px;
  color: ${palette.goldDeep};
  display: flex;
  flex-shrink: 0;
  height: 40px;
  justify-content: center;
  width: 40px;
`;

export const Listing = styled.li<{$mode: RowMode; $selected?: boolean}>`
  ${grid};
  align-content: center;
  background: ${({$selected}) => ($selected ? '#fdf6e3' : 'transparent')};
  border-bottom: 1px solid ${palette.lineSoft};
  box-shadow: ${({$selected}) => ($selected ? `inset 3px 0 0 ${palette.gold}` : 'none')};
  min-height: ${ROW_HEIGHT}px;
  padding: 10px 22px;
  row-gap: 1px;
  transition:
    background 0.15s ease,
    box-shadow 0.15s ease;

  &:last-child {
    border-bottom: 0;
  }

  &:hover {
    background: ${({$selected}) => ($selected ? '#fcf2da' : '#fdfbf5')};
  }

  @container market (max-width: 560px) {
    min-height: 0;
    padding: 10px 16px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// Under the last trade shown: the way to older ones
export const LogFoot = styled.div`
  border-top: 1px solid ${palette.lineSoft};
  display: flex;
  justify-content: center;
  padding: 14px 22px 18px;

  @container market (max-width: 560px) {
    padding: 12px 16px 14px;
  }
`;

// Over the log: how many trades the tournament has had and the TNB they moved
export const LogSummary = styled.div`
  align-items: baseline;
  border-bottom: 1px solid ${palette.line};
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  justify-content: space-between;
  padding: 12px 22px;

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

  small {
    color: ${palette.faint};
    font-size: 12px;
  }

  @container market (max-width: 560px) {
    padding: 10px 16px;
  }
`;

// While the log is first read, or when it could not be
export const LogWait = styled.div`
  align-items: center;
  color: ${palette.muted};
  display: flex;
  flex-wrap: wrap;
  font-size: 13px;
  gap: 10px;
  justify-content: center;
  padding: 32px 22px;
`;

export const Name = styled.div`
  align-items: center;
  align-self: end;
  display: flex;
  flex-wrap: wrap;
  font-size: 14px;
  font-weight: 650;
  gap: 3px 8px;
  grid-area: name;
  letter-spacing: -0.005em;
  line-height: 1.3;
  min-width: 0;

  /* A badge that does not fit drops below the name, so a word only breaks when it is wider than the whole cell */
  > strong {
    font-weight: inherit;
    min-width: 0;
    overflow-wrap: break-word;
  }

  @container market (max-width: 560px) {
    align-self: baseline;
  }
`;

export const Notes = styled.ul`
  display: grid;
  gap: 12px;
  list-style: none;
  margin: 14px 0 0;
  padding: 0;

  li {
    color: ${palette.muted};
    display: grid;
    font-size: 13px;
    gap: 10px;
    grid-template-columns: 26px minmax(0, 1fr);
    line-height: 1.55;
  }

  li > svg {
    color: ${palette.moss};
    margin: 1px auto 0;
  }

  strong {
    color: ${palette.text};
    font-weight: 650;
  }
`;

// What the order comes to and where it is paid from, always in reach: it rides the bottom edge of the screen while
// the list is longer than the screen, and settles under the last listing once that comes into view.
export const OrderBar = styled.div`
  align-items: center;
  backdrop-filter: blur(10px);
  background: rgba(251, 249, 243, 0.96);
  border-radius: 0 0 17px 17px;
  border-top: 1px solid ${palette.line};
  bottom: 0;
  box-shadow: 0 -14px 26px -22px rgba(28, 43, 37, 0.55);
  display: grid;
  gap: 10px 20px;
  grid-template-columns: minmax(0, 1fr) auto auto;
  padding: 14px 22px;
  position: sticky;
  z-index: 5;

  > button {
    min-height: 44px;
    min-width: 132px;
  }

  @container market (max-width: 560px) {
    gap: 8px 12px;
    grid-template-columns: minmax(0, 1fr) auto;
    padding: 12px 16px;

    > button {
      min-width: 104px;
    }
  }
`;

// Runs as one line of text, so a long message wraps under its icon and a fix follows the words it answers
export const OrderNote = styled.p<{$tone?: 'done' | 'problem'}>`
  color: ${({$tone}) => {
    if ($tone === 'problem') return palette.emberDeep;
    return $tone === 'done' ? '#2a6248' : palette.muted;
  }};
  font-size: 12.5px;
  font-weight: ${({$tone}) => ($tone ? 650 : 500)};
  line-height: 1.45;
  margin: 0;
  min-height: 18px;

  > svg {
    margin-right: 5px;
    vertical-align: -2px;
  }

  button {
    ${quietButton};
    margin-left: 8px;
  }
`;

export const OrderSummary = styled.div`
  display: grid;
  gap: 3px;
  min-width: 0;

  > strong {
    align-items: baseline;
    display: flex;
    flex-wrap: wrap;
    font-size: 14px;
    font-weight: 700;
    gap: 2px 10px;
    letter-spacing: -0.005em;
  }

  > strong button {
    ${quietButton};
    font-size: 12.5px;
    font-weight: 650;
  }

  @container market (max-width: 560px) {
    > strong {
      column-gap: 7px;
      font-size: 13.5px;
    }
  }
`;

export const OrderTotal = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 120px;
  text-align: right;

  > span {
    color: ${palette.faint};
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  > strong {
    ${numbers};
    font-size: 22px;
    font-weight: 750;
    letter-spacing: -0.02em;
    line-height: 1.15;
  }

  @container market (max-width: 560px) {
    display: none;
  }
`;

// Takes the place of a quantity field where the player cannot trade, and says why
export const Own = styled.div`
  align-self: center;
  color: ${palette.faint};
  font-size: 12px;
  font-weight: 600;
  grid-column: amount-start / cost-end;
  grid-row: 1 / span 2;
  line-height: 1.35;
  min-width: 0;
  text-align: right;

  button {
    ${quietButton};
    font-size: 12px;
  }

  @container market (max-width: 560px) {
    grid-area: amount;
  }
`;

// The way into buying a weapon, which is given its spot before it is paid for. It takes the room of the quantity and
// the cost, as a weapon has neither to fill in.
export const Place = styled.div`
  align-self: center;
  grid-column: amount-start / cost-end;
  grid-row: 1 / span 2;
  min-width: 0;

  button {
    line-height: 1.2;
    width: 100%;
  }

  @container market (max-width: 560px) {
    grid-area: amount;

    button {
      gap: 5px;
      padding: 6px 8px;
    }

    svg {
      display: none;
    }
  }
`;

// The column title says "price" on a wide sheet; a narrow one has no titles, so the price says "each" itself
export const Price = styled.div`
  ${numbers};
  align-self: center;
  font-size: 13.5px;
  font-weight: 700;
  grid-area: price;
  text-align: right;
  white-space: nowrap;

  small {
    color: ${palette.muted};
    display: none;
    font-size: 12px;
    font-weight: 500;
  }

  @container market (max-width: 560px) {
    align-self: baseline;

    small {
      display: inline;
    }
  }
`;

export const PriceGuide = styled.p`
  color: ${palette.muted};
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  gap: 2px 12px;
  line-height: 1.5;
  margin: -4px 0 0;

  strong {
    ${numbers};
    color: ${palette.text};
    font-weight: 650;
  }
`;

// The way into the listing forms, under the case for posting one
export const PromptActions = styled.div`
  display: grid;
  gap: 8px;

  > button {
    min-height: 42px;
  }
`;

export const Quiet = styled.span`
  color: ${palette.faint};
  font-size: 12px;
  font-weight: 600;
  line-height: 1.35;
  text-align: right;

  @container market (max-width: 560px) {
    max-width: 96px;
  }
`;

// Why a player would post a listing of their own, one short line each
export const Reasons = styled.ul`
  display: grid;
  gap: 10px;
  list-style: none;
  margin: 0 0 18px;
  padding: 0;

  li {
    align-items: start;
    color: ${palette.muted};
    display: grid;
    font-size: 13px;
    gap: 10px;
    grid-template-columns: 28px minmax(0, 1fr);
    line-height: 1.5;
  }

  li > span:first-child {
    align-items: center;
    background: ${palette.sand};
    border-radius: 8px;
    color: ${palette.moss};
    display: flex;
    height: 28px;
    justify-content: center;
    margin-top: -3px;
    width: 28px;
  }

  strong {
    color: ${palette.text};
    font-weight: 650;
  }
`;

export const Rows = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const Search = styled.label`
  display: block;
  min-width: 0;
  position: relative;

  > svg {
    color: ${palette.faint};
    left: 12px;
    pointer-events: none;
    position: absolute;
    top: 50%;
    translate: 0 -50%;
  }

  input {
    appearance: none;
    background: ${palette.white};
    border: 1px solid ${palette.line};
    border-radius: 10px;
    color: ${palette.text};
    font: inherit;
    font-size: 14px;
    font-weight: 500;
    min-height: 40px;
    outline: none;
    padding: 8px 38px;
    transition:
      border-color 0.15s ease,
      box-shadow 0.15s ease;
    width: 100%;
  }

  input::placeholder {
    color: ${palette.faint};
    font-weight: 400;
  }

  input::-webkit-search-cancel-button {
    appearance: none;
  }

  input:hover {
    border-color: #cfc6ae;
  }

  input:focus-visible {
    border-color: ${palette.gold};
    box-shadow: ${shadows.focus};
  }

  button {
    align-items: center;
    background: none;
    border: 0;
    border-radius: 6px;
    color: ${palette.muted};
    cursor: pointer;
    display: flex;
    height: 28px;
    justify-content: center;
    padding: 0;
    position: absolute;
    right: 6px;
    top: 50%;
    translate: 0 -50%;
    width: 28px;
  }

  button:hover {
    background: ${palette.sand};
    color: ${palette.text};
  }

  button:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const Section = styled.section`
  & + & {
    border-top: 1px solid ${palette.line};
  }
`;

export const SectionHead = styled.div`
  align-items: baseline;
  background: #faf7ee;
  border-bottom: 1px solid ${palette.lineSoft};
  display: flex;
  flex-wrap: wrap;
  gap: 2px 12px;
  justify-content: space-between;
  padding: 9px 22px;

  h3 {
    align-items: center;
    color: ${palette.text};
    display: flex;
    font-size: 12px;
    font-weight: 750;
    gap: 7px;
    letter-spacing: 0.06em;
    margin: 0;
    text-transform: uppercase;
  }

  h3 small {
    ${numbers};
    color: ${palette.faint};
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0;
  }

  p {
    color: ${palette.muted};
    font-size: 12px;
    line-height: 1.45;
    margin: 0;
  }

  @container market (max-width: 560px) {
    padding: 9px 16px;
  }
`;

// Who is offering or asking, under the item's name
export const Seller = styled.div`
  align-items: flex-start;
  align-self: start;
  color: ${palette.muted};
  display: flex;
  font-size: 12px;
  font-weight: 500;
  gap: 6px;
  grid-area: seller;
  line-height: 1.45;
  min-width: 0;

  a {
    color: ${palette.text};
    font-weight: 600;
  }
`;

// The dot before a part of a seller's line, in the room the part leaves for it on its left
export const SellerDot = styled.span`
  left: 0;
  position: absolute;
  text-align: center;
  width: ${SEPARATOR}px;
`;

// The globe, flag or avatar before a seller. It stays beside the first line when the seller runs onto a second.
export const SellerMark = styled.span`
  align-items: center;
  color: ${palette.faint};
  display: flex;
  flex-shrink: 0;
  height: 1.45em;
`;

// One part of a seller's line: the country, the player, or who listed it. A part keeps to one line unless it is
// wider than the whole column, and then it wraps instead of being cut short.
export const SellerPart = styled.span`
  max-width: 100%;
  min-width: 0;
  overflow-wrap: anywhere;
  padding-left: ${SEPARATOR}px;
  position: relative;
`;

// A seller's line breaks between its parts when the column is too narrow for both. The line is pulled left by the
// room each part leaves for its dot and cut off just past the dot, so a part that starts a line shows none before it.
// The cut leaves the other three sides open for the focus ring of a link.
export const SellerText = styled.span`
  clip-path: inset(-4px -4px -4px ${SEPARATOR - 3}px);
  display: flex;
  flex-wrap: wrap;
  margin-left: -${SEPARATOR}px;
  min-width: 0;
`;

export const Sheet = styled.section`
  ${stagger};
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 18px;
  box-shadow: ${shadows.card};
  color: ${palette.text};
  container: market / inline-size;
  min-width: 0;
  position: relative;

  fieldset {
    border: 0;
    margin: 0;
    min-width: 0;
    padding: 0;
  }
`;

// "Buyer" or "Seller" before a side of a trade. A wide sheet says it in its column titles, so there it is only read
// out by a screen reader.
export const SideLabel = styled.span`
  clip: rect(0 0 0 0);
  height: 1px;
  overflow: hidden;
  position: absolute;
  white-space: nowrap;
  width: 1px;

  @container market (max-width: 560px) {
    clip: auto;
    color: ${palette.faint};
    flex-shrink: 0;
    font-size: 11px;
    font-weight: 700;
    height: auto;
    letter-spacing: 0.06em;
    line-height: 1.65;
    overflow: visible;
    position: static;
    text-transform: uppercase;
    width: 48px;
  }
`;

export const Sort = styled.label`
  align-items: center;
  color: ${palette.muted};
  display: flex;
  font-size: 12px;
  font-weight: 650;
  gap: 8px;
  white-space: nowrap;

  select {
    appearance: none;
    background: ${palette.white}
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23647069' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")
      no-repeat right 10px center;
    border: 1px solid ${palette.line};
    border-radius: 10px;
    color: ${palette.text};
    cursor: pointer;
    font: inherit;
    font-size: 13.5px;
    font-weight: 600;
    min-height: 40px;
    outline: none;
    padding: 8px 34px 8px 12px;
  }

  select:hover {
    border-color: #cfc6ae;
  }

  select:focus-visible {
    border-color: ${palette.gold};
    box-shadow: ${shadows.focus};
  }
`;

export const Stock = styled.div`
  ${numbers};
  align-self: center;
  color: ${palette.text};
  font-size: 13.5px;
  font-weight: 500;
  grid-area: stock;
  min-width: 0;
  text-align: right;

  em {
    display: none;
    font-style: normal;
  }

  @container market (max-width: 560px) {
    color: ${palette.muted};
    font-size: 12px;
    line-height: 1.45;
    text-align: left;
    white-space: nowrap;

    em {
      display: inline;
    }
  }
`;

// The total sits in its own column on a wide sheet; on a narrow one it leads the order's summary line instead
export const SummaryTotal = styled.span`
  ${numbers};
  display: none;
  font-size: 15px;
  font-weight: 750;
  letter-spacing: -0.01em;

  @container market (max-width: 560px) {
    display: inline;
  }
`;

export const TabCount = styled.b`
  ${numbers};
  background: rgba(28, 43, 37, 0.08);
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  min-width: 20px;
  padding: 4px 6px;
`;

export const Toolbar = styled.div`
  align-items: center;
  display: grid;
  gap: 10px 12px;
  grid-template-columns: minmax(0, 1fr) auto;

  @container market (max-width: 420px) {
    grid-template-columns: minmax(0, 1fr);

    label:last-child {
      justify-content: space-between;
    }

    label:last-child select {
      flex: 1;
    }
  }
`;

export const Total = styled.div`
  align-items: center;
  background: #faf7ee;
  border: 1px solid ${palette.line};
  border-radius: 12px;
  color: ${palette.muted};
  display: flex;
  font-size: 13px;
  font-weight: 600;
  justify-content: space-between;
  padding: 10px 12px;

  strong {
    ${numbers};
    color: ${palette.text};
    font-size: 15px;
    font-weight: 700;
  }
`;

// The price of each one, under the goods
export const TradeEach = styled.div`
  ${numbers};
  align-self: start;
  color: ${palette.muted};
  font-size: 12px;
  grid-area: each;
  line-height: 1.45;
  white-space: nowrap;
`;

// The buyer or the seller of a trade: a player, a country, or the opening market
export const TradeSide = styled.div<{$area: 'buyer' | 'seller'}>`
  align-items: flex-start;
  align-self: center;
  color: ${palette.muted};
  display: flex;
  font-size: 12.5px;
  font-weight: 500;
  gap: 6px;
  grid-area: ${({$area}) => $area};
  line-height: 1.45;
  min-width: 0;
  position: relative;

  a,
  strong {
    color: ${palette.text};
    font-weight: 650;
  }

  @container market (max-width: 560px) {
    align-self: start;
    margin-top: 4px;
  }
`;

export const TradeTime = styled.div`
  ${numbers};
  align-self: start;
  color: ${palette.faint};
  font-size: 12px;
  grid-area: time;
  line-height: 1.45;
  text-align: right;
  white-space: nowrap;
`;

export const TradeTitles = styled(ColumnTitles)`
  span {
    text-align: left;
  }

  span:first-child {
    grid-column: icon-start / buyer-start;
  }

  span:last-child {
    text-align: right;
  }
`;

export const TradeTotal = styled.div`
  ${numbers};
  align-self: end;
  font-size: 13.5px;
  font-weight: 700;
  grid-area: total;
  text-align: right;
  white-space: nowrap;
`;

export const Trading = styled.div`
  background: #faf7ee;
  border: 1px solid ${palette.line};
  border-radius: 14px;
  display: grid;
  gap: 10px 16px;
  grid-template-columns: minmax(0, 300px) minmax(0, 1fr);
  padding: 10px 12px;

  > div {
    align-items: center;
    flex-direction: row;
    gap: 10px;
  }

  > div > div {
    flex: 1;
  }

  ${Balances} {
    align-self: center;
  }

  @container market (max-width: 640px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

// On a phone the listing tabs size to their labels, so "My listings" keeps to one line beside the shorter ones
export const Views = styled(Segmented)`
  @container market (max-width: 560px) {
    label {
      flex: 1 1 auto;
    }

    label > span {
      padding-left: 7px;
      padding-right: 7px;
    }
  }

  /* Five tabs do not fit side by side with their counts on a phone, so each count drops under its tab's name */
  @container market (max-width: 440px) {
    label > span {
      flex-direction: column;
      gap: 3px;
      padding-left: 4px;
      padding-right: 4px;
    }
  }
`;
