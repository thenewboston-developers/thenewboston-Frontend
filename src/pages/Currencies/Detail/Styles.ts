import styled from 'styled-components';

import {breakpoints, cardStyle, colors, fonts, pagePadding, radii, shadows, toolbarStyle} from 'styles';
import {analyticsScrollRoot} from 'utils/analyticsAttributes';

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

// Two columns on a wide screen: what the member holds and the price history, with trading beside them. On a narrow
// screen the columns dissolve and their items line up in the order each one names
export const Overview = styled.div`
  align-items: start;
  display: grid;
  gap: 24px;
  grid-template-columns: minmax(0, 1fr) 400px;

  @media (max-width: ${breakpoints.tablet}) {
    display: flex;
    flex-direction: column;
  }
`;

export const OverviewColumn = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 0;

  @media (max-width: ${breakpoints.tablet}) {
    display: contents;
  }
`;

export const OverviewItem = styled.div<{$order: number}>`
  min-width: 0;

  @media (max-width: ${breakpoints.tablet}) {
    order: ${({$order}) => $order};
    width: 100%;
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

export const SkeletonStats = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  line-height: 1;

  @media (max-width: ${breakpoints.tablet}) {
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

export const TabSection = styled.div`
  min-width: 0;
`;
