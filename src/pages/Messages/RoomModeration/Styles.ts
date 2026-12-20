import styled from 'styled-components';

import {colors, controlStyle, fonts, radii, shadows} from 'styles';

export const Card = styled.article`
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.medium};
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding: 12px;
`;

export const CardActions = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 2px 4px;
  margin: 0 -8px -6px;
`;

export const CardHead = styled.div`
  align-items: center;
  display: flex;
  gap: 8px;
  min-width: 0;
`;

export const Choice = styled.button<{$isActive: boolean}>`
  background: ${({$isActive}) => ($isActive ? colors.palette.blue[500] : colors.white)};
  border: 1px solid ${({$isActive}) => ($isActive ? colors.palette.blue[500] : colors.borderSubtle)};
  border-radius: ${radii.pill};
  color: ${({$isActive}) => ($isActive ? colors.white : colors.primary)};
  cursor: pointer;
  font: inherit;
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  min-height: 38px;
  padding: 7px 14px;
  transition:
    background 0.15s ease,
    border-color 0.15s ease;

  &:disabled {
    cursor: default;
    opacity: 0.6;
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }

  @media (hover: hover) {
    &:hover:not(:disabled) {
      border-color: ${colors.palette.blue[500]};
    }
  }
`;

export const Choices = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

export const Line = styled.div`
  align-items: baseline;
  display: flex;
  gap: 10px;
  line-height: 20px;
  min-width: 0;
  padding: 5px 0;

  > span:first-child {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }
`;

export const Note = styled.span`
  color: ${colors.secondary};
  display: block;
  font-size: 13px;
  line-height: 18px;
  overflow-wrap: anywhere;
`;

// What was written in the message, kept short: the conversation has the whole of it
export const Quote = styled.blockquote`
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
  border-left: 3px solid ${colors.borderSubtle};
  color: ${colors.primary};
  display: -webkit-box;
  line-height: 20px;
  margin: 0;
  overflow: hidden;
  overflow-wrap: anywhere;
  padding-left: 10px;
  white-space: pre-wrap;
`;

export const Reasons = styled.ul`
  color: ${colors.secondary};
  display: flex;
  flex-direction: column;
  font-size: 13px;
  gap: 2px;
  line-height: 18px;
  list-style: none;
  margin: 0;
  overflow-wrap: anywhere;
  padding: 0;

  strong {
    color: ${colors.primary};
    font-weight: ${fonts.weight.semiBold};
  }
`;

export const Row = styled.div`
  align-items: center;
  display: flex;
  gap: 10px;
  min-height: 52px;
  min-width: 0;
  padding: 4px 0;
`;

export const RowText = styled.div`
  flex: 1;
  min-width: 0;
`;

export const Tab = styled.button<{$isActive: boolean}>`
  background: transparent;
  border: none;
  border-bottom: 2px solid ${({$isActive}) => ($isActive ? colors.palette.blue[500] : 'transparent')};
  color: ${({$isActive}) => ($isActive ? colors.primary : colors.secondary)};
  cursor: pointer;
  font: inherit;
  font-weight: ${fonts.weight.semiBold};
  margin-bottom: -1px;
  min-height: 42px;
  padding: 8px 4px;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }

  @media (hover: hover) {
    &:hover {
      color: ${colors.primary};
    }
  }
`;

// How many reports are waiting, on the tab that has them
export const TabCount = styled.span`
  background: ${colors.palette.red[600]};
  border-radius: ${radii.pill};
  color: ${colors.white};
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  line-height: 16px;
  margin-left: 6px;
  padding: 1px 7px;
`;

export const Tabs = styled.div`
  border-bottom: 1px solid ${colors.borderSubtle};
  display: flex;
  gap: 18px;
  margin: -6px 0 0;
`;

export const Textarea = styled.textarea`
  ${controlStyle};
  font: inherit;
  font-size: 16px;
  min-height: 76px;
  padding: 10px 12px;
  resize: vertical;
  width: 100%;
`;

export const Thumb = styled.img`
  border-radius: ${radii.small};
  height: 56px;
  object-fit: cover;
  width: 56px;
`;

export const Thumbs = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

export const Time = styled.time`
  color: ${colors.secondary};
  flex-shrink: 0;
  font-size: 12px;
  margin-left: auto;
  white-space: nowrap;
`;
