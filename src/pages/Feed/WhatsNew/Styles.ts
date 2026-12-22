import {Link as ULink} from 'react-router-dom';
import styled, {css} from 'styled-components';

import {colors, fonts, radii, shadows} from 'styles';

const control = css`
  background: transparent;
  border: none;
  border-radius: ${radii.small};
  color: ${colors.palette.blue[600]};
  cursor: pointer;
  font: inherit;
  font-weight: ${fonts.weight.semiBold};

  &:hover {
    background: ${colors.whiteHover};
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

const singleLine = css`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const Action = styled.button`
  ${control};
  font-size: 13px;
  min-height: 36px;
  padding: 0 10px;
  white-space: nowrap;

  &:disabled {
    color: ${colors.secondary};
    cursor: progress;
  }
`;

export const Art = styled.img`
  border-radius: ${radii.small};
  flex-shrink: 0;
  object-fit: cover;
`;

export const Bar = styled.button`
  ${control};
  align-items: center;
  border-radius: 0;
  display: flex;
  font-size: 14px;
  gap: 8px;
  min-height: 44px;
  padding: 0 var(--feed-padding);
  width: 100%;

  &:focus-visible {
    outline: 2px solid ${colors.palette.blue[400]};
    outline-offset: -2px;
  }
`;

export const Container = styled.section<{$compact: boolean}>`
  border-bottom: 1px solid ${colors.borderSubtle};
  flex-shrink: 0;
  font-family: ${fonts.family.navigation};
  min-width: 0;
  padding: ${({$compact}) => ($compact ? '0' : '0 10px 12px')};
`;

export const Content = styled.div<{$compact: boolean}>`
  max-height: ${({$compact}) => ($compact ? 'min(34dvh, 300px)' : '50dvh')};
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: ${({$compact}) => ($compact ? '0 calc(var(--feed-padding) - 10px) 8px' : '0')};
  scrollbar-width: thin;
`;

export const Count = styled.span`
  background: ${colors.palette.blue[50]};
  border-radius: ${radii.pill};
  font-size: 12px;
  line-height: 20px;
  margin-right: auto;
  min-width: 20px;
  padding-inline: 6px;
`;

export const Detail = styled.span`
  ${singleLine};
  color: ${colors.secondary};
  display: block;
  font-size: 13px;
  line-height: 18px;
`;

export const Header = styled.div`
  align-items: center;
  display: flex;
  justify-content: space-between;
  min-height: 60px;
  padding-left: 10px;
`;

export const Heading = styled.h2`
  color: ${colors.primary};
  font-size: 16px;
  font-weight: ${fonts.weight.semiBold};
  margin: 0;
`;

export const Item = styled(ULink)`
  align-items: center;
  border-radius: ${radii.small};
  color: ${colors.primary};
  display: flex;
  gap: 10px;
  padding: 9px 10px;

  &:hover {
    background: ${colors.whiteHover};
    text-decoration: none;
  }

  &:focus-visible {
    outline: 2px solid ${colors.palette.blue[400]};
    outline-offset: -2px;
  }
`;

export const Label = styled.span`
  ${singleLine};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  line-height: 20px;
`;

export const Line = styled.span`
  align-items: center;
  display: flex;
  gap: 6px;
  justify-content: space-between;
`;

export const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const ReplyIcon = styled.span`
  align-items: center;
  background: ${colors.palette.blue[50]};
  border-radius: ${radii.small};
  color: ${colors.palette.blue[600]};
  display: flex;
  flex: 0 0 36px;
  height: 36px;
  justify-content: center;
`;

export const Text = styled.span`
  flex: 1;
  min-width: 0;
`;

export const When = styled.time`
  color: ${colors.secondary};
  flex-shrink: 0;
  font-size: 12px;
  font-weight: ${fonts.weight.regular};
`;
