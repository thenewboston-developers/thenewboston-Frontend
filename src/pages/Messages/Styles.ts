import styled from 'styled-components';

import {breakpoints, colors, fonts, radii, shadows} from 'styles';

export const Container = styled.div`
  background: ${colors.white};
  display: flex;
  height: 100%;
  overflow: hidden;
`;

export const InboxPane = styled.div<{$isHidden: boolean}>`
  border-right: 1px solid ${colors.borderSubtle};
  display: flex;
  flex: 0 0 clamp(264px, 30%, 360px);
  flex-direction: column;
  min-width: 0;

  @media (max-width: ${breakpoints.mobile}) {
    border-right: none;
    display: ${({$isHidden}) => ($isHidden ? 'none' : 'flex')};
    flex: 1;
  }
`;

export const Placeholder = styled.div`
  align-items: center;
  color: ${colors.secondary};
  display: flex;
  flex: 1;
  flex-direction: column;
  font-size: 14px;
  justify-content: center;
  padding: 24px;
  text-align: center;
`;

export const PlaceholderButton = styled.button`
  align-items: center;
  background: ${colors.palette.blue[500]};
  border: none;
  border-radius: ${radii.pill};
  color: ${colors.white};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-family: ${fonts.family.navigation};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  gap: 8px;
  margin-top: 18px;
  padding: 10px 18px;
  transition: background 0.15s ease;

  &:hover {
    background: ${colors.palette.blue[800]};
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const PlaceholderIcon = styled.div`
  align-items: center;
  background: ${colors.palette.blue[50]};
  border-radius: 50%;
  color: ${colors.palette.blue[600]};
  display: flex;
  height: 60px;
  justify-content: center;
  width: 60px;
`;

export const PlaceholderText = styled.p`
  margin: 0;
  max-width: 320px;
`;

export const PlaceholderTitle = styled.h2`
  color: ${colors.primary};
  font-family: ${fonts.family.navigation};
  font-size: 20px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
  margin: 14px 0 4px;
`;

export const ThreadPane = styled.div<{$isHidden: boolean}>`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;

  @media (max-width: ${breakpoints.mobile}) {
    display: ${({$isHidden}) => ($isHidden ? 'none' : 'flex')};
  }
`;
