import styled from 'styled-components';

import {SidebarContent as USidebarContent} from 'pages/Feed/Styles';
import {colors, eyebrowStyle, fonts, radii, shadows} from 'styles';

export const About = styled.section`
  border-bottom: 1px solid ${colors.borderSubtle};
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: 14px;
  padding: 20px;
`;

export const Action = styled.button<{$secondary?: boolean}>`
  align-items: center;
  background: ${({$secondary}) => ($secondary ? colors.white : colors.palette.blue[500])};
  border: 1px solid ${({$secondary}) => ($secondary ? colors.borderDarker : 'transparent')};
  border-radius: ${radii.pill};
  color: ${({$secondary}) => ($secondary ? colors.primary : colors.white)};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  gap: 6px;
  justify-content: center;
  min-height: 40px;
  padding: 6px 14px;
  text-decoration: none;

  &:hover:not(:disabled) {
    background: ${({$secondary}) => ($secondary ? colors.whiteHover : colors.palette.blue[800])};
    color: ${({$secondary}) => ($secondary ? colors.primary : colors.white)};
    text-decoration: none;
  }

  &:disabled {
    cursor: progress;
    opacity: 0.7;
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const Bar = styled.div`
  align-items: center;
  border-bottom: 1px solid ${colors.borderSubtle};
  display: flex;
  flex-shrink: 0;
  flex-wrap: wrap;
  font-family: ${fonts.family.navigation};
  justify-content: space-between;
  padding: 3px var(--thread-padding) 3px calc(var(--thread-padding) - 8px);

  > ${Action} {
    font-size: 13px;
    padding-inline: 12px;
  }
`;

export const Community = styled(USidebarContent)`
  flex: 1 0 140px;
`;

export const CommunityLabel = styled.div`
  ${eyebrowStyle};
  padding: 20px 20px 0;
`;

export const Count = styled.span`
  color: ${colors.secondary};
  font-size: 13px;
  font-variant-numeric: tabular-nums;
`;

export const Description = styled.p`
  color: ${colors.primary};
  font-size: 14px;
  line-height: 1.5;
  margin: 0;
  max-height: 30dvh;
  overflow-wrap: anywhere;
  overflow-y: auto;
  scrollbar-width: thin;
  white-space: pre-wrap;

  &:focus-visible {
    outline: 2px solid ${colors.palette.blue[500]};
    outline-offset: 3px;
  }
`;

export const Identity = styled.div<{$compact: boolean}>`
  align-items: center;
  display: flex;
  gap: 12px;
  padding-right: ${({$compact}) => ($compact ? '36px' : '0')};
`;

export const Name = styled.h2`
  color: ${colors.primary};
  font-size: 17px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
  margin: 0 0 2px;
  overflow-wrap: anywhere;
`;

// Keep the channel in view as the site-wide lists scroll. Short landscape windows can scroll both sections.
export const Panel = styled.div`
  display: flex;
  flex-direction: column;
  font-family: ${fonts.family.navigation};
  height: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
`;

export const Trigger = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${radii.small};
  color: ${colors.palette.blue[600]};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  gap: 6px;
  min-height: 44px;
  padding: 0 8px;

  &:hover {
    background: ${colors.whiteHover};
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;
