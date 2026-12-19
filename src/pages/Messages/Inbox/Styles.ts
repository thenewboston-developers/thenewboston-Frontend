import {Link} from 'react-router-dom';
import styled from 'styled-components';

import {breakpoints, colors, fonts, radii, shadows} from 'styles';

export const Container = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
`;

export const EmptyGroup = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${radii.medium};
  color: ${colors.secondary};
  cursor: pointer;
  display: flex;
  font: inherit;
  font-size: 14px;
  gap: 12px;
  min-height: 40px;
  padding: 8px 14px;
  width: 100%;

  &:hover {
    background: ${colors.whiteHover};
    color: ${colors.primary};
  }
`;

export const Header = styled.header`
  align-items: center;
  border-bottom: 1px solid ${colors.borderSubtle};
  display: flex;
  flex-shrink: 0;
  gap: 8px;
  height: 72px;
  justify-content: space-between;
  padding: 0 12px 0 20px;

  @media (max-width: ${breakpoints.mobile}) {
    height: 62px;
    padding-left: 16px;
  }
`;

export const IconButton = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: 50%;
  color: ${colors.secondary};
  cursor: pointer;
  display: flex;
  flex-shrink: 0;
  height: 40px;
  justify-content: center;
  padding: 0;
  transition:
    background 0.15s ease,
    color 0.15s ease;
  width: 40px;

  &:hover {
    background: ${colors.whiteHover};
    color: ${colors.primary};
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const List = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 8px;
  scrollbar-color: ${colors.borderDarker} transparent;
  scrollbar-width: thin;
`;

export const More = styled.div`
  align-items: center;
  display: flex;
  height: 36px;
  justify-content: center;
`;

export const Name = styled.span<{$isUnread: boolean}>`
  color: ${colors.primary};
  font-family: ${fonts.family.navigation};
  font-size: 15px;
  font-weight: ${({$isUnread}) => ($isUnread ? fonts.weight.bold : fonts.weight.semiBold)};
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const Notice = styled.div`
  align-items: center;
  color: ${colors.secondary};
  display: flex;
  flex-direction: column;
  font-size: 14px;
  gap: 6px;
  line-height: 20px;
  padding: 18px 12px;
  text-align: center;
`;

export const NoticeTitle = styled.strong`
  color: ${colors.primary};
  font-family: ${fonts.family.navigation};
  font-size: 14px;
`;

export const Online = styled.span`
  background: ${colors.palette.green[600]};
  border: 2px solid ${colors.white};
  border-radius: 50%;
  bottom: 0;
  height: 13px;
  position: absolute;
  right: 0;
  width: 13px;
`;

export const Portrait = styled.span`
  flex-shrink: 0;
  position: relative;
`;

export const Preview = styled.span<{$isUnread: boolean}>`
  color: ${({$isUnread}) => ($isUnread ? colors.primary : colors.secondary)};
  flex: 1;
  font-size: 14px;
  font-weight: ${({$isUnread}) => ($isUnread ? fonts.weight.semiBold : fonts.weight.regular)};
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const RoomName = styled(Name)`
  flex: 1;
  font-size: 14px;
`;

export const Row = styled(Link)<{$isActive: boolean}>`
  align-items: center;
  background: ${({$isActive}) => ($isActive ? colors.palette.blue[50] : 'transparent')};
  border-radius: ${radii.medium};
  color: inherit;
  display: flex;
  gap: 12px;
  padding: 8px 12px;
  text-decoration: none;
  transition: background 0.15s ease;

  &:hover {
    background: ${({$isActive}) => ($isActive ? colors.palette.blue[50] : colors.whiteHover)};
    color: inherit;
    text-decoration: none;
  }

  &:focus-visible {
    box-shadow: inset ${shadows.focusRing};
    outline: none;
  }
`;

export const RowLine = styled.span`
  align-items: center;
  display: flex;
  gap: 8px;
  justify-content: space-between;
  /* The same height with and without the count of unread messages */
  min-height: 22px;
`;

export const RowText = styled.span`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
`;

export const Section = styled.h2`
  align-items: center;
  color: ${colors.secondary};
  display: flex;
  font-family: ${fonts.family.navigation};
  font-size: 12px;
  font-weight: ${fonts.weight.bold};
  justify-content: space-between;
  letter-spacing: 0.04em;
  margin: 0;
  padding-left: 12px;
  text-transform: uppercase;

  &:not(:first-child) {
    border-top: 1px solid ${colors.borderSubtle};
    margin-top: 12px;
    padding-top: 6px;
  }
`;

export const Shortcut = styled(Row)`
  font-family: ${fonts.family.navigation};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  min-height: 40px;
  padding-inline: 14px;

  > svg {
    color: ${({$isActive}) => ($isActive ? colors.palette.blue[600] : colors.secondary)};
    flex-shrink: 0;
  }
`;

export const TextButton = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${radii.pill};
  color: ${colors.palette.blue[600]};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  gap: 6px;
  padding: 8px;

  &:hover {
    background: ${colors.palette.blue[50]};
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const Time = styled.span<{$isUnread: boolean}>`
  color: ${({$isUnread}) => ($isUnread ? colors.palette.blue[600] : colors.secondary)};
  flex-shrink: 0;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  font-weight: ${({$isUnread}) => ($isUnread ? fonts.weight.semiBold : fonts.weight.regular)};
`;

export const Title = styled.h1`
  color: ${colors.primary};
  font-family: ${fonts.family.navigation};
  font-size: 20px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.03em;
  margin: 0;
`;

export const Unread = styled.span`
  align-items: center;
  background: ${colors.palette.blue[500]};
  border-radius: ${radii.pill};
  color: ${colors.white};
  display: inline-flex;
  flex-shrink: 0;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};
  height: 20px;
  justify-content: center;
  line-height: 1;
  min-width: 20px;
  padding: 0 6px;
`;

export const UnreadDot = styled.span`
  background: ${colors.palette.blue[500]};
  border-radius: 50%;
  flex-shrink: 0;
  height: 9px;
  width: 9px;
`;
