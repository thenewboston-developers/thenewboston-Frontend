import styled from 'styled-components';

import {breakpoints, colors, fonts, radii, shadows} from 'styles';

export const Bar = styled.div`
  align-items: flex-end;
  background: ${colors.whiteHover};
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.large};
  display: flex;
  gap: 6px;
  padding: 7px 7px 7px 14px;
  position: relative;
  transition:
    background 0.15s ease,
    border-color 0.15s ease;

  &:focus-within {
    background: ${colors.white};
    border-color: ${colors.palette.blue[400]};
  }
`;

export const Count = styled.span<{$isFull: boolean}>`
  background: ${colors.white};
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.pill};
  color: ${({$isFull}) => ($isFull ? colors.accent : colors.secondary)};
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};
  line-height: 16px;
  padding: 1px 8px;
  pointer-events: none;
  position: absolute;
  right: 12px;
  top: -10px;
`;

export const Send = styled.button`
  align-items: center;
  background: ${colors.palette.blue[500]};
  border: none;
  border-radius: ${radii.medium};
  color: ${colors.white};
  cursor: pointer;
  display: flex;
  flex-shrink: 0;
  height: 36px;
  justify-content: center;
  padding: 0;
  transition: background 0.15s ease;
  width: 36px;

  &:disabled {
    cursor: default;
    opacity: 0.5;
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }

  @media (hover: hover) {
    &:hover:not(:disabled) {
      background: ${colors.palette.blue[800]};
    }
  }
`;

export const Textarea = styled.textarea`
  background: transparent;
  border: none;
  color: ${colors.primary};
  flex: 1;
  font: inherit;
  font-size: 15px;
  line-height: 22px;
  max-height: min(146px, 25dvh);
  min-height: 36px;
  min-width: 0;
  outline: none;
  overflow-y: auto;
  padding: 7px 0;
  resize: none;

  &::placeholder {
    color: ${colors.secondary};
    opacity: 1;
  }

  @media (max-width: ${breakpoints.mobile}) {
    font-size: 16px;
  }
`;
