import UMdiIcon from '@mdi/react';
import styled, {css} from 'styled-components';

import {breakpoints, cardStyle, colors, controlStyle, fonts, shadows} from 'styles';

// The rows fill the card to its rounded corners, which clip their backgrounds
export const Card = styled.div`
  ${cardStyle};
  overflow: hidden;
`;

export const ClearSearchButton = styled.button`
  align-items: center;
  background: none;
  border: none;
  border-radius: 50%;
  color: ${colors.secondary};
  cursor: pointer;
  display: flex;
  height: 28px;
  justify-content: center;
  outline: none;
  padding: 0;
  position: absolute;
  right: 6px;
  top: 50%;
  transform: translateY(-50%);
  transition:
    background 0.15s ease,
    color 0.15s ease;
  width: 28px;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
  }

  &:hover {
    background: ${colors.whiteHover};
    color: ${colors.primary};
  }
`;

// On a phone the page has no padding of its own, the gutters line the tab up with the top of the profile
export const Container = styled.div`
  margin: 0 auto;
  max-width: 720px;
  width: 100%;

  @media (max-width: ${breakpoints.mini}) {
    width: calc(100% - 48px);
  }
`;

export const MoreButton = styled.button`
  background: none;
  border: none;
  border-top: 1px solid ${colors.borderSubtle};
  color: ${colors.primary};
  cursor: pointer;
  font-family: ${fonts.family.default};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  min-height: 48px;
  outline: none;
  width: 100%;

  &:focus-visible {
    box-shadow: inset ${shadows.focusRing};
  }

  &:hover {
    background: ${colors.palette.gray[50]};
  }
`;

// The rows of the previous search stay in place while the next ones are on their way
export const Results = styled.div<{$isLoading: boolean}>`
  transition: opacity 0.15s ease;

  ${({$isLoading}) =>
    $isLoading &&
    css`
      opacity: 0.5;
      pointer-events: none;
    `}
`;

export const Rows = styled.ul<{$isContinued?: boolean}>`
  border-top: ${({$isContinued}) => ($isContinued ? `1px solid ${colors.borderSubtle}` : 'none')};
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const Search = styled.div`
  min-width: 0;
  position: relative;
  width: 260px;

  @media (max-width: ${breakpoints.mini}) {
    width: 100%;
  }
`;

export const SearchIcon = styled(UMdiIcon)`
  color: ${colors.secondary};
  left: 12px;
  pointer-events: none;
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
`;

export const SearchInput = styled.input<{$hasValue: boolean}>`
  ${controlStyle};
  height: 40px;
  padding: ${({$hasValue}) => ($hasValue ? '0 38px' : '0 14px 0 38px')};
  text-overflow: ellipsis;
  width: 100%;
`;
