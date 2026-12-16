import styled, {css} from 'styled-components';

import {Segmented} from '../Styles';
import {easing, fadeIn, fonts, palette, shadows, stagger} from '../theme';

export {ListingBody, ListingMark, Notes, OrderNote, PromptActions, Reasons, TabCount, Total} from '../Market/Styles';
export * from '../Styles';

export type StatusTone = 'done' | 'moving' | 'over' | 'waiting';

const STATUS_TONES: Record<StatusTone, {background: string; color: string}> = {
  done: {background: '#e8f2e6', color: '#2a6248'},
  moving: {background: palette.skyWash, color: '#24678c'},
  over: {background: palette.lineSoft, color: palette.muted},
  waiting: {background: palette.sand, color: palette.muted},
};

const numbers = css`
  font-feature-settings: 'tnum';
  font-variant-numeric: tabular-nums;
`;

// Adds another kind of goods to a job being written
export const AddLine = styled.button`
  align-items: center;
  align-self: start;
  background: none;
  border: 1px dashed #d3c9ae;
  border-radius: 10px;
  color: ${palette.moss};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 12.5px;
  font-weight: 650;
  gap: 6px;
  justify-self: start;
  min-height: 36px;
  padding: 6px 12px;

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  &:hover:enabled {
    background: ${palette.sand};
    color: ${palette.forest};
  }
`;

// What a delivery is for, at the top of its form: the goods, how many are still wanted and what they pay
export const Brief = styled.div`
  align-items: center;
  background: #faf7ee;
  border: 1px solid ${palette.line};
  border-radius: 12px;
  display: grid;
  gap: 2px 12px;
  grid-template-columns: auto minmax(0, 1fr) auto;
  padding: 10px 12px;

  > svg,
  > span:first-child {
    grid-row: 1 / span 2;
  }

  strong {
    color: ${palette.text};
    font-size: 14px;
    font-weight: 700;
  }

  small {
    ${numbers};
    color: ${palette.muted};
    font-size: 12px;
    grid-column: 2 / -1;
    line-height: 1.45;
  }

  em {
    ${numbers};
    color: ${palette.text};
    font-size: 14px;
    font-style: normal;
    font-weight: 700;
    white-space: nowrap;
  }
`;

// The question asked before a job is taken down, under the job
export const Confirm = styled.div`
  align-items: center;
  animation: ${fadeIn} 0.2s ${easing.out} both;
  background: ${palette.emberWash};
  border: 1px solid #f3cdc2;
  border-radius: 12px;
  color: ${palette.text};
  display: flex;
  flex-wrap: wrap;
  font-size: 12.5px;
  gap: 8px 12px;
  justify-content: space-between;
  line-height: 1.45;
  margin-top: 12px;
  padding: 10px 12px;

  > p {
    flex: 1 1 220px;
    margin: 0;
  }

  > div {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// One kind of goods of a job being written: what, how many, and the TNB for all of them
export const Draft = styled.div`
  align-items: end;
  display: grid;
  gap: 8px;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr) minmax(0, 1fr) 36px;

  @media (max-width: 480px) {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 36px;

    > label:first-child {
      grid-column: 1 / -1;
    }
  }
`;

export const Drafts = styled.div`
  display: grid;
  gap: 12px;
`;

export const Empty = styled.div`
  padding: 8px 22px 18px;

  button {
    margin-top: 10px;
  }

  @container jobs (max-width: 560px) {
    padding: 8px 16px 14px;
  }
`;

// Under a job: who has been paid so far, and the way to take the job down
export const Foot = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  justify-content: space-between;
  margin-top: 12px;
  min-height: 32px;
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

  @container jobs (max-width: 560px) {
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

// A job on the board: who asks, what for, how far along it is and what it pays
export const Job = styled.li<{$marked?: boolean}>`
  background: ${({$marked}) => ($marked ? '#f3f8f4' : 'transparent')};
  border-top: 1px solid ${palette.line};
  box-shadow: ${({$marked}) => ($marked ? `inset 3px 0 0 ${palette.leaf}` : 'none')};
  padding: 18px 22px;
  scroll-margin-top: 90px;
  transition: background 0.3s ease;

  @container jobs (max-width: 560px) {
    padding: 16px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// The flag, the job's name with who posted it, and its reward
export const JobHead = styled.div`
  align-items: start;
  display: grid;
  gap: 4px 12px;
  grid-template-areas: 'mark name reward' 'mark who status';
  grid-template-columns: auto minmax(0, 1fr) auto;

  h3 {
    color: ${palette.text};
    font-size: 16px;
    font-weight: 700;
    grid-area: name;
    letter-spacing: -0.01em;
    line-height: 1.3;
    margin: 0;
    overflow-wrap: anywhere;
  }

  @container jobs (max-width: 560px) {
    grid-template-areas: 'mark name name' 'mark who who' 'mark reward status';
    grid-template-columns: auto auto minmax(0, 1fr);
  }
`;

export const Jobs = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

// One kind of goods a job asks for: how many have arrived, what the rest pays, and the way to deliver
export const Line = styled.li<{$actions?: boolean}>`
  align-items: center;
  background: #fdfbf5;
  border: 1px solid ${palette.lineSoft};
  border-radius: 12px;
  display: grid;
  gap: 4px 12px;
  grid-template-areas: ${({$actions}) => ($actions ? `'icon main pay action'` : `'icon main pay'`)};
  grid-template-columns: ${({$actions}) =>
    $actions ? '34px minmax(0, 1fr) minmax(88px, auto) 104px' : '34px minmax(0, 1fr) minmax(88px, auto)'};
  padding: 10px 12px;

  @container jobs (max-width: 560px) {
    grid-template-areas: ${({$actions}) =>
      $actions ? `'icon main main' 'icon pay action'` : `'icon main' 'icon pay'`};
    grid-template-columns: ${({$actions}) => ($actions ? '34px minmax(0, 1fr) auto' : '34px minmax(0, 1fr)')};
  }
`;

export const LineAction = styled.div`
  align-items: center;
  color: ${palette.faint};
  display: flex;
  font-size: 12px;
  font-weight: 600;
  gap: 5px;
  grid-area: action;
  justify-content: flex-end;
  line-height: 1.35;
  text-align: right;

  > svg {
    color: ${palette.leaf};
    flex-shrink: 0;
  }
`;

export const LineIcon = styled.span`
  display: flex;
  grid-area: icon;
`;

// The goods' name over how many have arrived and the bar that shows it
export const LineMain = styled.div`
  grid-area: main;
  min-width: 0;

  > div:first-child {
    align-items: baseline;
    display: flex;
    flex-wrap: wrap;
    gap: 0 10px;
    justify-content: space-between;
  }

  strong {
    color: ${palette.text};
    font-size: 14px;
    font-weight: 650;
  }

  span {
    ${numbers};
    color: ${palette.muted};
    font-size: 12.5px;
    font-weight: 500;
  }

  /* The bar sits close under its numbers */
  [role='progressbar'] {
    margin: 6px 0 2px;
  }
`;

// What the goods still to come pay, or what a closed job paid for them
export const LinePay = styled.div`
  ${numbers};
  color: ${palette.text};
  font-size: 14px;
  font-weight: 700;
  grid-area: pay;
  line-height: 1.3;
  text-align: right;
  white-space: nowrap;

  small {
    color: ${palette.muted};
    display: block;
    font-size: 11.5px;
    font-weight: 500;
  }

  @container jobs (max-width: 560px) {
    text-align: left;

    small {
      display: inline;
      margin-left: 6px;
    }
  }
`;

export const Lines = styled.ul`
  display: grid;
  gap: 8px;
  list-style: none;
  margin: 14px 0 0;
  padding: 0;
`;

export const Mark = styled.span`
  display: flex;
  grid-area: mark;
  margin-top: 3px;
`;

// Takes one kind of goods off a job being written
export const Remove = styled.button`
  align-items: center;
  background: none;
  border: 0;
  border-radius: 10px;
  color: ${palette.muted};
  cursor: pointer;
  display: flex;
  height: 42px;
  justify-content: center;
  padding: 0;
  width: 36px;

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  &:hover:enabled {
    background: ${palette.emberWash};
    color: ${palette.emberDeep};
  }
`;

// The whole reward of a job, the number a player looks for first
export const Reward = styled.div`
  ${numbers};
  color: ${palette.text};
  font-size: 18px;
  font-weight: 750;
  grid-area: reward;
  letter-spacing: -0.01em;
  line-height: 1.3;
  text-align: right;
  white-space: nowrap;

  small {
    color: ${palette.muted};
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0;
  }
`;

export const Sheet = styled.section`
  ${stagger};
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 18px;
  box-shadow: ${shadows.card};
  color: ${palette.text};
  container: jobs / inline-size;
  min-width: 0;
  overflow: hidden;
  position: relative;
`;

// How far along a job is, in a few words
export const Status = styled.span<{$tone: StatusTone}>`
  ${numbers};
  background: ${({$tone}) => STATUS_TONES[$tone].background};
  border-radius: 999px;
  color: ${({$tone}) => STATUS_TONES[$tone].color};
  font-size: 11.5px;
  font-weight: 700;
  grid-area: status;
  justify-self: end;
  line-height: 1;
  padding: 5px 9px;
  white-space: nowrap;

  @container jobs (max-width: 560px) {
    align-self: center;
  }
`;

// Everyone a job has paid so far
export const Suppliers = styled.div`
  align-items: center;
  color: ${palette.muted};
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  gap: 6px 12px;
  line-height: 1.4;
  min-width: 0;

  > span {
    align-items: center;
    display: inline-flex;
    gap: 5px;
  }

  b {
    ${numbers};
    color: ${palette.text};
    font-weight: 650;
  }
`;

export const Views = styled(Segmented)`
  @container jobs (max-width: 560px) {
    label {
      flex: 1 1 auto;
    }

    label > span {
      padding-left: 7px;
      padding-right: 7px;
    }
  }
`;

// Who posted a job, and when
export const Who = styled.p`
  align-items: center;
  color: ${palette.muted};
  display: flex;
  flex-wrap: wrap;
  font-size: 12.5px;
  gap: 2px 6px;
  grid-area: who;
  line-height: 1.45;
  margin: 0;
  min-width: 0;

  strong {
    color: ${palette.text};
    font-weight: 650;
  }

  > span {
    align-items: center;
    display: inline-flex;
    gap: 5px;
  }
`;
