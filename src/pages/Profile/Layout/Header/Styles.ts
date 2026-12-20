import styled, {css} from 'styled-components';

import UFollowButton from 'components/FollowButton';
import USkeleton from 'components/Skeleton';
import USocialLinks from 'components/SocialLinks';
import {breakpoints, colors, fonts, radii, shadows} from 'styles';

// The picture with the white ring around it
const AVATAR_SIZE = 136;
const AVATAR_SIZE_SMALL = 100;
const BUTTON_HEIGHT = 40;
const RING_WIDTH = 4;

const buttonMixin = css`
  align-items: center;
  background: ${colors.white};
  border: 1px solid ${colors.borderDarker};
  border-radius: ${radii.pill};
  color: ${colors.primary};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  font-family: ${fonts.family.default};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  gap: 6px;
  height: ${BUTTON_HEIGHT}px;
  justify-content: center;
  outline: none;
  transition:
    background 0.15s ease,
    border-color 0.15s ease;
  white-space: nowrap;

  &:focus-visible {
    box-shadow:
      0 0 0 2px ${colors.white},
      0 0 0 4px ${colors.palette.blue[500]};
  }

  @media (hover: hover) {
    &:hover {
      background: ${colors.whiteHover};
    }
  }
`;

export const ActionButton = styled.button`
  ${buttonMixin};
  padding: 0 16px;
`;

// On a phone the buttons are a row of their own under the member, where each is easy to hit
export const Actions = styled.div`
  align-items: center;
  align-self: start;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  grid-area: actions;
  justify-content: flex-end;
  min-height: ${BUTTON_HEIGHT + 12}px;
  padding-top: 12px;

  @media (max-width: ${breakpoints.mini}) {
    flex-wrap: nowrap;
    min-height: ${BUTTON_HEIGHT + 16}px;
    padding-top: 16px;

    ${ActionButton} {
      flex: 1 1 0;
      min-width: 0;
      padding: 0 10px;

      /* Three buttons share the width of a phone, which their words fill */
      svg {
        display: none;
      }
    }
  }
`;

export const AddBioButton = styled.button`
  background: none;
  border: none;
  border-radius: ${radii.small};
  color: ${colors.secondary};
  cursor: pointer;
  font-family: ${fonts.family.default};
  font-size: 14px;
  line-height: 1.5;
  margin-top: 6px;
  outline: none;
  padding: 0;
  text-align: left;
  text-decoration: underline dotted;
  text-underline-offset: 3px;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
  }

  &:hover {
    color: ${colors.primary};
  }
`;

export const AvatarFrame = styled.button`
  background: ${colors.white};
  border: none;
  border-radius: 50%;
  cursor: zoom-in;
  display: block;
  height: 100%;
  outline: none;
  padding: ${RING_WIDTH}px;
  width: 100%;

  &:disabled {
    cursor: default;
  }

  &:focus-visible {
    box-shadow: 0 0 0 3px ${colors.palette.blue[500]};
  }
`;

export const AvatarImage = styled.img`
  background: ${colors.palette.gray[200]};
  border-radius: 50%;
  display: block;
  height: 100%;
  object-fit: cover;
  width: 100%;
`;

// Half of the picture lies over the banner
export const AvatarSlot = styled.div`
  grid-area: avatar;
  height: ${AVATAR_SIZE}px;
  margin-top: -${AVATAR_SIZE / 2}px;
  position: relative;
  width: ${AVATAR_SIZE}px;

  @media (max-width: ${breakpoints.mini}) {
    height: ${AVATAR_SIZE_SMALL}px;
    margin-top: -${AVATAR_SIZE_SMALL / 2}px;
    width: ${AVATAR_SIZE_SMALL}px;
  }
`;

export const Bio = styled.p`
  color: ${colors.primary};
  font-size: 15px;
  line-height: 1.5;
  margin: 6px 0 0;
  max-width: 600px;
  overflow-wrap: anywhere;
  white-space: pre-line;
`;

export const Body = styled.div`
  column-gap: 16px;
  display: grid;
  grid-template-areas:
    'avatar actions'
    'identity identity';
  grid-template-columns: auto minmax(0, 1fr);
  padding: 0 24px 20px;

  @media (max-width: ${breakpoints.mini}) {
    grid-template-areas:
      'avatar'
      'identity'
      'actions';
    grid-template-columns: minmax(0, 1fr);
    padding: 0 16px 16px;
  }
`;

export const Chip = styled.span`
  background: ${colors.palette.gray[100]};
  border-radius: ${radii.pill};
  color: ${colors.secondary};
  flex-shrink: 0;
  font-size: 12px;
  font-weight: ${fonts.weight.semiBold};
  line-height: 1.5;
  padding: 2px 10px;
  white-space: nowrap;
`;

export const Container = styled.div`
  position: relative;
`;

// The shape the banners of members are made for, which keeps a banner whole at every width
export const Cover = styled.div`
  aspect-ratio: 720 / 260;
  background: ${colors.palette.gray[200]};
  overflow: hidden;
  position: relative;
`;

export const CoverButton = styled.button`
  background: none;
  border: none;
  cursor: zoom-in;
  display: block;
  height: 100%;
  outline: none;
  padding: 0;
  width: 100%;

  &:focus-visible {
    box-shadow: inset 0 0 0 3px ${colors.palette.blue[500]};
  }
`;

export const CoverImage = styled.img`
  display: block;
  height: 100%;
  object-fit: cover;
  width: 100%;
`;

// The button a visitor came for. On a phone it leads the row, as wide as the others
const followSlot = css`
  min-width: 108px;

  @media (max-width: ${breakpoints.mini}) {
    flex: 1 1 0;
    min-width: 0;
    order: -1;
  }
`;

export const FollowButton = styled(UFollowButton)`
  ${followSlot};
  font-size: 14px;
  height: ${BUTTON_HEIGHT}px;
  padding: 0 18px;

  @media (max-width: ${breakpoints.mini}) {
    padding: 0 10px;
  }
`;

// Holds the place of the button until it is known whether the member is followed
export const FollowPlaceholder = styled(USkeleton)`
  ${followSlot};
  line-height: 1;
`;

export const IconButton = styled.button`
  ${buttonMixin};
  color: ${colors.secondary};
  padding: 0;
  width: ${BUTTON_HEIGHT}px;
`;

export const Identity = styled.div`
  grid-area: identity;
  margin-top: 12px;
  min-width: 0;
`;

export const Joined = styled.span`
  align-items: center;
  color: ${colors.secondary};
  display: inline-flex;
  flex-shrink: 0;
  font-size: 13px;
  gap: 6px;
  line-height: 1.4;
`;

// As tall with the links of the member as without them
export const Meta = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  margin-top: 10px;
  min-height: 28px;
`;

export const NameRow = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
`;

export const OnlineDot = styled.span`
  background: ${colors.palette.green[600]};
  border: 3px solid ${colors.white};
  border-radius: 50%;
  bottom: 8px;
  height: 22px;
  position: absolute;
  right: 8px;
  width: 22px;

  @media (max-width: ${breakpoints.mini}) {
    bottom: 4px;
    height: 20px;
    right: 4px;
    width: 20px;
  }
`;

export const SocialLinks = styled(USocialLinks)`
  gap: 2px 6px;
  margin-top: 0;

  a {
    height: 28px;
    width: 28px;
  }

  img {
    height: 18px;
    width: 18px;
  }

  span {
    color: ${colors.secondary};
    font-size: 13px;
  }
`;

export const Username = styled.h1`
  color: ${colors.primary};
  font-size: 24px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
  line-height: 1.25;
  min-width: 0;
  overflow-wrap: anywhere;
`;
