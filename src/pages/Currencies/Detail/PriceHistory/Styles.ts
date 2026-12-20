import styled from 'styled-components';

import {breakpoints, cardStyle, colors, eyebrowStyle, fonts, radii} from 'styles';
import {NEGATIVE_TEXT_COLOR, POSITIVE_TEXT_COLOR, segmentedTrackStyle, segmentStyle} from 'styles/trading';

type ChangeTone = 'down' | 'none' | 'up';

const CHANGE_COLORS: Record<ChangeTone, string> = {
  down: NEGATIVE_TEXT_COLOR,
  none: colors.secondary,
  up: POSITIVE_TEXT_COLOR,
};

// The chart of another stretch of time stays on display, held back, until the one that was chosen arrives
export const Body = styled.div<{$isStale: boolean}>`
  opacity: ${({$isStale}) => ($isStale ? 0.5 : 1)};
  transition: opacity 0.15s ease;
`;

export const Caption = styled.p`
  color: ${colors.secondary};
  font-size: 14px;
  line-height: 1.5;
  margin: 4px 0 0;
`;

export const Change = styled.div<{$tone: ChangeTone}>`
  align-items: center;
  color: ${({$tone}) => CHANGE_COLORS[$tone]};
  display: flex;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  font-weight: ${({$tone}) => ($tone === 'none' ? fonts.weight.regular : fonts.weight.semiBold)};
  gap: 6px;
  line-height: 1.4;
  min-width: 0;

  svg {
    flex-shrink: 0;
  }
`;

export const ChangeStretch = styled.span`
  color: ${colors.secondary};
  font-weight: ${fonts.weight.regular};
`;

export const Container = styled.section`
  ${cardStyle};
  min-width: 0;
  padding: 24px;

  @media (max-width: ${breakpoints.mobile}) {
    padding: 20px 16px;
  }
`;

export const Header = styled.div`
  align-items: flex-start;
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  justify-content: space-between;
  margin-bottom: 16px;
`;

export const Heading = styled.div`
  min-width: 0;
`;

export const Loading = styled.div`
  line-height: 1;
`;

export const Message = styled.div`
  background: ${colors.palette.gray[50]};
  border-radius: ${radii.medium};
  color: ${colors.secondary};
  font-size: 14px;
  line-height: 1.6;
  padding: 32px 24px;
  text-align: center;

  a {
    color: ${colors.palette.blue[600]};
    font-weight: ${fonts.weight.semiBold};
  }
`;

export const MessageTitle = styled.div`
  color: ${colors.primary};
  font-size: 16px;
  font-weight: ${fonts.weight.semiBold};
  letter-spacing: -0.01em;
  margin-bottom: 2px;
`;

export const Price = styled.div`
  color: ${colors.primary};
  font-size: 24px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.03em;
  line-height: 1.25;
  white-space: nowrap;
`;

// The price and what it did share a line, and take two where the panel is narrow
export const PriceLine = styled.div`
  align-items: baseline;
  display: flex;
  flex-wrap: wrap;
  gap: 2px 14px;
  margin-bottom: 12px;
`;

export const PriceUnit = styled.span`
  color: ${colors.secondary};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  letter-spacing: 0;
`;

export const Range = styled.button<{$active: boolean}>`
  ${segmentStyle};
`;

export const Ranges = styled.div`
  ${segmentedTrackStyle};
  flex-shrink: 0;
`;

export const Stat = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
`;

export const StatLabel = styled.dt`
  ${eyebrowStyle};
`;

export const Stats = styled.dl`
  border-top: 1px solid ${colors.borderSubtle};
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: 16px 0 0;
  padding-top: 16px;

  @media (max-width: ${breakpoints.mini}) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

export const StatValue = styled.dd`
  color: ${colors.primary};
  font-size: 16px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.01em;
  line-height: 1.3;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const Title = styled.h2`
  color: ${colors.primary};
  font-size: 18px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
  line-height: 1.3;
`;
