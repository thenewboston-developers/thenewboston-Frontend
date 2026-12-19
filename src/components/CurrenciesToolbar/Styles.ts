import styled from 'styled-components';

import UButton from 'components/Button';
import {breakpoints, colors, shadows, toolbarStyle} from 'styles';

export const Button = styled(UButton)`
  flex-shrink: 0;
  white-space: nowrap;

  @media (max-width: ${breakpoints.mini}) {
    display: none;
  }
`;

export const CompactButton = styled.button`
  align-items: center;
  background: ${colors.buttonDark};
  border: none;
  border-radius: 50%;
  color: ${colors.white};
  cursor: pointer;
  display: none;
  flex-shrink: 0;
  height: 36px;
  justify-content: center;
  outline: none;
  transition: background 0.15s ease;
  width: 36px;

  &:focus-visible {
    box-shadow:
      0 0 0 2px ${colors.white},
      ${shadows.focusRing.replace('0 0 0 2px', '0 0 0 4px')};
  }

  &:hover {
    background: ${colors.buttonDarkHover};
  }

  @media (max-width: ${breakpoints.mini}) {
    display: flex;
  }
`;

export const Container = styled.div`
  ${toolbarStyle};
  flex-shrink: 0;
  gap: 8px;

  @media (max-width: ${breakpoints.mini}) {
    padding: 0 12px;
  }
`;

// The links scroll sideways before they would push the button off a very narrow screen
export const MenuItems = styled.nav`
  align-items: center;
  display: flex;
  gap: 8px;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  @media (max-width: ${breakpoints.mini}) {
    gap: 0;
  }
`;
