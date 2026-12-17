import {Link} from 'react-router-dom';
import styled from 'styled-components';

import {breakpoints, cardStyle, colors, fonts} from 'styles';

import {contentWidthStyle, helpTextStyle, linkButtonStyle, pageStyle, rewardTextStyle} from './mixins';

// Shared by the My Work and My Bounties dashboards

export const ActionLink = styled(Link)`
  ${linkButtonStyle};
`;

export const Container = styled.div`
  ${pageStyle};
`;

export const Content = styled.div`
  ${contentWidthStyle};
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

export const Description = styled.p`
  ${helpTextStyle};
  font-size: 15px;
`;

export const Header = styled.div`
  align-items: flex-end;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: space-between;
`;

export const HeaderText = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

export const Item = styled.li`
  display: flex;
  gap: 16px;
  justify-content: space-between;
  padding: 16px 20px;

  &:not(:last-child) {
    border-bottom: 1px solid ${colors.borderSubtle};
  }

  @media (max-width: ${breakpoints.mini}) {
    flex-direction: column;
    gap: 10px;
  }
`;

export const ItemAside = styled.div`
  align-items: flex-end;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: 4px;

  @media (max-width: ${breakpoints.mini}) {
    align-items: flex-start;
  }
`;

export const ItemDetails = styled.div`
  ${helpTextStyle};
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
`;

export const ItemLink = styled(Link)`
  color: ${colors.primary};
  font-size: 15px;
  font-weight: ${fonts.weight.semiBold};
  overflow-wrap: anywhere;
`;

export const ItemList = styled.ul`
  ${cardStyle};
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const ItemMain = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
`;

export const Money = styled.span`
  ${rewardTextStyle};
  font-size: 16px;
`;

export const Notice = styled.p`
  ${helpTextStyle};
`;

export const Title = styled.h1`
  color: ${colors.primary};
  font-size: 26px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
`;

export const Strong = styled.span`
  color: ${colors.primary};
  font-weight: ${fonts.weight.semiBold};
`;
