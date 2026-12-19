import styled from 'styled-components';

import {Container as Video} from 'components/Post/PostVideo/Styles';
import {colors, fonts, radii, shadows} from 'styles';

export const Actions = styled.div`
  align-self: center;
  display: flex;
  flex-shrink: 0;
`;

export const Bubble = styled.div<{$isOwn: boolean; $isPending?: boolean}>`
  background: ${({$isOwn}) => ($isOwn ? colors.palette.blue[50] : colors.whiteHover)};
  border-radius: 18px;
  color: ${colors.primary};
  font-size: 15px;
  line-height: 21px;
  max-width: min(560px, 78%);
  min-width: 0;
  opacity: ${({$isPending}) => ($isPending ? 0.6 : 1)};
  overflow-wrap: anywhere;
  padding: 8px 14px;
  white-space: pre-wrap;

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

  /* Show the filled bookmark even when other actions are tucked away. Touch controls stay visible. */
  @media (hover: hover) and (pointer: fine) {
    &:not(:hover, :focus-within) ${Actions} > button:not([aria-pressed='true'], [aria-expanded='true']) {
      opacity: 0;
    }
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
  flex-direction: ${({$isOwn}) => ($isOwn ? 'row-reverse' : 'row')};
  gap: 4px;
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
