import styled, {css} from 'styled-components';

import {colors, fonts, radii} from 'styles';

export const FollowingText = styled.span``;

// The word under the pointer says what a click does: someone followed can be unfollowed
export const UnfollowText = styled.span`
  display: none;
`;

export const Button = styled.button<{$isFollowing: boolean; $offersUnfollow: boolean}>`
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
