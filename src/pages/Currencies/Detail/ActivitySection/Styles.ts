import {Link} from 'react-router-dom';
import styled, {css} from 'styled-components';

import {breakpoints, cardStyle, colors, eyebrowStyle, fonts, radii, shadows} from 'styles';
import {segmentedTrackStyle, segmentStyle} from 'styles/trading';

type ActivityTone = 'buy' | 'mint' | 'sell' | 'transfer';

const BADGE_SIZE = 20;
const META_DOT_WIDTH = 14;
const BADGE_TONES: Record<ActivityTone, ReturnType<typeof css>> = {
  buy: css`
    background: ${colors.palette.green[50]};
    color: ${colors.palette.green[800]};
  `,
  mint: css`
    background: ${colors.palette.gray[200]};
    color: ${colors.palette.gray[800]};
  `,
  sell: css`
    background: ${colors.palette.red[50]};
    color: ${colors.palette.red[800]};
  `,
  transfer: css`
    background: ${colors.palette.blue[50]};
    color: ${colors.palette.blue[600]};
  `,
};

const buttonMixin = css`
  background: ${colors.white};
  border: 1px solid ${colors.borderDarker};
  border-radius: ${radii.medium};
  color: ${colors.primary};
  cursor: pointer;
  font-family: ${fonts.family.default};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  height: 40px;
  outline: none;
  padding: 0 18px;
  transition: background 0.15s ease;

  &:disabled {
    color: ${colors.secondary};
    cursor: default;
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
  }

  &:hover:not(:disabled) {
    background: ${colors.whiteHover};
  }
`;

export const Amount = styled.div`
  color: ${colors.primary};
  flex-shrink: 0;
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};
  line-height: 1.4;
  text-align: right;
  white-space: nowrap;
`;

export const AmountTicker = styled.span`
  color: ${colors.secondary};
  font-size: 12px;
  font-weight: ${fonts.weight.medium};
  margin-left: 4px;
`;

export const AvatarLink = styled(Link)`
  border-radius: 50%;
  display: block;
  flex-shrink: 0;
  position: relative;
`;

export const Body = styled.div`
  flex: 1;
  min-width: 0;
`;

export const Container = styled.section`
  ${cardStyle};
  min-width: 0;
  padding: 16px 12px 12px;
`;

export const Count = styled.div`
  color: ${colors.secondary};
  font-size: 13px;
  font-variant-numeric: tabular-nums;
`;

export const Empty = styled.div`
  align-items: center;
  display: flex;
  flex-direction: column;
  padding: 40px 16px 48px;
  text-align: center;
`;

export const EmptyIcon = styled.div`
  align-items: center;
  background: ${colors.whiteHover};
  border-radius: 50%;
  color: ${colors.secondary};
  display: flex;
  height: 52px;
  justify-content: center;
  margin-bottom: 16px;
  width: 52px;
`;

export const EmptyText = styled.p`
  color: ${colors.secondary};
  font-size: 14px;
  line-height: 1.6;
  margin: 6px 0 0;
  max-width: 360px;
`;

export const EmptyTitle = styled.h3`
  color: ${colors.primary};
  font-size: 16px;
  font-weight: ${fonts.weight.semiBold};
`;

export const Filter = styled.button<{$active: boolean}>`
  ${segmentStyle};
  gap: 6px;
`;

export const FilterCount = styled.span`
  font-size: 12px;
  font-weight: ${fonts.weight.medium};
  opacity: 0.7;
`;

export const Filters = styled.div`
  ${segmentedTrackStyle};
`;

export const Footer = styled.div`
  align-items: center;
  border-top: 1px solid ${colors.borderSubtle};
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: space-between;
  margin: 8px 12px 0;
  min-height: 60px;
  padding: 10px 0 0;
`;

export const Group = styled.div`
  & + & {
    margin-top: 8px;
  }
`;

export const GroupLabel = styled.h3`
  ${eyebrowStyle};
  padding: 8px 12px 4px;
`;

export const Header = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  justify-content: space-between;
  padding: 0 4px 8px;
`;

// Says what kind of thing happened, on the corner of the picture of the member who did it
export const KindBadge = styled.span<{$tone: ActivityTone}>`
  ${({$tone}) => BADGE_TONES[$tone]};
  align-items: center;
  border-radius: 50%;
  bottom: -3px;
  box-shadow: 0 0 0 2px ${colors.white};
  display: flex;
  height: ${`${BADGE_SIZE}px`};
  justify-content: center;
  position: absolute;
  right: -5px;
  width: ${`${BADGE_SIZE}px`};
`;

export const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const Message = styled.div`
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  border-left: 2px solid ${colors.borderDarker};
  color: ${colors.palette.gray[800]};
  display: -webkit-box;
  font-size: 14px;
  line-height: 1.5;
  margin-top: 4px;
  overflow: hidden;
  overflow-wrap: anywhere;
  padding-left: 10px;
`;

// Clips the dot of whatever part starts a line (see MetaParts)
export const Meta = styled.div`
  color: ${colors.secondary};
  font-size: 12px;
  line-height: 1.5;
  margin-top: 4px;
  overflow: hidden;
`;

export const MetaLink = styled(Link)`
  border-radius: 2px;
  color: ${colors.palette.blue[600]};
  font-weight: ${fonts.weight.semiBold};
  outline: none;

  &:focus-visible {
    box-shadow: inset ${shadows.focusRing};
  }

  &:hover {
    color: ${colors.palette.blue[600]};
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`;

// The parts are told apart by a dot in front of each. The row is pulled to the left by the width of a dot, so the
// dot of a part that starts a line falls outside of what Meta shows
export const MetaParts = styled.div`
  display: flex;
  flex-wrap: wrap;
  margin-left: ${`-${META_DOT_WIDTH}px`};

  > * {
    white-space: nowrap;
  }

  > *::before {
    content: '·';
    display: inline-block;
    text-align: center;
    width: ${`${META_DOT_WIDTH}px`};
  }
`;

export const Note = styled.div`
  color: ${colors.secondary};
  font-size: 13px;
  padding: 0 8px;

  @media (max-width: ${breakpoints.mini}) {
    display: none;
  }
`;

export const RetryButton = styled.button`
  ${buttonMixin};
  margin-top: 16px;
`;

export const Row = styled.li`
  align-items: flex-start;
  border-radius: ${radii.medium};
  color: ${colors.primary};
  display: flex;
  gap: 14px;
  padding: 12px;
`;

export const ShowMoreButton = styled.button`
  ${buttonMixin};
`;

export const SkeletonLines = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
`;

export const SkeletonList = styled.div`
  padding: 8px 0;
`;

export const SkeletonRow = styled.div`
  align-items: center;
  display: flex;
  gap: 14px;
  padding: 12px;
`;

export const Title = styled.div`
  color: ${colors.primary};
  font-size: 14px;
  line-height: 1.5;
  overflow-wrap: anywhere;
`;

export const UserLink = styled(Link)`
  border-radius: 2px;
  color: ${colors.primary};
  font-weight: ${fonts.weight.semiBold};
  outline: none;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
  }

  &:hover {
    color: ${colors.primary};
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`;
