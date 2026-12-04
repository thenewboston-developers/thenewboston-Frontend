import styled from 'styled-components';

import {breakpoints} from 'styles';

import {Actions as UActions, Hint as UHint} from '../Styles';
import {easing, fonts, palette, shadows} from '../theme';

// The countries a weapon can be aimed at, as buttons of which one is pressed
export const Aim = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
`;

// One choice of target. The pressed one is the weapon's target now.
export const AimChoice = styled.button`
  align-items: center;
  background: ${palette.paper};
  border: 1px solid ${palette.line};
  border-radius: 999px;
  color: ${palette.text};
  cursor: pointer;
  display: inline-flex;
  font: 600 12.5px/1 ${fonts.ui};
  gap: 6px;
  min-height: 32px;
  padding: 6px 12px;
  transition:
    background 0.15s ${easing.out},
    border-color 0.15s ${easing.out};

  &:hover:not(:disabled) {
    border-color: ${palette.gold};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  &[aria-pressed='true'] {
    background: ${palette.goldWash};
    border-color: ${palette.gold};
    color: ${palette.goldDeep};
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// What the group of target buttons is for
export const AimLabel = styled.p`
  color: ${palette.muted};
  flex-basis: 100%;
  font-size: 12px;
  font-weight: 650;
  margin: 0;
`;

// The buttons that close a card, set off from what is said above them
export const CardActions = styled(UActions)`
  margin-top: 14px;
`;

// Under the plot map: the list of weapons beside the card of the selected one, or one under the other on a narrow
// screen
export const Command = styled.div`
  align-items: start;
  display: grid;
  gap: 22px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin-top: 20px;

  @media (max-width: 1100px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

// A weapon in the list: what it is on the left, and on the right what keeps it from fighting and the button that
// settles it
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

// The part of a row that selects the weapon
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

// The country's weapons, the ones that do not fight first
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

// What the world map shows, said above it
export const MapNote = styled(UHint)`
  margin-bottom: 10px;
`;

// What a card says about its weapon, line under line
export const Notes = styled.div`
  display: grid;
  gap: 4px;
  margin-top: 12px;
`;

// What moving the weapon in hand to the open plot would mean. Room for three lines is kept whatever it says, so the
// button under it stays put as the leader tries one plot after another.
export const Outlook = styled.p`
  color: ${palette.faint};
  font-size: 12px;
  line-height: 1.55;
  margin: 0;
  min-height: 4.65em;
`;

// Whether the country is ready for the final battle: its attack and its defense, then the one thing still to do
export const Ready = styled.div`
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 16px;
  margin-top: 14px;
`;

// What is still to do, with the button that does it. The row keeps its height whatever it says, so nothing below it
// moves when a weapon is aimed or moved.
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

// What keeps a weapon from fighting, marked where it is listed: gold for one that waits for the leader, plain for one
// that is for sale
export const Standing = styled.span<{$tone: 'alert' | 'plain'}>`
  background: ${({$tone}) => ($tone === 'alert' ? palette.goldWash : palette.paper)};
  border: 1px solid ${({$tone}) => ($tone === 'alert' ? '#efdcae' : palette.line)};
  border-radius: 999px;
  color: ${({$tone}) => ($tone === 'alert' ? palette.goldDeep : palette.muted)};
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  padding: 5px 8px;
  white-space: nowrap;
`;

// What a list adds up to, under its last row
export const Sum = styled.p`
  border-top: 1px solid ${palette.lineSoft};
  color: ${palette.muted};
  font-size: 13px;
  line-height: 1.5;
  margin: 4px 0 0;
  padding-top: 12px;

  strong {
    color: ${palette.text};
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

// What a sum is made of. Each part of the attack stays on one line where there is room. On a phone the column is too
// narrow for that, so the parts wrap.
export const TotalNote = styled.p`
  color: ${palette.muted};
  font-size: 12.5px;
  line-height: 1.5;
  margin: 2px 0 0;

  > span {
    white-space: nowrap;
  }

  @media (max-width: ${breakpoints.mini}) {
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
