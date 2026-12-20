import styled from 'styled-components';

import {breakpoints, cardStyle, colors, fonts, pagePadding, radii, shadows, toolbarStyle} from 'styles';
import {analyticsScrollRoot} from 'utils/analyticsAttributes';

import {ITEM_CONTAINER} from './mixins';

// Below this width of the window the page is one column. Beside the menu of the app, two columns would leave the
// wide one too little room
const LAYOUT_BREAKPOINT = '1240px';
const RAIL_WIDTH = 380;

export const BackButton = styled.button`
  align-items: center;
  background: none;
  border: none;
  border-radius: ${radii.pill};
  color: ${colors.secondary};
  cursor: pointer;
  display: flex;
  font-family: ${fonts.family.default};
  font-size: 14px;
  font-weight: ${fonts.weight.medium};
  gap: 6px;
  margin-left: -8px;
  outline: none;
  padding: 6px 12px 6px 8px;
  transition:
    background 0.15s ease,
    color 0.15s ease;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
  }

  &:hover {
    background: ${colors.whiteHover};
    color: ${colors.primary};
  }
`;

export const Container = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
`;

export const Content = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
  margin: 0 auto;
  max-width: 1200px;
  width: 100%;
`;

// For a currency of another network that the member has no wallet for yet
export const Deposit = styled.section`
  ${cardStyle};
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  min-width: 0;
  padding: 20px 24px;

  @media (max-width: ${breakpoints.mini}) {
    padding: 20px 16px;
  }
`;

export const DepositButton = styled.button`
  background: ${colors.buttonDark};
  border: 1px solid ${colors.buttonDark};
  border-radius: ${radii.pill};
  color: ${colors.white};
  cursor: pointer;
  font-family: ${fonts.family.default};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  height: 40px;
  outline: none;
  padding: 0 18px;
  transition: background 0.15s ease;
  white-space: nowrap;

  &:disabled {
    cursor: wait;
    opacity: 0.6;
  }

  &:focus-visible {
    box-shadow:
      0 0 0 2px ${colors.white},
      0 0 0 4px ${colors.palette.blue[500]};
  }

  &:hover:not(:disabled) {
    background: ${colors.buttonDarkHover};
  }
`;

export const DepositCopy = styled.div`
  flex: 1;
  min-width: 200px;
`;

export const DepositText = styled.p`
  color: ${colors.secondary};
  font-size: 14px;
  line-height: 1.5;
  margin: 2px 0 0;
`;

export const DepositTitle = styled.h2`
  color: ${colors.primary};
  font-size: 16px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.01em;
  margin: 0;
`;

export const Header = styled.div`
  ${toolbarStyle};
  flex-shrink: 0;
`;

export const HeaderActions = styled.div`
  align-items: center;
  display: flex;
  gap: 4px;
`;

export const HeaderButton = styled.button`
  align-items: center;
  background: none;
  border: none;
  border-radius: ${radii.pill};
  color: ${colors.secondary};
  cursor: pointer;
  display: flex;
  font-family: ${fonts.family.default};
  font-size: 14px;
  font-weight: ${fonts.weight.medium};
  gap: 6px;
  outline: none;
  padding: 6px 12px;
  transition:
    background 0.15s ease,
    color 0.15s ease;
  white-space: nowrap;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
  }

  &:hover {
    background: ${colors.whiteHover};
    color: ${colors.primary};
  }
`;

// One part of the page. It is a box of its own in either layout, so what stands in it can lay itself out by the
// room it has (see ITEM_CONTAINER). In the single column the parts line up in the order each one names
export const Item = styled.div<{$order: number}>`
  container: ${ITEM_CONTAINER} / inline-size;
  min-width: 0;

  @media (max-width: ${LAYOUT_BREAKPOINT}) {
    order: ${({$order}) => $order};
    width: 100%;
  }
`;

// Two columns on a wide screen: the currency itself, and beside it what the member has and can do with it. On a
// narrower screen the columns dissolve into one
export const Layout = styled.div<{$hasRail: boolean}>`
  align-items: start;
  display: grid;
  gap: 24px;
  grid-template-columns: ${({$hasRail}) => ($hasRail ? `minmax(0, 1fr) ${RAIL_WIDTH}px` : 'minmax(0, 1fr)')};

  @media (max-width: ${LAYOUT_BREAKPOINT}) {
    display: flex;
    flex-direction: column;
  }
`;

export const Main = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 0;

  @media (max-width: ${LAYOUT_BREAKPOINT}) {
    display: contents;
  }
`;

// Stays in view while the page scrolls, so buying and selling are never further than a glance away. Where it is held
// comes from useStickyTop
export const Rail = styled.aside`
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 0;
  position: sticky;

  @media (max-width: ${LAYOUT_BREAKPOINT}) {
    display: contents;
  }
`;

export const ScrollableContent = styled.div.attrs(analyticsScrollRoot)`
  ${pagePadding};
  flex: 1;
  min-height: 0;
  overflow-y: auto;
`;

export const SkeletonIdentity = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

// Stands in for the summary of the currency, so the page does not jump when it arrives
export const SkeletonPanel = styled.div`
  ${cardStyle};
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 32px;

  @media (max-width: ${breakpoints.mobile}) {
    padding: 24px 20px;
  }
`;

export const SkeletonStats = styled.div<{$columns: number}>`
  display: grid;
  gap: 12px;
  grid-template-columns: ${({$columns}) => `repeat(${$columns}, minmax(0, 1fr))`};
  line-height: 1;

  @container ${ITEM_CONTAINER} (max-width: 640px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: ${breakpoints.mobile}) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

export const SkeletonSummary = styled.div`
  align-items: center;
  display: flex;
  gap: 24px;
`;

export const TabContent = styled.div`
  margin-top: 16px;
`;

export const TabCount = styled.span`
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  margin-left: 6px;
  opacity: 0.7;
`;
