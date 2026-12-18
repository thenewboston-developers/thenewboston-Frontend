import styled from 'styled-components';

import {breakpoints, colors, fonts, radii, shadows} from 'styles';

import {TextButton as UTextButton} from '../../Inbox/Styles';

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

// Stays at the top of the view while its day is read
export const Day = styled.div`
  display: flex;
  justify-content: center;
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
  padding-top: 16px;
`;

export const Footer = styled.div`
  flex-shrink: 0;
  padding: 10px var(--thread-padding) 14px;

  @media (max-width: ${breakpoints.mobile}) {
    padding-bottom: 10px;
  }
`;

export const Intro = styled.div`
  align-items: center;
  color: ${colors.secondary};
  display: flex;
  flex-direction: column;
  font-size: 14px;
  line-height: 20px;
  padding: 24px 12px 8px;
  text-align: center;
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
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  margin: auto auto 0;
  max-width: 860px;
  padding: 4px var(--thread-padding) 10px;
  width: 100%;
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
