import {Link} from 'react-router-dom';
import styled from 'styled-components';

import {colors, fonts, radii, shadows} from 'styles';

export const Details = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${radii.medium};
  color: ${colors.secondary};
  cursor: pointer;
  display: flex;
  flex: 1;
  font: inherit;
  gap: 10px;
  min-width: 0;
  padding: 4px 8px;
  text-align: left;

  &:hover {
    background: ${colors.whiteHover};
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }

  > svg {
    flex-shrink: 0;
    margin-left: auto;
  }
`;

export const Emblem = styled.span`
  align-items: center;
  background: ${colors.palette.blue[50]};
  border-radius: ${radii.medium};
  color: ${colors.palette.blue[600]};
  display: flex;
  flex-shrink: 0;
  height: 40px;
  justify-content: center;
  width: 40px;
`;

export const Join = styled.button`
  background: ${colors.palette.blue[500]};
  border: none;
  border-radius: ${radii.pill};
  color: ${colors.white};
  cursor: pointer;
  font: inherit;
  font-weight: ${fonts.weight.semiBold};
  padding: 10px 18px;

  &:hover:not(:disabled) {
    background: ${colors.palette.blue[800]};
  }

  &:disabled {
    cursor: default;
    opacity: 0.6;
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const Sender = styled(Link)`
  align-items: center;
  color: ${colors.primary};
  display: inline-flex;
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  gap: 7px;
  margin-top: 16px;
  max-width: 100%;
  overflow-wrap: anywhere;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }

  + [data-message] {
    margin-top: 4px;
  }
`;

export const Topic = styled.strong`
  color: ${colors.primary};
  font-family: ${fonts.family.navigation};
  font-size: 18px;
  margin: 10px 0 2px;
  overflow-wrap: anywhere;
`;
