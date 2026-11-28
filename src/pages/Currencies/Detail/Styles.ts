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

export const Header = styled.div`
  ${toolbarStyle};
  flex-shrink: 0;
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
