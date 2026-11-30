import {Link as ULink} from 'react-router-dom';
import styled from 'styled-components';

import UAvatar from 'components/Avatar';
import UFollowButton from 'components/FollowButton';
import {breakpoints, colors, fonts, radii, shadows} from 'styles';

export const Avatar = styled(UAvatar)`
  flex-shrink: 0;
`;

export const Bio = styled.div`
  color: ${colors.secondary};
  font-size: 13px;
  line-height: 1.4;
  margin-top: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const Chip = styled.span`
  background: ${colors.palette.gray[100]};
  border-radius: ${radii.pill};
  color: ${colors.secondary};
  flex-shrink: 0;
  font-size: 11px;
  font-weight: ${fonts.weight.semiBold};
  line-height: 1.5;
  padding: 2px 8px;
  white-space: nowrap;
`;

// The whole row opens the profile through Username, whose hit area is stretched over it. The button sits above that
// area
export const Container = styled.li`
  align-items: center;
  display: flex;
  gap: 12px;
  min-height: 68px;
  padding: 12px 16px;
  position: relative;
  transition: background 0.15s ease;

  & + & {
    border-top: 1px solid ${colors.borderSubtle};
  }

  &:hover {
    background: ${colors.palette.gray[50]};
  }

  @media (max-width: ${breakpoints.mini}) {
    padding: 12px;
  }
`;

// Sits above the hit area of Username
export const FollowButton = styled(UFollowButton)`
  position: relative;
  z-index: 1;
`;

export const Identity = styled.div`
  flex: 1;
  min-width: 0;
`;

export const NameRow = styled.div`
  align-items: center;
  display: flex;
  gap: 8px;
  min-width: 0;
`;

export const Username = styled(ULink)`
  color: ${colors.primary};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  line-height: 1.4;
  min-width: 0;
  outline: none;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &::after {
    content: '';
    inset: 0;
    position: absolute;
  }

  &:focus-visible::after {
    box-shadow: inset ${shadows.focusRing};
  }

  &:hover {
    text-decoration: none;
  }
`;
