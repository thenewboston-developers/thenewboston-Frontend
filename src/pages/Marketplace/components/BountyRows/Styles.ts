import {Link} from 'react-router-dom';
import styled from 'styled-components';

import {breakpoints, cardStyle, colors, fonts} from 'styles';

import {helpTextStyle, rewardTextStyle} from '../../mixins';

export const Aside = styled.div`
  align-items: flex-end;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: 4px;

  @media (max-width: ${breakpoints.mini}) {
    align-items: flex-start;
  }
`;

export const Details = styled.div`
  ${helpTextStyle};
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
`;

export const Escrow = styled.span`
  color: ${colors.secondary};
  font-size: 12px;
`;

export const List = styled.ul`
  ${cardStyle};
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const Main = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
`;

export const Reward = styled.span`
  ${rewardTextStyle};
  font-size: 16px;
`;

export const Row = styled.li`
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

export const TitleLink = styled(Link)`
  color: ${colors.primary};
  font-size: 15px;
  font-weight: ${fonts.weight.semiBold};
  overflow-wrap: anywhere;
`;
