import {css} from 'styled-components';

import {
  breakpoints,
  cardStyle,
  colors,
  controlStyle,
  eyebrowStyle,
  fonts,
  hiddenScroll,
  pagePadding,
  radii,
  shadows,
} from 'styles';

export const contentWidthStyle = css`
  margin-left: auto;
  margin-right: auto;
  max-width: 1200px;
  width: 100%;
`;

export const pageStyle = css`
  ${pagePadding};
  ${hiddenScroll};
  display: flex;
  flex-direction: column;
  height: 100%;
`;

export const panelStyle = css`
  ${cardStyle};
  padding: 24px;

  @media (max-width: ${breakpoints.mini}) {
    padding: 18px;
  }
`;

export const panelTitleStyle = css`
  color: ${colors.primary};
  font-size: 17px;
  font-weight: ${fonts.weight.semiBold};
  letter-spacing: -0.01em;
  margin-bottom: 12px;
`;

export const captionStyle = css`
  ${eyebrowStyle};
`;

export const fieldControlStyle = css`
  ${controlStyle};
  display: block;
  min-height: 44px;
  padding: 10px 14px;
  width: 100%;
`;

export const helpTextStyle = css`
  color: ${colors.secondary};
  font-size: 13px;
  line-height: 1.5;
`;

export const rewardTextStyle = css`
  color: ${colors.palette.green[800]};
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
`;

// Look of the pill links in page headers, for links that act as buttons
export const linkButtonStyle = css`
  align-items: center;
  background: ${colors.white};
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.pill};
  color: ${colors.palette.blue[900]};
  display: inline-flex;
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  justify-content: center;
  min-height: 44px;
  padding: 10px 20px;
  text-align: center;
  white-space: nowrap;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: 2px solid ${colors.white};
    outline-offset: 3px;
  }

  &:hover {
    background: ${colors.palette.blue[50]};
    text-decoration: none;
  }
`;

export const textButtonStyle = css`
  background: none;
  border: none;
  border-radius: 4px;
  color: ${colors.palette.blue[600]};
  cursor: pointer;
  font-family: inherit;
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  padding: 4px;

  &:disabled {
    color: ${colors.secondary};
    cursor: default;
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }

  &:hover:not(:disabled) {
    text-decoration: underline;
  }
`;

// Keeps a label available to assistive technology while removing it from the visual layout
export const visuallyHiddenStyle = css`
  border: 0;
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
  height: 1px;
  margin: -1px;
  overflow: hidden;
  padding: 0;
  position: absolute;
  white-space: nowrap;
  width: 1px;
`;
