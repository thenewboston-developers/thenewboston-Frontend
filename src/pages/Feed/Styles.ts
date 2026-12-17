import styled, {css} from 'styled-components';

import {breakpoints, colors, fonts, radii, shadows} from 'styles';

const contentWidth = css`
  margin: 0 auto;
  max-width: 1180px;
  padding-inline: var(--feed-padding);
  width: 100%;
`;

const buttonStyle = css`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${radii.pill};
  color: ${colors.secondary};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  font: inherit;
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  gap: 6px;
  justify-content: center;
  padding: 0;

  &:hover {
    background: ${colors.whiteHover};
    color: ${colors.primary};
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const Action = styled.button`
  ${buttonStyle};
  color: ${colors.palette.blue[600]};
  padding: 8px 14px;
`;

export const Container = styled.div`
  --feed-padding: clamp(14px, 2vw, 32px);
  background: ${colors.white};
  display: flex;
  height: 100%;
  overflow: hidden;
`;

export const Conversation = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
`;

export const Day = styled.div`
  align-items: center;
  color: ${colors.secondary};
  display: flex;
  font-family: ${fonts.family.navigation};
  font-size: 12px;
  font-weight: ${fonts.weight.semiBold};
  gap: 14px;
  margin: 4px 0 6px;

  &::before,
  &::after {
    background: ${colors.borderSubtle};
    content: '';
    flex: 1;
    height: 1px;
  }
`;

export const Drawer = styled.dialog`
  background: ${colors.white};
  border: none;
  box-shadow: ${shadows.popover};
  height: 100dvh;
  inset: 0 0 0 auto;
  margin: 0;
  max-height: 100%;
  max-width: 90%;
  padding: 0;
  width: 320px;

  &::backdrop {
    background: rgb(13 17 23 / 40%);
  }
`;

export const Footer = styled.div`
  background: ${colors.white};
  border-top: 1px solid ${colors.borderSubtle};
  max-height: 60%;
  overflow-y: auto;
  padding: 14px 0 18px;

  @media (max-width: ${breakpoints.mobile}) {
    padding: 10px 0;
  }
`;

export const FooterContent = styled.div`
  ${contentWidth};
`;

export const Header = styled.header`
  align-items: center;
  border-bottom: 1px solid ${colors.borderSubtle};
  display: flex;
  flex-shrink: 0;
  gap: 16px;
  height: 72px;
  justify-content: space-between;
  padding: 0 var(--feed-padding);

  @media (max-width: ${breakpoints.mobile}) {
    gap: 8px;
    height: 62px;
  }
`;

export const IconButton = styled.button`
  ${buttonStyle};
  height: 40px;
  width: 40px;
`;

export const Close = styled(IconButton)`
  position: absolute;
  right: 12px;
  top: 16px;
`;

export const Jump = styled.button`
  ${buttonStyle};
  background: ${colors.primary};
  bottom: 14px;
  box-shadow: ${shadows.popover};
  color: ${colors.white};
  left: 50%;
  padding: 10px 16px;
  position: absolute;
  transform: translateX(-50%);
  white-space: nowrap;

  &:hover {
    background: ${colors.buttonDarkHover};
    color: ${colors.white};
  }
`;

export const List = styled.div`
  ${contentWidth};
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: 2px;
  margin-top: auto;
  padding-block: 18px 12px;
`;

export const Sidebar = styled.aside`
  border-left: 1px solid ${colors.borderSubtle};
  flex: 0 0 268px;
  min-width: 0;

  @media (min-width: ${breakpoints.largeDesktop}) {
    flex-basis: 300px;
  }
`;

export const Status = styled.div`
  align-items: center;
  color: ${colors.secondary};
  display: flex;
  font-size: 14px;
  gap: 8px;
  justify-content: center;
  min-height: 36px;
`;

export const Timeline = styled.div`
  flex: 1;
  min-height: 0;
  position: relative;
`;

export const Title = styled.h1`
  align-items: center;
  color: ${colors.primary};
  display: flex;
  font-family: ${fonts.family.navigation};
  font-size: 18px;
  font-weight: ${fonts.weight.bold};
  gap: 6px;
  letter-spacing: -0.03em;
  margin: 0;

  svg {
    color: ${colors.secondary};
  }

  @media (max-width: ${breakpoints.mini}) {
    font-size: 16px;
    gap: 3px;
  }
  @media (max-width: 359px) {
    display: none;
  }
`;

export const Topic = styled.span`
  border-left: 1px solid ${colors.borderDarker};
  color: ${colors.secondary};
  font-family: ${fonts.family.navigation};
  font-size: 14px;
  margin-right: auto;
  padding-left: 16px;
  white-space: nowrap;

  @media (max-width: 1180px) {
    display: none;
  }
`;

export const Viewport = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow-anchor: none;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-color: ${colors.borderDarker} transparent;
  scrollbar-width: thin;

  &:focus-visible {
    outline: 2px solid ${colors.palette.blue[400]};
    outline-offset: -2px;
  }
`;
