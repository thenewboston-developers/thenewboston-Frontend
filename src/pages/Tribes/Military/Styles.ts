import styled from 'styled-components';

import {breakpoints} from 'styles';

import {Actions as UActions} from '../Styles';
import {easing, fonts, palette, shadows} from '../theme';

import {WeaponStatus} from './model';

// The part of the attack bar and what it is drawn in: green for what counts, gold for what only waits for a target,
// red for what must be moved first, and a pale line for what is for sale
const SPLIT = {counts: palette.leaf, idle: palette.gold, listed: '#cfc6ae', stranded: palette.ember};

// The countries a weapon can be aimed at, as buttons of which one is pressed
export const Aim = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 14px;
`;

// One choice of target. The pressed one is the weapon's target now.
export const AimChoice = styled.button`
  align-items: center;
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 999px;
  color: ${palette.text};
  cursor: pointer;
  display: inline-flex;
  font: 600 12.5px/1 ${fonts.ui};
  gap: 6px;
  min-height: 34px;
  padding: 6px 13px;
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
    box-shadow: 0 0 0 1px ${palette.gold};
    color: ${palette.goldDeep};
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// What the group of target buttons is for
export const AimLabel = styled.p`
  align-items: center;
  color: ${palette.faint};
  display: flex;
  flex-basis: 100%;
  font: 700 10.5px/1 ${fonts.ui};
  gap: 5px;
  letter-spacing: 0.08em;
  margin: 0 0 2px;
  text-transform: uppercase;
`;

// The buttons that close a card, set off from what is said above them
export const CardActions = styled(UActions)`
  margin-top: 14px;
`;

// The name of a part of the catalog, with the button that builds from it
export const CatalogHead = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  justify-content: space-between;
  margin: 18px 0 4px;

  h3 {
    margin: 0;
  }
`;

// A kind in the catalog: its picture beside its name and what it needs
export const CatalogName = styled.div`
  align-items: center;
  display: flex;
  gap: 10px;
  min-width: 150px;

  > span {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  strong {
    font-weight: 650;
  }
`;

// One material of a build cost, with its picture
export const Cost = styled.span`
  align-items: center;
  display: inline-flex;
  gap: 5px;
  white-space: nowrap;
`;

export const Costs = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
`;

// The world map with the open weapon's orders under it, beside the list of weapons. On a narrow screen the three
// stand one under the other, the list between the map and the orders, so a weapon picked in the list opens right
// below it.
export const Deck = styled.div`
  align-items: start;
  display: grid;
  gap: 16px 22px;
  grid-template-areas:
    'map list'
    'orders list';
  grid-template-columns: minmax(0, 1.4fr) minmax(330px, 1fr);
  grid-template-rows: auto 1fr;
  scroll-margin-top: 104px;

  @media (max-width: 1100px) {
    grid-template-areas:
      'map'
      'list'
      'orders';
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto;
  }
`;

// What the list of weapons is called, with what it adds up to and the button that adds to it
export const DeckHead = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  justify-content: space-between;
  margin-bottom: 4px;

  h2 {
    margin: 0;
  }
`;

// The list of weapons. Beside the map it scrolls by itself once it is longer than the map and the orders together,
// so the map stays next to it however many weapons the country has.
export const DeckList = styled.div`
  grid-area: list;
  min-width: 0;

  /* The margin and padding leave room for the focus ring and the selected row's outline, which the scrolling box
     would otherwise clip */
  @media (min-width: 1101px) {
    margin: -4px;
    max-height: 640px;
    overflow-y: auto;
    padding: 4px;
  }
`;

export const DeckMap = styled.div`
  grid-area: map;
  min-width: 0;
`;

export const DeckOrders = styled.div`
  grid-area: orders;
  min-width: 0;
`;

// How many of the weapons fight, under the last row of the list
export const DeckSum = styled.p`
  color: ${palette.faint};
  font-size: 12px;
  line-height: 1.5;
  margin: 10px 2px 0;
`;

// A number in the catalog that kinds are compared by
export const Figure = styled.span`
  font-variant-numeric: tabular-nums;
  font-weight: 650;
`;

// A weapon in the list: what it is on the left, and on the right its target, or what keeps it from fighting, or the
// button that settles that. One still being built is drawn fainter and cannot be opened.
export const Force = styled.div<{$selected?: boolean; $waiting?: boolean}>`
  align-items: center;
  background: ${({$selected}) => ($selected ? palette.goldWash : palette.paper)};
  border: 1px ${({$waiting}) => ($waiting ? 'dashed' : 'solid')}
    ${({$selected}) => ($selected ? palette.gold : palette.line)};
  border-radius: 12px;
  box-shadow: ${({$selected}) => ($selected ? `0 0 0 1px ${palette.gold}` : 'none')};
  display: flex;
  gap: 8px;
  padding-right: 8px;
  transition:
    background 0.15s ${easing.out},
    border-color 0.15s ${easing.out};

  &:hover {
    border-color: ${({$waiting}) => ($waiting ? palette.line : palette.gold)};
  }

  > button:not(:first-child) {
    flex-shrink: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// The row of a weapon that cannot be opened yet
export const ForceBody = styled.div`
  align-items: center;
  color: ${palette.muted};
  display: flex;
  flex: 1;
  font: 500 14px/1.3 ${fonts.ui};
  gap: 10px;
  min-width: 0;
  padding: 9px 2px 9px 10px;

  > svg:first-child {
    opacity: 0.7;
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
  font: 600 14px/1.3 ${fonts.ui};
  gap: 10px;
  min-width: 0;
  padding: 9px 2px 9px 10px;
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
    font-weight: 500;
  }
`;

// The country's weapons, the ones that do not fight first
export const Forces = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 12px;
`;

// The name of a part of a list, with what that part adds up to
export const ForcesLabel = styled.p<{$spaced?: boolean}>`
  align-items: baseline;
  color: ${palette.faint};
  display: flex;
  font: 700 10.5px/1 ${fonts.ui};
  gap: 8px;
  justify-content: space-between;
  letter-spacing: 0.08em;
  margin: ${({$spaced}) => ($spaced ? '18px 0 0' : '8px 0 2px')};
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

// What the country is without, said once above the catalog
export const Lacking = styled.span`
  color: ${palette.emberDeep};
`;

// What the page is about, under its title
export const Lead = styled.p`
  color: ${palette.muted};
  font-size: 13.5px;
  line-height: 1.6;
  margin: 0;
  max-width: 84ch;
`;

// The building a kind is made with, in red while the country is without one
export const Needs = styled.small<{$missing: boolean}>`
  color: ${({$missing}) => ($missing ? palette.emberDeep : palette.faint)};
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.4;
`;

// What a card says about its weapon, line under line
export const Notes = styled.div`
  display: grid;
  gap: 6px;
  margin-top: 12px;
`;

// The open weapon's orders, under the world map that shows its range. For the leader, who has buttons there, it
// keeps a least height, so opening one weapon after another moves nothing under it by more than a line.
export const Orders = styled.div<{$held?: boolean; $tall?: boolean}>`
  background: ${({$held}) => ($held ? palette.goldWash : palette.paper)};
  border: 1px solid ${({$held}) => ($held ? '#efdcae' : palette.line)};
  border-radius: 14px;
  min-height: ${({$tall}) => ($tall ? '214px' : '0')};
  padding: 16px 18px 18px;
  scroll-margin-top: 96px;
`;

// The weapon's picture and name, with what it deals on the right
export const OrdersHead = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
`;

export const OrdersName = styled.div`
  display: flex;
  flex: 1 1 150px;
  flex-direction: column;
  min-width: 0;

  strong {
    font-size: 15.5px;
    font-weight: 700;
    letter-spacing: -0.01em;
  }

  small {
    color: ${palette.muted};
    font-size: 12.5px;
    line-height: 1.4;
  }
`;

// Whether the open weapon fights: green when it does, gold when it waits for the leader, plain while it is for sale
export const OrdersStatus = styled.p<{$status: WeaponStatus}>`
  align-items: flex-start;
  color: ${({$status}) => {
    if ($status === 'aimed') return '#2a6248';
    return $status === 'listed' ? palette.muted : palette.goldDeep;
  }};
  display: flex;
  font-size: 13px;
  font-weight: 600;
  gap: 7px;
  line-height: 1.45;
  margin: 0;

  > svg {
    color: ${({$status}) => {
      if ($status === 'aimed') return palette.leaf;
      return $status === 'listed' ? palette.faint : palette.gold;
    }};
    flex-shrink: 0;
    margin-top: 2px;
  }
`;

// What moving the weapon in hand to the open plot would mean. Room for three lines is kept whatever it says, so the
// button under it stays put as the leader tries one plot after another.
export const Outlook = styled.p`
  color: ${palette.muted};
  font-size: 12.5px;
  line-height: 1.55;
  margin: 0;
  min-height: 4.65em;
`;

// The countries a kind of weapon could be aimed at from the country's own ground
export const Reach = styled.div<{$none?: boolean}>`
  color: ${({$none}) => ($none ? palette.faint : palette.text)};
  display: flex;
  flex-wrap: wrap;
  gap: 3px 12px;

  > span {
    white-space: nowrap;
  }
`;

// Whether the country is ready for the final battle: its attack, its defense and what could come in, then the one
// thing still to do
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
  background: ${({$tone}) => ($tone === 'alert' ? palette.goldWash : 'transparent')};
  border-radius: 0 0 15px 15px;
  border-top: 1px solid ${({$tone}) => ($tone === 'alert' ? '#efdcae' : palette.lineSoft)};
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

// How the damage of the country's weapons divides, as one bar under the attack: what counts first. It keeps its
// place while the country has no weapon, so the sums line up.
export const Split = styled.div`
  background: #ece6d6;
  border-radius: 999px;
  display: flex;
  gap: 2px;
  height: 6px;
  margin: 8px 0 7px;
  max-width: 320px;
  overflow: hidden;
`;

export const SplitPart = styled.span<{$part: keyof typeof SPLIT}>`
  background: ${({$part}) => SPLIT[$part]};
  flex-basis: 0;
  min-width: 4px;
`;

// A weapon's target, or what keeps it from fighting, marked where it is listed: green for a target, gold for one that
// waits for the leader, plain for one that is for sale or still being built
export const Standing = styled.span<{$tone: 'alert' | 'good' | 'plain'}>`
  align-items: center;
  background: ${({$tone}) => {
    if ($tone === 'alert') return palette.goldWash;
    return $tone === 'good' ? '#e8f2e6' : palette.white;
  }};
  border: 1px solid
    ${({$tone}) => {
      if ($tone === 'alert') return '#efdcae';
      return $tone === 'good' ? '#cfe2cb' : palette.line;
    }};
  border-radius: 999px;
  color: ${({$tone}) => {
    if ($tone === 'alert') return palette.goldDeep;
    return $tone === 'good' ? '#2a6248' : palette.muted;
  }};
  display: inline-flex;
  flex-shrink: 0;
  font-size: 11.5px;
  font-weight: 700;
  gap: 5px;
  line-height: 1;
  padding: 5px 9px;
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

// One of the three sums: what it is, the number, and what the number is made of
export const Total = styled.div`
  min-width: 0;
  padding: 14px 16px 13px;

  & + & {
    border-left: 1px solid ${palette.lineSoft};
  }

  @media (max-width: 860px) {
    & + & {
      border-left: 0;
      border-top: 1px solid ${palette.lineSoft};
    }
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

// The number of a sum. What could come in is red while the defenses would not block all of it.
export const TotalValue = styled.p<{$alert?: boolean}>`
  color: ${({$alert}) => ($alert ? palette.emberDeep : palette.text)};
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

// The attack takes the most room, as it alone is spelled out country by country. On a narrow screen the three sums
// stand one under the other.
export const Totals = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr) minmax(0, 1fr);

  @media (max-width: 860px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

// A figure and its unit, kept on one line of a narrow column
export const Whole = styled.span`
  white-space: nowrap;
`;
