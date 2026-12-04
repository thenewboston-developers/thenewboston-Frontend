import styled from 'styled-components';

import {breakpoints} from 'styles';

import {Actions as UActions} from '../Styles';
import {easing, fonts, palette, shadows} from '../theme';

// The buttons that close a card, set off from what is said above them
export const CardActions = styled(UActions)`
  margin-top: 14px;
`;

// A kind of weapon or defense in the list of what is deployed, or one piece of a kind: what it is on the left, and
// on the right what it lacks and the button that settles it
export const Force = styled.div<{$selected?: boolean}>`
  align-items: center;
  background: ${({$selected}) => ($selected ? palette.goldWash : palette.paper)};
  border: 1px solid ${({$selected}) => ($selected ? palette.gold : palette.line)};
  border-radius: 12px;
  display: flex;
  gap: 8px;
  padding-right: 8px;
  transition:
    background 0.15s ${easing.out},
    border-color 0.15s ${easing.out};

  &:hover {
    border-color: ${palette.gold};
  }

  > button:not(:first-child) {
    flex-shrink: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// The part of a row that selects the piece, or opens the kind to show its pieces
export const ForceMain = styled.button`
  align-items: center;
  background: none;
  border: 0;
  border-radius: 11px;
  color: ${palette.text};
  cursor: pointer;
  display: flex;
  flex: 1;
  font: 500 14px/1.3 ${fonts.ui};
  gap: 10px;
  min-width: 0;
  padding: 8px 2px 8px 10px;
  text-align: left;

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

// What a row says, the name over the facts
export const ForceText = styled.span`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;

  small {
    color: ${palette.muted};
    font-size: 12px;
  }
`;

// The turning arrow of a kind that holds several pieces
export const ForceToggle = styled.span<{$open: boolean}>`
  align-items: center;
  color: ${palette.faint};
  display: inline-flex;
  flex-shrink: 0;
  font-size: 11.5px;
  font-weight: 600;
  gap: 3px;
  white-space: nowrap;

  svg {
    transform: rotate(${({$open}) => ($open ? 180 : 0)}deg);
    transition: transform 0.15s ${easing.out};
  }

  @media (prefers-reduced-motion: reduce) {
    svg {
      transition: none;
    }
  }
`;

// The pieces of one kind, set in under the kind's row
export const ForceUnits = styled.div`
  border-left: 2px solid ${palette.line};
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin: 6px 0 4px 21px;
  padding-left: 10px;

  &[hidden] {
    display: none;
  }
`;

// Everything deployed, weapons first
export const Forces = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

// The name of a part of the list, with what that part adds up to
export const ForcesLabel = styled.p`
  align-items: baseline;
  color: ${palette.faint};
  display: flex;
  font: 700 10.5px/1 ${fonts.ui};
  gap: 8px;
  justify-content: space-between;
  letter-spacing: 0.08em;
  margin: 6px 0 2px;
  text-transform: uppercase;

  &:first-child {
    margin-top: 0;
  }

  span {
    color: ${palette.muted};
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0;
    text-transform: none;
  }
`;

// A list under a card's heading, set off from the line above it
export const Listing = styled.div`
  margin-top: 12px;

  h3 {
    margin-bottom: 4px;
  }
`;

// The country's weapons that are being made, beside the form that queues one
export const Making = styled.aside`
  border-left: 1px solid ${palette.lineSoft};
  min-width: 0;
  padding-left: 22px;

  > button {
    margin-top: 12px;
  }

  @media (max-width: 1100px) {
    border-left: 0;
    border-top: 1px solid ${palette.lineSoft};
    padding: 2px 0 0;
  }
`;

// A weapon that was queued a moment ago, so the player sees where their order went
export const MakingNew = styled.span`
  background: #e8f2e6;
  border: 1px solid #cfe2cb;
  border-radius: 999px;
  color: #2a6248;
  font-size: 10.5px;
  font-weight: 750;
  letter-spacing: 0.05em;
  line-height: 1;
  padding: 4px 8px;
  text-transform: uppercase;
  white-space: nowrap;
`;

// A weapon without a target, marked where it is listed
export const NoTarget = styled.span`
  background: ${palette.goldWash};
  border: 1px solid #efdcae;
  border-radius: 999px;
  color: ${palette.goldDeep};
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  padding: 5px 8px;
  white-space: nowrap;
`;

// What a card says about its weapon or defense, line under line
export const Notes = styled.div`
  display: grid;
  gap: 4px;
  margin-top: 12px;
`;

// What stands in the way of the weapon, with the one step that clears it. The row keeps room for two lines and a
// button whether or not it holds them, so the form does not move as choices change.
export const PlanNote = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  justify-content: space-between;
  min-height: 38px;

  > p {
    flex: 1 1 240px;
  }

  > button {
    flex-shrink: 0;
  }
`;

// Whether the country is ready for the final battle: its attack and its defense, then the one thing still to do
export const Ready = styled.div`
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 16px;
  margin-top: 14px;
`;

// What is still to do, with the button that does it. The row keeps its height whatever it says, so nothing below it
// moves when a weapon is aimed or placed.
export const ReadyNote = styled.div<{$tone: 'alert' | 'good' | 'plain'}>`
  align-items: center;
  border-top: 1px solid ${palette.lineSoft};
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  justify-content: space-between;
  min-height: 53px;
  padding: 8px 12px 8px 16px;

  p {
    align-items: flex-start;
    color: ${({$tone}) => ($tone === 'alert' ? palette.goldDeep : palette.muted)};
    display: flex;
    flex: 1 1 260px;
    font-size: 13px;
    gap: 8px;
    line-height: 1.45;
    margin: 0;
  }

  p strong {
    font-weight: 700;
  }

  p svg {
    color: ${({$tone}) => {
      if ($tone === 'alert') return palette.gold;
      return $tone === 'good' ? palette.leaf : palette.faint;
    }};
    flex-shrink: 0;
    margin-top: 2px;
  }

  @media (max-width: ${breakpoints.mini}) {
    align-content: center;
    min-height: 104px;
  }
`;

// One of the two sums: what it is, the number, and what the number is made of
export const Total = styled.div`
  min-width: 0;
  padding: 14px 16px 12px;

  & + & {
    border-left: 1px solid ${palette.lineSoft};
  }
`;

export const TotalLabel = styled.p`
  align-items: center;
  color: ${palette.faint};
  display: flex;
  font: 700 10.5px/1 ${fonts.ui};
  gap: 6px;
  letter-spacing: 0.1em;
  margin: 0;
  text-transform: uppercase;
`;

// What a sum is made of. Each part stays on one line where there is room. On a phone the column is too narrow for
// that, so the parts wrap, and room for two lines is kept.
export const TotalNote = styled.p`
  color: ${palette.muted};
  font-size: 12.5px;
  line-height: 1.5;
  margin: 2px 0 0;

  > span {
    white-space: nowrap;
  }

  @media (max-width: ${breakpoints.mini}) {
    min-height: 3em;

    > span {
      white-space: normal;
    }
  }
`;

export const TotalValue = styled.p`
  color: ${palette.text};
  font: 750 26px/1.15 ${fonts.ui};
  font-variant-numeric: tabular-nums;
  margin: 6px 0 0;

  span {
    color: ${palette.muted};
    font-size: 13px;
    font-weight: 600;
    margin-left: 6px;
  }
`;

export const Totals = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
`;

// The form that makes a weapon, with what the country is already making beside it
export const Workshop = styled.div`
  align-items: start;
  display: grid;
  gap: 22px;
  grid-template-columns: minmax(0, 1.75fr) minmax(260px, 1fr);

  @media (max-width: 1100px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;
