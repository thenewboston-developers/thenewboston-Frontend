import styled from 'styled-components';

import {cardStyle} from 'styles';

// The blocks take the room of the parts of CurrencyCard, so the page does not move when the currencies arrive
export const Container = styled.div`
  ${cardStyle};
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  padding: 20px;
`;

export const Description = styled.div`
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin-top: 16px;
  min-height: 42px;
`;

export const Footer = styled.div`
  align-items: center;
  display: flex;
  gap: 12px;
  justify-content: space-between;
  margin-top: 14px;
  min-height: 28px;
`;

export const Header = styled.div`
  align-items: center;
  display: flex;
  gap: 14px;
`;

export const Identity = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

export const Stats = styled.div`
  line-height: 1;
  margin-top: auto;
  padding-top: 16px;
`;
