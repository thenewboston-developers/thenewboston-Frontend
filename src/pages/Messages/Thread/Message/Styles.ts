import styled from 'styled-components';

import {Container as Video} from 'components/Post/PostVideo/Styles';
import {colors, fonts, radii, shadows} from 'styles';

// Shown while the pointer is on the message or the keyboard is in it, and always where there is no pointer to hover
export const Actions = styled.div`
  align-self: center;
  flex-shrink: 0;
  opacity: 0;
  transition: opacity 0.15s ease;

  &:focus-within,
  &:has([aria-expanded='true']) {
    opacity: 1;
  }

  @media (hover: none) {
    opacity: 1;
  }
`;

export const Bubble = styled.div<{$isOwn: boolean; $isPending?: boolean}>`
  background: ${({$isOwn}) => ($isOwn ? colors.palette.blue[500] : colors.whiteHover)};
  border-radius: 18px;
  color: ${({$isOwn}) => ($isOwn ? colors.white : colors.primary)};
  font-size: 15px;
  line-height: 21px;
  max-width: min(560px, 78%);
  min-width: 0;
  opacity: ${({$isPending}) => ($isPending ? 0.6 : 1)};
  overflow-wrap: anywhere;
  padding: 8px 14px;
  white-space: pre-wrap;

  /* Links are written in the color of the text around them, which is legible on both grounds */
  a,
  a:hover {
    color: inherit;
    text-decoration: underline;
  }

  ${Video} {
    border-radius: ${radii.medium};
    margin: 8px 0 2px;
    max-width: 100%;
    width: 400px;
  }
`;

export const Container = styled.div<{$isContinuation: boolean}>`
  margin-top: ${({$isContinuation}) => ($isContinuation ? '2px' : '12px')};
  min-width: 0;

  &:hover ${Actions} {
    opacity: 1;
  }
`;

export const Edited = styled.span`
  font-size: 12px;
  opacity: 0.7;
  white-space: nowrap;
`;

export const Failed = styled.span`
  color: ${colors.accent};
`;

export const Line = styled.div<{$isOwn: boolean}>`
  align-items: flex-end;
  display: flex;
  gap: 4px;
  justify-content: ${({$isOwn}) => ($isOwn ? 'flex-end' : 'flex-start')};
`;

export const Meta = styled.div<{$isOwn: boolean}>`
  align-items: center;
  color: ${colors.secondary};
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  gap: 2px 8px;
  justify-content: ${({$isOwn}) => ($isOwn ? 'flex-end' : 'flex-start')};
  line-height: 16px;
  margin-top: 3px;
  padding: 0 6px;
`;

export const MetaButton = styled.button`
  background: transparent;
  border: none;
  border-radius: ${radii.small};
  color: ${colors.palette.blue[600]};
  cursor: pointer;
  font: inherit;
  font-weight: ${fonts.weight.semiBold};
  padding: 0 2px;

  &:hover {
    text-decoration: underline;
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const Transfer = styled.div`
  align-items: center;
  display: flex;
  font-size: 16px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};
  gap: 8px;
  padding: 4px 0;

  svg {
    flex-shrink: 0;
  }
`;
