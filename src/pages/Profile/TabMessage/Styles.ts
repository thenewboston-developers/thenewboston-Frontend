import {Link as ULink} from 'react-router-dom';
import styled, {css} from 'styled-components';

import {cardStyle, colors, fonts, radii} from 'styles';

const actionMixin = css`
  align-items: center;
  background: ${colors.buttonDark};
  border: none;
  border-radius: ${radii.pill};
  color: ${colors.white};
  cursor: pointer;
  display: inline-flex;
  font-family: ${fonts.family.default};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  margin-top: 20px;
  min-height: 40px;
  outline: none;
  padding: 0 20px;
  transition: background 0.15s ease;

  &:focus-visible {
    box-shadow:
      0 0 0 2px ${colors.white},
      0 0 0 4px ${colors.palette.blue[500]};
  }

  &:hover {
    background: ${colors.buttonDarkHover};
    text-decoration: none;
  }
`;

export const ActionButton = styled.button`
  ${actionMixin};
`;

export const ActionLink = styled(ULink)`
  ${actionMixin};
`;

export const Container = styled.div`
  ${cardStyle};
  align-items: center;
  display: flex;
  flex-direction: column;
  padding: 48px 24px;
  text-align: center;
`;

export const Description = styled.p`
  color: ${colors.secondary};
  font-size: 14px;
  line-height: 1.6;
  margin: 6px 0 0;
  max-width: 440px;
`;

export const Icon = styled.div`
  align-items: center;
  background: ${colors.palette.gray[100]};
  border-radius: 50%;
  color: ${colors.secondary};
  display: flex;
  height: 56px;
  justify-content: center;
  margin-bottom: 16px;
  width: 56px;
`;

export const Title = styled.h3`
  color: ${colors.primary};
  font-size: 17px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
  line-height: 1.4;
  overflow-wrap: anywhere;
`;
