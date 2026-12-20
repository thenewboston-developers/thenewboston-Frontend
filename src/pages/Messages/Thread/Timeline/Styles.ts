import styled, {css} from 'styled-components';

import {Day as UDay, DayLabel as UDayLabel, DaySection as UDaySection} from 'pages/Feed/Styles';
import {breakpoints, colors, fonts, radii, shadows} from 'styles';

import {TextButton as UTextButton} from '../../Inbox/Styles';

// As wide as the feed lets its posts and the place to write them be
const contentWidth = css`
  margin-inline: auto;
  max-width: 1180px;
  width: 100%;
`;

export const Blocked = styled.div`
  align-items: center;
  background: ${colors.whiteHover};
  border-radius: ${radii.large};
  color: ${colors.secondary};
  display: flex;
  flex-wrap: wrap;
  font-size: 14px;
  gap: 4px 8px;
  justify-content: center;
  line-height: 20px;
  min-height: 52px;
  padding: 8px 14px;
  text-align: center;
`;

export const Container = styled.div`
  flex: 1;
  min-height: 0;
  position: relative;
`;

export const Day = styled(UDay)``;

export const DayLabel = styled(UDayLabel)``;

export const DaySection = styled(UDaySection)``;

export const Footer = styled.div`
  ${contentWidth};
  flex-shrink: 0;
  padding: 10px var(--thread-padding) 14px;

  @media (max-width: ${breakpoints.mobile}) {
    padding-bottom: 10px;
  }
`;

// Starts at the edge the messages under it start at
export const Intro = styled.div`
  align-items: flex-start;
  color: ${colors.secondary};
  display: flex;
  flex-direction: column;
  font-size: 14px;
  line-height: 20px;
  padding: 24px 0 8px;
`;

export const IntroName = styled.strong`
  color: ${colors.primary};
  font-family: ${fonts.family.navigation};
  font-size: 18px;
  letter-spacing: -0.02em;
  margin: 10px 0 2px;
`;

// Floats over the conversation, so nothing in it moves when it comes and goes
export const Jump = styled.button<{$isNew: boolean}>`
  align-items: center;
  background: ${({$isNew}) => ($isNew ? colors.palette.blue[500] : colors.primary)};
  border: none;
  border-radius: ${radii.pill};
  bottom: 12px;
  box-shadow: ${shadows.popover};
  color: ${colors.white};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  gap: 6px;
  left: 50%;
  padding: 9px 16px;
  position: absolute;
  transform: translateX(-50%);
  white-space: nowrap;
  z-index: 4;

  &:hover {
    background: ${({$isNew}) => ($isNew ? colors.palette.blue[800] : colors.buttonDarkHover)};
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const List = styled.div`
  ${contentWidth};
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  margin-top: auto;
  padding: 4px var(--thread-padding) 10px;
`;

// The room for it is always there, so the conversation does not grow while older messages are on their way
export const Older = styled.div`
  align-items: center;
  display: flex;
  height: 36px;
  justify-content: center;
`;

export const TextButton = styled(UTextButton)``;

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
