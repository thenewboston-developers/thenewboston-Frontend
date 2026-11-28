import styled from 'styled-components';

import {breakpoints, cardStyle, colors, eyebrowStyle, fonts, radii} from 'styles';

export const Caption = styled.p`
  color: ${colors.secondary};
  font-size: 14px;
  line-height: 1.5;
  margin: 4px 0 0;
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
  gap: 16px;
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
