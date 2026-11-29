import styled from 'styled-components';

import {colors, fonts, hiddenScroll} from 'styles';

export const Container = styled.div`
  ${hiddenScroll};
  height: 100%;
`;

export const ReloadLink = styled.a`
  background: ${colors.primary};
  border-radius: 8px;
  color: ${colors.white};
  font-weight: ${fonts.weight.medium};
  padding: 12px 20px;
  text-decoration: none;

  &:hover {
    background: ${colors.buttonDarkHover};
  }

  &:focus-visible {
    outline: 2px solid ${colors.accent};
    outline-offset: 4px;
  }
`;

export const StatusHeading = styled.h2`
  color: ${colors.primary};
  font-size: 20px;
  font-weight: ${fonts.weight.semiBold};
`;

export const StatusPanel = styled.div`
  align-items: center;
  color: ${colors.secondary};
  display: flex;
  flex-direction: column;
  gap: 16px;
  justify-content: center;
  min-height: 240px;
  padding: 32px 20px;
  text-align: center;
`;
