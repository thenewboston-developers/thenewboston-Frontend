import {Link as ULink} from 'react-router-dom';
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

export const Back = styled(ULink)`
  ${buttonStyle};
  display: none;
  height: 36px;
  width: 32px;

  @media (max-width: ${breakpoints.mobile}) {
    display: inline-flex;
  }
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

// Stays at the top of the view while its day is read
export const Day = styled.div`
  display: flex;
  justify-content: center;
  margin-bottom: 2px;
  pointer-events: none;
  position: sticky;
  top: 8px;
  z-index: 2;
`;

export const DayLabel = styled.span`
  background: ${colors.white};
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.pill};
  color: ${colors.secondary};
  font-family: ${fonts.family.navigation};
  font-size: 12px;
  font-weight: ${fonts.weight.semiBold};
  line-height: 16px;
  padding: 4px 12px;
`;

export const DaySection = styled.section`
  min-width: 0;
  padding-top: 18px;
  position: relative;

  /* The line behind the label, which stays where the day starts while the label moves along */
  &::before {
    background: ${colors.borderSubtle};
    content: '';
    height: 1px;
    inset: 31px 0 auto;
    position: absolute;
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
  position: relative;
  z-index: 5;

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
  top: 11px;
  z-index: 1;
`;

export const Intro = styled.div`
  color: ${colors.secondary};
  font-size: 14px;
  padding: 24px 0 8px;
`;

export const IntroIcon = styled.div`
  align-items: center;
  background: ${colors.palette.blue[50]};
  border-radius: 50%;
  color: ${colors.palette.blue[600]};
  display: flex;
  height: 52px;
  justify-content: center;
  width: 52px;
`;

export const IntroTitle = styled.h2`
  color: ${colors.primary};
  font-family: ${fonts.family.navigation};
  font-size: 22px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
  margin: 12px 0 4px;
`;

// These float over the conversation, so nothing in it moves when they come and go
const floatingButtonStyle = css`
  ${buttonStyle};
  box-shadow: ${shadows.popover};
  color: ${colors.white};
  left: 50%;
  padding: 10px 16px;
  position: absolute;
  transform: translateX(-50%);
  white-space: nowrap;
  z-index: 4;
`;

export const Jump = styled.button<{$isNew: boolean}>`
  ${floatingButtonStyle};
  background: ${({$isNew}) => ($isNew ? colors.palette.blue[500] : colors.primary)};
  bottom: 14px;

  &:hover {
    background: ${({$isNew}) => ($isNew ? colors.palette.blue[800] : colors.buttonDarkHover)};
    color: ${colors.white};
  }
`;

export const List = styled.div`
  ${contentWidth};
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  min-height: 100%;
  padding-block: 18px 16px;

  /* Bottom-align short conversations without moving the list itself when the first page arrives. */
  > :first-child {
    margin-top: auto;
  }
`;

export const Missed = styled.button`
  ${floatingButtonStyle};
  background: ${colors.palette.blue[500]};
  top: 6px;

  &:hover {
    background: ${colors.palette.blue[800]};
    color: ${colors.white};
  }
`;

export const OnlineButton = styled.button`
  ${buttonStyle};
  height: 40px;
  min-width: 60px;
  padding: 0 6px;

  @media (max-width: ${breakpoints.mini}) {
    min-width: 32px;
    padding: 0;
  }
`;

export const OnlineCount = styled.span`
  align-items: center;
  display: flex;
  font-variant-numeric: tabular-nums;
  gap: 5px;

  @media (max-width: ${breakpoints.mini}) {
    display: none;
  }

  &::before {
    background: ${colors.palette.green[600]};
    border-radius: 50%;
    content: '';
    height: 8px;
    width: 8px;
  }
`;

export const Sidebar = styled.aside`
  border-left: 1px solid ${colors.borderSubtle};
  flex: 0 0 268px;
  min-width: 0;

  @media (min-width: ${breakpoints.largeDesktop}) {
    flex-basis: 300px;
  }
`;

export const SidebarContent = styled.div`
  background: ${colors.white};
  font-family: ${fonts.family.navigation};
  height: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-color: ${colors.borderDarker} transparent;
  scrollbar-width: thin;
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

export const TextButton = styled.button`
  ${buttonStyle};
  color: ${colors.palette.blue[600]};
  padding: 8px 14px;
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

// The same line as the one a day starts with, in the color of what is new
export const UnreadLine = styled.div`
  align-items: center;
  color: ${colors.accent};
  display: flex;
  font-family: ${fonts.family.navigation};
  font-size: 11px;
  font-weight: ${fonts.weight.bold};
  gap: 10px;
  line-height: 16px;
  margin: 8px 0 -4px;
  text-transform: uppercase;

  &::before {
    background: ${colors.accent};
    content: '';
    flex: 1;
    height: 1px;
    opacity: 0.45;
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
