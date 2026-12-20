import {Link as ULink} from 'react-router-dom';
import styled from 'styled-components';

import {fonts} from 'styles';

import {boardPanel, chess} from '../theme';

export {Button, Container, Detail, Error, Navigation, Status, TextLink} from '../Styles';

export const Action = styled.strong`
  color: ${chess.gold};
  font-size: 14px;
`;

export const JumpLink = styled.a`
  color: ${chess.feltDark};
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
`;

export const MatchLink = styled(ULink)`
  ${boardPanel};
  align-items: center;
  border-radius: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  justify-content: space-between;
  margin-top: 8px;
  overflow-wrap: anywhere;
  padding: 14px 18px;

  &:hover {
    background: ${chess.forest};
    text-decoration: none;
  }

  &:focus-visible {
    outline: 2px solid ${chess.feltDark};
    outline-offset: 2px;
  }
`;

export const Players = styled.strong`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  font-size: 16px;
  gap: 4px;
  margin-bottom: 4px;

  span {
    color: ${chess.mist};
    font-size: 13px;
    margin: 0 4px;
  }

  svg {
    width: 24px;
  }
`;

export const Section = styled.section`
  margin-top: 26px;

  h2 {
    margin-bottom: 12px;
  }

  > p {
    color: ${chess.feltDark};
  }
`;
