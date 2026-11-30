import {Link} from 'react-router-dom';
import styled, {css, keyframes} from 'styled-components';

import UAvatar from 'components/Avatar';
import UModal from 'components/Modal';
import {Header as ModalHeader} from 'components/Modal/Styles';
import {breakpoints, colors, fonts, radii, shadows} from 'styles';

const ROW_HEIGHT = '60px';

const openSheet = keyframes`
  from {
    opacity: 0;
    transform: translateY(32px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`;

export const Avatar = styled(UAvatar)`
  flex-shrink: 0;
`;

export const Bio = styled.div`
  color: ${colors.secondary};
  font-size: 13px;
  line-height: 1.4;
  margin-top: 1px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const Count = styled.span`
  background: ${colors.palette.gray[100]};
  border-radius: ${radii.pill};
  color: ${colors.secondary};
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};
  margin-left: 8px;
  padding: 3px 9px;
  vertical-align: 2px;
`;

// The word under the pointer says what a click does: someone followed can be unfollowed
export const UnfollowText = styled.span`
  display: none;
`;

export const FollowingText = styled.span``;

export const FollowButton = styled.button<{$isFollowing: boolean; $offersUnfollow?: boolean}>`
  border: 1px solid transparent;
  border-radius: ${radii.pill};
  cursor: pointer;
  flex-shrink: 0;
  font-family: ${fonts.family.default};
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  height: 32px;
  min-width: 92px;
  padding: 0 14px;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;

  ${({$isFollowing, $offersUnfollow}) =>
    $isFollowing
      ? css`
          background: ${colors.white};
          border-color: ${colors.borderDarker};
          color: ${colors.primary};

          ${$offersUnfollow &&
          css`
            @media (hover: hover) {
              &:hover:not(:disabled) {
                background: ${colors.accentSoft};
                border-color: ${colors.palette.red[100]};
                color: ${colors.accentHover};

                ${FollowingText} {
                  display: none;
                }

                ${UnfollowText} {
                  display: inline;
                }
              }
            }
          `}
        `
      : css`
          background: ${colors.buttonDark};
          color: ${colors.white};

          @media (hover: hover) {
            &:hover:not(:disabled) {
              background: ${colors.buttonDarkHover};
            }
          }
        `}

  &:disabled {
    cursor: default;
    opacity: 0.6;
  }

  &:focus-visible {
    box-shadow:
      0 0 0 2px ${colors.white},
      0 0 0 4px ${colors.palette.blue[500]};
    outline: none;
  }
`;

// The list scrolls inside the modal, which never grows taller than the window
export const List = styled.div`
  max-height: min(492px, calc(100vh - 160px));
  max-height: min(492px, calc(100dvh - 160px));
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 8px;
`;

export const Message = styled.div`
  align-items: center;
  display: flex;
  flex-direction: column;
  padding: 28px 24px 32px;
  text-align: center;
`;

export const MessageButton = styled.button`
  align-items: center;
  background: ${colors.white};
  border: 1px solid ${colors.borderDarker};
  border-radius: ${radii.pill};
  color: ${colors.primary};
  cursor: pointer;
  display: inline-flex;
  font-family: ${fonts.family.default};
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  gap: 6px;
  height: 36px;
  margin-top: 16px;
  padding: 0 16px;
  transition: background 0.15s ease;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }

  @media (hover: hover) {
    &:hover {
      background: ${colors.whiteHover};
    }
  }
`;

export const MessageIcon = styled.div`
  align-items: center;
  background: ${colors.accentSoft};
  border-radius: 50%;
  color: ${colors.accent};
  display: flex;
  height: 52px;
  justify-content: center;
  margin-bottom: 14px;
  width: 52px;
`;

export const MessageText = styled.p`
  color: ${colors.secondary};
  font-size: 14px;
  line-height: 1.5;
  margin: 4px 0 0;
`;

export const MessageTitle = styled.h3`
  color: ${colors.primary};
  font-size: 16px;
  font-weight: ${fonts.weight.semiBold};
  line-height: 1.3;
  margin: 0;
`;

export const Modal = styled(UModal)`
  width: 420px;

  /* On a phone the list is a sheet that rises from the bottom of the screen */
  @media (max-width: ${breakpoints.mini}) {
    animation-name: ${openSheet};
    border-radius: 20px 20px 0 0;
    bottom: 0;
    left: 0;
    max-width: none;
    padding-bottom: env(safe-area-inset-bottom);
    top: auto;
    transform: none;
    width: 100%;

    ${ModalHeader} {
      padding-top: 16px;
    }
  }
`;

export const More = styled.div`
  align-items: center;
  display: flex;
  justify-content: center;
  min-height: 48px;

  button {
    margin: 6px 0;
  }
`;

export const Row = styled.li`
  align-items: center;
  border-radius: ${radii.medium};
  display: flex;
  gap: 12px;
  min-height: ${ROW_HEIGHT};
  padding: 8px 12px;
  transition: background 0.15s ease;

  @media (hover: hover) {
    &:hover {
      background: ${colors.palette.gray[50]};
    }
  }
`;

export const Rows = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const SkeletonRow = styled.li`
  align-items: center;
  display: flex;
  gap: 12px;
  min-height: ${ROW_HEIGHT};
  padding: 8px 12px;
`;

export const UserLink = styled(Link)`
  align-items: center;
  border-radius: ${radii.small};
  color: inherit;
  display: flex;
  flex: 1;
  gap: 12px;
  min-width: 0;
  text-decoration: none;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const Username = styled.span`
  color: ${colors.primary};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  @media (hover: hover) {
    ${UserLink}:hover & {
      text-decoration: underline;
    }
  }
`;

export const UsernameRow = styled.div`
  align-items: center;
  display: flex;
  gap: 8px;
  min-width: 0;
`;

export const UserText = styled.div`
  min-width: 0;
`;

export const You = styled.span`
  background: ${colors.palette.gray[100]};
  border-radius: ${radii.pill};
  color: ${colors.secondary};
  flex-shrink: 0;
  font-size: 11px;
  font-weight: ${fonts.weight.semiBold};
  padding: 2px 8px;
`;
