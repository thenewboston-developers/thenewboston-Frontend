import styled, {css} from 'styled-components';

import {palette, shadows, stagger} from '../theme';

export * from '../Styles';

// The row of a listing and the row of column titles share one grid so the numbers line up under their titles. On a
// narrow sheet the same cells fold into two lines beside the quantity field: the name and the price, then how many
// are left and who is offering them.
const columns = css`
  column-gap: 12px;
  display: grid;
  grid-template-areas:
    'icon name price stock amount cost'
    'icon seller price stock amount cost';
  grid-template-columns: 34px minmax(0, 1fr) 68px var(--stock, 72px) 84px 82px;

  @container (max-width: 560px) {
    column-gap: 8px;
    grid-template-areas:
      'icon name name price amount'
      'icon stock seller seller amount';
    grid-template-columns: 34px auto minmax(0, 1fr) auto 80px;
  }
`;

// Sits on the same line as the account's title on a wide bar, and on a line of its own under a narrow one
export const AccountHint = styled.span`
  align-self: start;
  color: ${palette.faint};
  font-size: 12px;
  font-weight: 500;
  grid-column: 1;
  grid-row: 1;
  justify-self: end;
  line-height: 1.5;

  @media (max-width: 640px) {
    grid-column: 1 / -1;
    grid-row: auto;
    justify-self: start;
    margin-top: -4px;
  }
`;

export const Amount = styled.div`
  align-self: center;
  grid-area: amount;
  min-width: 0;

  input {
    font-feature-settings: 'tnum';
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

export const ColumnTitles = styled.div`
  ${columns};
  border-bottom: 1px solid ${palette.line};
  color: ${palette.faint};
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 0 22px 8px;
  text-transform: uppercase;

  span {
    text-align: right;
  }

  span:first-child {
    grid-column: 1 / 3;
    text-align: left;
  }

  @container (max-width: 560px) {
    display: none;
  }
`;

export const Cost = styled.div<{$empty?: boolean}>`
  align-self: center;
  color: ${({$empty}) => ($empty ? palette.faint : palette.text)};
  font-feature-settings: 'tnum';
  font-size: 13.5px;
  font-weight: 650;
  grid-area: cost;
  min-width: 0;
  text-align: right;

  @container (max-width: 560px) {
    display: none;
  }
`;

export const Filters = styled.div`
  align-items: flex-end;
  display: grid;
  gap: 12px;
  grid-template-columns: minmax(0, 1fr) minmax(150px, 200px);

  label span {
    white-space: nowrap;
  }

  @media (max-width: 700px) {
    grid-template-columns: minmax(0, 1fr);
  }

  @media (max-width: 420px) {
    label span {
      font-size: 12px;
      gap: 4px;
      padding-left: 4px;
      padding-right: 4px;
    }
  }
`;

export const Icon = styled.div`
  align-items: center;
  align-self: center;
  background: #faf7ee;
  border: 1px solid ${palette.line};
  border-radius: 10px;
  display: flex;
  grid-area: icon;
  height: 34px;
  justify-content: center;
  width: 34px;

  @container (max-width: 560px) {
    align-self: start;
    margin-top: 1px;
  }
`;

export const Manage = styled.div`
  align-self: center;
  grid-column: amount-start / cost-end;
  grid-row: 1 / span 2;
  justify-self: end;

  @container (max-width: 560px) {
    grid-area: amount;
  }
`;

export const Name = styled.strong`
  align-self: end;
  font-size: 14px;
  font-weight: 650;
  grid-area: name;
  letter-spacing: -0.005em;
  line-height: 1.3;
  min-width: 0;

  @container (max-width: 560px) {
    align-self: baseline;
  }
`;

export const Offer = styled.li`
  ${columns};
  border-bottom: 1px solid ${palette.lineSoft};
  padding: 9px 22px;
  transition: background 0.15s ease;

  &:last-child {
    border-bottom: 0;
  }

  &:focus-within,
  &:hover {
    background: #fdfbf5;
  }

  @container (max-width: 560px) {
    padding: 9px 16px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const Offers = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

// What an order comes to and where it is paid from, always in reach: it rides the bottom edge of the screen while
// the list is longer than the screen, and settles under the last listing once that comes into view.
export const OrderBar = styled.div`
  align-items: end;
  background: ${palette.paper};
  border-radius: 0 0 17px 17px;
  border-top: 1px solid ${palette.line};
  bottom: 0;
  box-shadow: 0 -12px 24px -20px rgba(28, 43, 37, 0.45);
  display: grid;
  gap: 10px 18px;
  grid-template-columns: minmax(0, 1fr) auto auto;
  padding: 14px 22px 16px;
  position: sticky;
  z-index: 5;

  > button {
    grid-column: 3;
    grid-row: 1;
    min-height: 42px;
    min-width: 120px;
  }

  @media (max-width: 640px) {
    gap: 10px 14px;
    grid-template-columns: minmax(0, 1fr) auto;
    padding: 12px 16px;

    > button {
      grid-column: auto;
      grid-row: auto;
      min-width: 104px;
    }
  }
`;

export const OrderFrom = styled.div`
  grid-column: 1;
  grid-row: 1;
  min-width: 0;

  @media (max-width: 640px) {
    grid-column: 1 / -1;
    grid-row: auto;

    /* The title moves beside the two accounts so the bar stays short on a phone */
    > div {
      align-items: center;
      flex-direction: row;
      gap: 10px;
    }

    > div > div {
      flex: 1;
    }
  }
`;

export const OrderNote = styled.small<{$short?: boolean}>`
  align-items: center;
  color: ${({$short}) => ($short ? palette.emberDeep : palette.muted)};
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  font-weight: ${({$short}) => ($short ? 650 : 500)};
  gap: 2px 8px;
  line-height: 1.4;
  min-height: 17px;

  button {
    background: none;
    border: 0;
    border-radius: 4px;
    color: ${palette.moss};
    cursor: pointer;
    font: inherit;
    font-weight: 700;
    padding: 0;
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  button:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const OrderTotal = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1px;
  grid-column: 2;
  grid-row: 1;
  min-width: 150px;

  > span {
    color: ${palette.faint};
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  strong {
    font-feature-settings: 'tnum';
    font-size: 20px;
    font-weight: 750;
    letter-spacing: -0.02em;
    line-height: 1.2;
  }

  @media (max-width: 640px) {
    align-items: baseline;
    flex-direction: row;
    flex-wrap: wrap;
    gap: 0 8px;
    grid-column: auto;
    grid-row: auto;
    min-width: 0;

    small {
      flex-basis: 100%;
    }
  }
`;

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

  @container (max-width: 560px) {
    grid-area: amount;
  }
`;

export const Price = styled.div`
  align-self: center;
  font-feature-settings: 'tnum';
  font-size: 13.5px;
  font-weight: 650;
  grid-area: price;
  text-align: right;
  white-space: nowrap;

  small {
    display: none;
  }

  @container (max-width: 560px) {
    align-self: baseline;

    small {
      color: ${palette.muted};
      display: inline;
      font-size: 12px;
      font-weight: 500;
    }
  }
`;

// Who is offering the goods. On a wide sheet it sits under the item's name. On a narrow one it follows how many
// are left, except in a request, which says how much of the item the player has there: its buyer takes a third line.
export const Seller = styled.small`
  align-items: center;
  align-self: start;
  color: ${palette.muted};
  display: flex;
  font-size: 12px;
  font-weight: 500;
  gap: 5px;
  grid-area: seller;
  line-height: 1.4;
  min-width: 0;

  > span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  @container (max-width: 560px) {
    grid-column: var(--seller-column, seller);
    grid-row: var(--seller-row, 2);

    &::before {
      content: var(--seller-mark, '·');
    }
  }
`;

export const Sheet = styled.section`
  ${stagger};
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 18px;
  box-shadow: ${shadows.card};
  color: ${palette.text};
  min-width: 0;
  position: relative;

  h2 {
    font-size: 18px;
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.25;
    margin: 0 0 6px;
  }

  fieldset {
    border: 0;
    margin: 0;
    min-width: 0;
    padding: 0;
  }
`;

export const SheetEmpty = styled.div`
  padding: 6px 22px 16px;

  @media (max-width: 640px) {
    padding: 6px 16px 12px;
  }
`;

export const SheetHead = styled.div`
  padding: 22px 22px 16px;

  @media (max-width: 640px) {
    padding: 18px 16px 14px;
  }
`;

// A request also says how much of the item the player has, which needs a wider column than a plain count
export const SheetList = styled.div<{$roomy?: boolean}>`
  --stock: ${({$roomy}) => ($roomy ? '96px' : '72px')};
  container-type: inline-size;

  ${({$roomy}) =>
    $roomy &&
    css`
      --seller-column: 2 / 5;
      --seller-mark: none;
      --seller-row: 3;
      --stock-column: 2 / 5;
    `}
`;

export const Station = styled.label`
  align-items: center;
  color: ${palette.muted};
  display: flex;
  font-size: 12px;
  font-weight: 650;
  gap: 8px;
  grid-column: name-start / -1;
  margin-top: 6px;
  min-width: 0;

  select {
    appearance: auto;
    background: ${palette.white};
    border: 1px solid ${palette.line};
    border-radius: 8px;
    color: ${palette.text};
    flex: 1;
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    min-height: 34px;
    min-width: 0;
    padding: 4px 8px;
  }

  select:focus-visible {
    border-color: ${palette.gold};
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const Stock = styled.div`
  align-self: center;
  color: ${palette.text};
  font-feature-settings: 'tnum';
  font-size: 13.5px;
  font-weight: 500;
  grid-area: stock;
  min-width: 0;
  text-align: right;

  em {
    display: none;
    font-style: normal;
  }

  small {
    color: ${palette.faint};
    display: block;
    font-size: 11.5px;
    line-height: 1.3;
    white-space: nowrap;
  }

  @container (max-width: 560px) {
    color: ${palette.muted};
    font-size: 12px;
    grid-column: var(--stock-column, stock);
    line-height: 1.4;
    text-align: left;
    white-space: nowrap;

    em,
    small {
      display: inline;
      font-size: 12px;
    }

    small::before {
      content: '· ';
      margin-left: 4px;
    }
  }
`;

export const TabCount = styled.b`
  background: rgba(28, 43, 37, 0.08);
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  min-width: 20px;
  padding: 4px 6px;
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
    color: ${palette.text};
    font-feature-settings: 'tnum';
    font-size: 15px;
    font-weight: 700;
  }
`;
