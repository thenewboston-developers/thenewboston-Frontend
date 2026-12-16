import styled from 'styled-components';

import {breakpoints} from 'styles';

import {easing, fadeIn, fonts, palette} from '../theme';

// What is chosen together and what can be done with it. It stays at the bottom of the screen for as long as the card
// it belongs to is on it, so choosing on the map or in a list moves nothing.
export const Bar = styled.div`
  animation: ${fadeIn} 0.18s ${easing.out} both;
  background: rgba(13, 31, 26, 0.96);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 16px;
  bottom: 14px;
  box-shadow: 0 18px 40px -16px rgba(0, 0, 0, 0.75);
  color: ${palette.sand};
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 18px;
  outline: none;
  padding: 12px 14px;
  position: sticky;
  z-index: 5;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const BarActions = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;

  @media (max-width: ${breakpoints.mini}) {
    flex: 1 1 100%;

    > button {
      flex: 1 1 auto;
    }
  }
`;

export const BarButton = styled.button<{$tone?: 'danger' | 'go' | 'quiet'}>`
  align-items: center;
  background: ${({$tone = 'quiet'}) =>
    ({
      danger: palette.ember,
      go: `linear-gradient(180deg, #6fcf82 0%, ${palette.leaf} 100%)`,
      quiet: 'rgba(255, 255, 255, 0.1)',
    })[$tone]};
  border: 1px solid ${({$tone}) => ($tone === 'go' ? '#3f8a5a' : 'rgba(255, 255, 255, 0.16)')};
  border-radius: 10px;
  color: ${({$tone}) => ($tone === 'go' ? '#06230f' : palette.white)};
  cursor: pointer;
  display: inline-flex;
  font: 650 13.5px/1.2 ${fonts.ui};
  gap: 7px;
  justify-content: center;
  min-height: 38px;
  padding: 0 13px;
  transition: filter 0.15s ${easing.out};
  white-space: nowrap;

  &:hover:not(:disabled) {
    filter: brightness(1.1);
  }

  &:focus-visible {
    box-shadow: 0 0 0 3px rgba(246, 200, 101, 0.7);
    outline: none;
  }

  &:disabled {
    cursor: default;
    opacity: 0.45;
  }
`;

export const BarMain = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 10px 18px;
  justify-content: space-between;
`;

// One material of the whole plan's cost, with its picture
export const BarCost = styled.span`
  align-items: center;
  display: inline-flex;
  gap: 4px;
  white-space: nowrap;
`;

export const BarText = styled.div`
  display: flex;
  flex: 1 1 260px;
  flex-direction: column;
  gap: 3px;
  min-width: 0;

  strong {
    color: ${palette.white};
    font: 650 14.5px/1.3 ${fonts.ui};
  }

  span {
    color: #c9dccf;
    font: 500 12.5px/1.45 ${fonts.ui};
  }

  > span {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 12px;
  }
`;
