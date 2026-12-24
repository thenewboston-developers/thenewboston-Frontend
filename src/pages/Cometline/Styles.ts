import styled, {css} from 'styled-components';

import {fonts} from 'styles';

import {night} from './theme';

export const card = css`
  background: ${night.surface};
  border: 1px solid ${night.line};
  border-radius: 20px;
  color: ${night.ink};
  padding: 18px;
`;

export const caption = css`
  color: ${night.quiet};
  font-size: 11px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: 0.1em;
  line-height: 1.5;
  text-transform: uppercase;
`;

export const focusRing = css`
  &:focus-visible {
    outline: 3px solid #ffffff;
    outline-offset: 2px;
  }
`;

export const CoinDot = styled.span`
  background: radial-gradient(circle, #5df0b0 0 38%, #e6fff4 40% 52%, #5df0b0 54%);
  border-radius: 50%;
  box-shadow: 0 0 8px ${night.green}80;
  display: inline-block;
  flex-shrink: 0;
  height: 14px;
  width: 14px;
`;

export const Heading = styled.h2`
  color: ${night.ink};
  font-size: 16px;
  font-weight: ${fonts.weight.semiBold};
  margin: 0;
`;

export const PrimaryButton = styled.button`
  ${focusRing};
  align-items: center;
  background: ${night.green};
  border: 0;
  border-radius: 999px;
  color: ${night.greenInk};
  cursor: pointer;
  display: inline-flex;
  font: ${fonts.weight.bold} 16px/1.3 ${fonts.family.default};
  gap: 8px;
  justify-content: center;
  min-height: 48px;
  padding: 0 24px;

  &:hover {
    background: #5debaf;
  }

  &:disabled {
    cursor: default;
    opacity: 0.6;
  }
`;

export const QuietButton = styled.button`
  ${focusRing};
  align-items: center;
  background: #ffffff12;
  border: 1px solid ${night.lineStrong};
  border-radius: 999px;
  color: ${night.ink};
  cursor: pointer;
  display: inline-flex;
  font: ${fonts.weight.semiBold} 14px/1.3 ${fonts.family.default};
  gap: 8px;
  justify-content: center;
  min-height: 44px;
  padding: 0 18px;

  &:hover {
    background: #ffffff21;
  }

  &:disabled {
    cursor: default;
    opacity: 0.6;
  }
`;
