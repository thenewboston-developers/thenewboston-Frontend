import styled from 'styled-components';

import {breakpoints} from 'styles';

import {palette, shadows} from '../theme';
import {BuildPanel as UBuildPanel} from '../Workers/Styles';

export * from '../Styles';

// The tribe's own plots under the map: a tap selects the plot on the map and opens its card
export const Land = styled.div`
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  padding: 14px 18px 16px;
`;

export const LandHead = styled.p`
  align-items: baseline;
  color: ${palette.goldBright};
  display: flex;
  font-size: 11px;
  font-weight: 750;
  gap: 10px;
  justify-content: space-between;
  letter-spacing: 0.12em;
  margin: 0 0 10px;
  text-transform: uppercase;

  small {
    color: #a9bfb1;
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0;
    text-transform: none;
  }
`;

export const LandPlot = styled.button`
  align-items: center;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 12px;
  color: ${palette.white};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 12.5px;
  font-weight: 650;
  gap: 8px;
  padding: 6px 12px 6px 8px;
  text-align: left;
  transition:
    background 0.15s ease,
    border-color 0.15s ease;

  small {
    align-items: center;
    color: #a9bfb1;
    display: flex;
    font-size: 11px;
    font-weight: 500;
    gap: 4px;
  }

  &:hover {
    background: rgba(255, 255, 255, 0.11);
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  &[aria-pressed='true'] {
    background: rgba(246, 200, 101, 0.16);
    border-color: ${palette.goldBright};
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const LandPlots = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;

  /* On a phone a long list would push the plot's own card far down, so the plots run in one row that swipes */
  @media (max-width: ${breakpoints.mobile}) {
    flex-wrap: nowrap;
    margin: 0 -18px;
    overflow-x: auto;
    padding: 2px 18px 6px;
    scrollbar-width: none;

    > button {
      flex-shrink: 0;
    }
  }
`;

export const Legend = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 14px 18px 18px;
`;

export const LegendItem = styled.span`
  align-items: center;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  color: ${palette.white};
  display: inline-flex;
  font-size: 12.5px;
  font-weight: 650;
  gap: 8px;
  padding: 6px 12px 6px 8px;

  small {
    color: #a9bfb1;
    display: block;
    font-size: 11px;
    font-weight: 500;
  }
`;

export const MapFrame = styled.div`
  padding: 0 12px;

  @media (max-width: ${breakpoints.mini}) {
    padding: 0 8px;
  }
`;

export const MapHead = styled.div`
  padding: 20px 22px 14px;

  h2 {
    margin: 0;
  }

  @media (max-width: ${breakpoints.mini}) {
    padding: 16px 16px 12px;
  }
`;

export const PlotArt = styled.span<{$color?: string}>`
  align-items: center;
  background: ${({$color}) => ($color ? `${$color}22` : '#eef4e6')};
  border: 1px solid ${({$color}) => ($color ? `${$color}55` : '#d8e4cc')};
  border-radius: 18px;
  display: inline-flex;
  flex-shrink: 0;
  height: 72px;
  justify-content: center;
  width: 72px;
`;

export const PlotHead = styled.div`
  align-items: center;
  display: flex;
  gap: 14px;
  margin-bottom: 10px;

  h2 {
    margin: 0;
  }
`;

// A value with a line of detail under it, set against the right edge like the other values of the card
export const RowValue = styled.span`
  text-align: right;
`;

export const Structures = styled.span`
  align-items: center;
  display: inline-flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: flex-end;

  span {
    align-items: center;
    background: #f4efe2;
    border-radius: 8px;
    display: inline-flex;
    font-size: 12px;
    font-weight: 650;
    gap: 5px;
    padding: 3px 8px 3px 4px;
  }
`;

export const UpgradeHead = styled.div`
  align-items: flex-start;
  display: flex;
  gap: 12px;
  justify-content: space-between;
  margin-bottom: 12px;

  small {
    color: ${palette.muted};
    display: block;
    font-size: 12px;
  }
`;

export const UpgradePanel = styled(UBuildPanel)`
  margin-top: 16px;
`;

export const UpgradeSuccess = styled.div`
  align-items: flex-start;
  background: #eef5ea;
  border: 1px solid #d3e4cd;
  border-radius: 12px;
  color: #2a6248;
  display: flex;
  font-size: 13px;
  gap: 10px;
  line-height: 1.5;
  margin-top: 16px;
  padding: 14px;

  > svg {
    flex-shrink: 0;
  }

  strong {
    display: block;
  }
`;
