import {Link as ULink} from 'react-router-dom';
import styled from 'styled-components';

import {breakpoints, colors, fonts} from 'styles';

export const HEIGHT = 48;

export const Container = styled.nav`
  display: flex;
  height: ${HEIGHT}px;
  overflow-x: auto;
  padding: 0 8px;
  position: relative;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  @media (max-width: ${breakpoints.mini}) {
    padding: 0 4px;
  }
`;

// The line under the open section is drawn inside the link, so the row needs no room for it
export const Section = styled(ULink)<{$isActive: boolean}>`
  align-items: center;
  color: ${({$isActive}) => ($isActive ? colors.primary : colors.secondary)};
  display: flex;
  flex: 1 0 auto;
  font-size: 14px;
  font-weight: ${({$isActive}) => ($isActive ? fonts.weight.semiBold : fonts.weight.medium)};
  gap: 7px;
  justify-content: center;
  outline: none;
  padding: 0 14px;
  position: relative;
  transition: color 0.15s ease;
  white-space: nowrap;

  &::after {
    background: ${({$isActive}) => ($isActive ? colors.accent : 'transparent')};
    border-radius: 3px 3px 0 0;
    bottom: 0;
    content: '';
    height: 3px;
    left: 12px;
    position: absolute;
    right: 12px;
    transition: background 0.15s ease;
  }

  &:focus-visible {
    box-shadow: inset 0 0 0 2px ${colors.palette.blue[500]};
  }

  &:hover {
    color: ${colors.primary};
    text-decoration: none;
  }

  @media (hover: hover) {
    &:hover::after {
      background: ${({$isActive}) => ($isActive ? colors.accent : colors.borderDarker)};
    }
  }

  @media (max-width: ${breakpoints.mini}) {
    padding: 0 12px;

    svg {
      display: none;
    }
  }
`;
