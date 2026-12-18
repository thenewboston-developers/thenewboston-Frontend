import styled, {css} from 'styled-components';

import {breakpoints, colors, fonts, radii, shadows} from 'styles';

const buttonStyle = css`
  border: none;
  border-radius: ${radii.pill};
  cursor: pointer;
  flex-shrink: 0;
  font: inherit;
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  padding: 6px 14px;
  transition: background 0.15s ease;

  &:disabled {
    cursor: default;
    opacity: 0.5;
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const Button = styled.button`
  ${buttonStyle};
  background: transparent;
  color: ${colors.secondary};

  &:hover {
    background: ${colors.whiteHover};
    color: ${colors.primary};
  }
`;

export const Container = styled.div`
  background: ${colors.white};
  border: 1px solid ${colors.palette.blue[400]};
  border-radius: ${radii.large};
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-width: 560px;
  padding: 8px 8px 8px 14px;
  width: 100%;
`;

export const Footer = styled.div`
  align-items: center;
  display: flex;
  gap: 4px;
`;

export const Help = styled.span<{$isError: boolean}>`
  color: ${({$isError}) => ($isError ? colors.accent : colors.secondary)};
  flex: 1;
  font-size: 12px;
  line-height: 16px;
  min-width: 0;
`;

export const Save = styled.button`
  ${buttonStyle};
  background: ${colors.palette.blue[500]};
  color: ${colors.white};

  &:hover:not(:disabled) {
    background: ${colors.palette.blue[800]};
  }
`;

export const Textarea = styled.textarea`
  background: transparent;
  border: none;
  color: ${colors.primary};
  font: inherit;
  font-size: 15px;
  line-height: 21px;
  max-height: min(210px, 35dvh);
  min-width: 0;
  outline: none;
  overflow-y: auto;
  padding: 2px 0;
  resize: none;

  @media (max-width: ${breakpoints.mobile}) {
    font-size: 16px;
  }
`;
