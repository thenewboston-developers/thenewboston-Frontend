import {Link as ULink} from 'react-router-dom';
import styled, {css, keyframes} from 'styled-components';

import {Container as AvatarContainer} from 'components/Avatar/Styles';
import UDropdownMenu from 'components/DropdownMenu';
import UEmojiPicker from 'components/EmojiPicker';
import {Container as CommentsContainer} from 'components/Post/Comments/Styles';
import {Content} from 'components/Post/PostBody/Styles';
import {Container as Images, Grid, SingleImage} from 'components/Post/PostImages/Styles';
import {Container as Video} from 'components/Post/PostVideo/Styles';
import {LikeIcon as ULikeIcon} from 'components/Post/Styles';
import UTipAmounts from 'components/Post/TipAmounts';
import {TipItem} from 'components/Post/TipAmounts/Styles';
import {breakpoints, colors, fonts, radii, shadows} from 'styles';

const AVATAR_SIZE = 40;
const GUTTER = AVATAR_SIZE + 14;
const PILL_HEIGHT = '28px';

// A mouse can uncover the actions by pointing at a message. Everywhere else they have to be in view.
export const CAN_HOVER = '(hover: hover) and (pointer: fine)';

const arrive = keyframes`
  from {
    opacity: 0;
    transform: translateY(8px);
  }

  to {
    opacity: 1;
    transform: none;
  }
`;

const highlight = keyframes`
  from {
    background: ${colors.palette.blue[100]};
  }

  to {
    background: transparent;
  }
`;

const pillStyle = css`
  background: ${colors.white};
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.pill};
  height: ${PILL_HEIGHT};
`;

const resetButton = css`
  align-items: center;
  background: none;
  border: none;
  color: inherit;
  cursor: pointer;
  display: flex;
  font: inherit;
  height: 100%;
  padding: 0;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const Action = styled.button<{$isLiked?: boolean; $isRepeatedBelow?: boolean}>`
  ${resetButton};
  border-radius: ${radii.small};
  color: ${({$isLiked}) => ($isLiked ? colors.accent : colors.secondary)};
  height: 32px;
  justify-content: center;
  width: 34px;

  @media (hover: hover) {
    &:hover {
      background: ${colors.whiteHover};
      color: ${({$isLiked}) => ($isLiked ? colors.accent : colors.primary)};
    }
  }

  /* The row already has a pill with the likes, or the comments, that does the same */
  @media not all and ${CAN_HOVER} {
    display: ${({$isRepeatedBelow}) => ($isRepeatedBelow ? 'none' : 'flex')};
  }
`;

const actionStyle = css`
  ${resetButton};
  border-radius: ${radii.small};
  color: ${colors.secondary};
  height: 32px;
  justify-content: center;
  width: 34px;

  @media (hover: hover) {
    &:hover {
      background: ${colors.whiteHover};
      color: ${colors.primary};
    }
  }
`;

export const Actions = styled.div`
  align-items: center;
  display: flex;
  margin-left: -8px;

  &:not(:first-child) {
    margin-left: 0;
  }

  @media ${CAN_HOVER} {
    background: ${colors.white};
    border: 1px solid ${colors.borderSubtle};
    border-radius: 10px;
    box-shadow: ${shadows.card};
    gap: 1px;
    opacity: 0;
    padding: 2px;
    pointer-events: none;
    position: absolute;
    right: var(--feed-padding);
    top: -18px;
    z-index: 3;
  }
`;

export const AvatarLink = styled(ULink)`
  border-radius: 50%;
  left: var(--feed-padding);
  position: absolute;
  top: 10px;
`;

export const CommentAuthor = styled.span`
  color: ${colors.primary};
  font-weight: ${fonts.weight.medium};
`;

export const CommentCount = styled.span`
  flex-shrink: 0;
`;

export const Comments = styled.div`
  ${CommentsContainer} {
    border-left: 2px solid ${colors.borderSubtle};
    margin: 8px 0 12px;
    max-width: 760px;
    padding: 0 0 0 14px;
  }

  @media (max-width: ${breakpoints.mini}) {
    ${CommentsContainer} {
      margin-left: -${GUTTER - 14}px;
    }
  }
`;

export const Commenters = styled.span`
  display: flex;
  flex-shrink: 0;

  ${AvatarContainer} {
    border: 2px solid ${colors.white};
    border-radius: 50%;

    &:not(:first-child) {
      margin-left: -7px;
    }
  }
`;

// One line of the latest comment, cut off where the room ends
export const CommentPreview = styled.span`
  color: ${colors.secondary};
  font-weight: ${fonts.weight.regular};
  max-width: 340px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  @media (max-width: ${breakpoints.mini}) {
    display: none;
  }
`;

export const CommentSummary = styled.button`
  ${resetButton};
  border: 1px solid transparent;
  border-radius: ${radii.pill};
  color: ${colors.palette.blue[600]};
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  gap: 7px;
  height: ${PILL_HEIGHT};
  max-width: 100%;
  min-width: 0;
  padding: 0 10px 0 3px;
  text-align: left;

  @media (hover: hover) {
    &:hover {
      background: ${colors.white};
      border-color: ${colors.borderSubtle};
    }
  }
`;

// Every message keeps the same reading edge. The avatar, or the time of a continued message, is in the margin.
export const Container = styled.article<{
  $isContinuation: boolean;
  $isFresh?: boolean;
  $isHighlighted: boolean;
  $mentionsViewer?: boolean;
}>`
  --post-image-max-height: 360px;

  font-family: ${fonts.family.navigation};
  margin-inline: calc(-1 * var(--feed-padding));
  min-width: 0;
  padding: ${({$isContinuation}) => ($isContinuation ? '2px' : '8px')} var(--feed-padding) 3px
    calc(var(--feed-padding) + ${GUTTER}px);
  position: relative;

  &:not(:first-child) {
    margin-top: ${({$isContinuation}) => ($isContinuation ? 0 : '8px')};
  }

  /* A post that names the reader stands out from the rest of the conversation for as long as it is there */
  ${({$mentionsViewer}) =>
    $mentionsViewer &&
    css`
      background: ${colors.palette.blue[50]};
      box-shadow: inset 3px 0 0 ${colors.palette.blue[400]};
    `}

  /* The keyboard uncovers the actions as well. A click leaves its focus behind, which must not keep them there. */
  @media ${CAN_HOVER} {
    &:hover,
    &:has(:focus-visible) {
      background: ${({$mentionsViewer}) => ($mentionsViewer ? '#deeff8' : '#f8f9fb')};
    }

    &:hover ${Actions}, &:has(:focus-visible) ${Actions}, ${Actions}:has([aria-expanded='true']) {
      opacity: 1;
      pointer-events: auto;
    }
  }

  /* Nothing around it moves: the room of a post that comes in is taken up from the start */
  ${({$isFresh}) =>
    $isFresh &&
    css`
      animation: ${arrive} 0.28s ease-out;

      @media (prefers-reduced-motion: reduce) {
        animation: none;
      }
    `}

  ${({$isHighlighted}) =>
    $isHighlighted &&
    css`
      animation: ${highlight} 2.4s ease-out;
    `}

  ${Content} {
    line-height: 1.5;
    margin-top: 0;
    max-width: 760px;
    padding: 0;
  }

  ${Images}, ${Video} {
    margin-top: 8px;
    max-width: 480px;
  }

  ${Grid}, ${SingleImage}, ${Video} {
    border-radius: ${radii.medium};
  }
`;

// Between what is said with an emoji and the other things to do with a post
export const Divider = styled.span`
  background: ${colors.borderSubtle};
  height: 18px;
  margin: 0 3px;
  width: 1px;

  @media not all and ${CAN_HOVER} {
    display: none;
  }
`;

export const Edited = styled.span`
  color: ${colors.palette.gray[600]};
  font-size: 12px;
`;

// The pills bring their own space, so a message without any does not end in an empty row
export const Footer = styled.div`
  align-items: center;
  column-gap: 8px;
  display: flex;
  flex-wrap: wrap;

  > * {
    margin-top: 6px;
  }

  @media not all and ${CAN_HOVER} {
    > * {
      margin-top: 4px;
    }
  }
`;

export const Heading = styled.div`
  align-items: baseline;
  display: flex;
  gap: 8px;
  line-height: 1.4;
`;

export const LastComment = styled.span`
  color: ${colors.secondary};
  font-weight: ${fonts.weight.regular};
`;

export const LikeIcon = styled(ULikeIcon)`
  color: inherit;
`;

export const Likes = styled.div<{$isLiked: boolean}>`
  ${pillStyle};
  align-items: center;
  color: ${({$isLiked}) => ($isLiked ? colors.accent : colors.secondary)};
  display: flex;
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};

  ${({$isLiked}) =>
    $isLiked &&
    css`
      background: ${colors.accentSoft};
      border-color: rgba(220, 13, 22, 0.2);
    `}
`;

export const LikesCount = styled.button`
  ${resetButton};
  border-radius: 0 ${radii.pill} ${radii.pill} 0;
  font-variant-numeric: tabular-nums;
  padding: 0 10px 0 5px;

  @media (hover: hover) {
    &:hover {
      text-decoration: underline;
    }
  }
`;

export const LikesHeart = styled.button`
  ${resetButton};
  border-radius: ${radii.pill} 0 0 ${radii.pill};
  padding: 0 1px 0 9px;

  @media (hover: hover) {
    &:hover {
      color: ${colors.accent};
    }
  }
`;

export const Menu = styled(UDropdownMenu)`
  && {
    border-radius: ${radii.small};
    width: 34px;
  }
`;

// Only where a mouse uncovers the actions: a row that is always there has no room for them
export const QuickReaction = styled.button`
  ${actionStyle};
  font-family: 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif;
  font-size: 17px;
  line-height: 1;
  transition: transform 0.12s ease;

  @media (hover: hover) {
    &:hover {
      transform: scale(1.18);
    }
  }

  @media not all and ${CAN_HOVER} {
    display: none;
  }
`;

export const ReactionPicker = styled(UEmojiPicker)<{$isRepeatedBelow: boolean}>`
  button {
    ${actionStyle};

    &[aria-expanded='true'] {
      background: ${colors.palette.blue[50]};
      color: ${colors.palette.blue[600]};
    }
  }

  /* The reactions of the post end in a button that does the same */
  @media not all and ${CAN_HOVER} {
    display: ${({$isRepeatedBelow}) => ($isRepeatedBelow ? 'none' : 'block')};
  }
`;

export const timeStyle = css`
  border-radius: 4px;
  color: ${colors.palette.gray[600]};
  font-size: 12px;
  white-space: nowrap;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

// The time of a continued message, in the margin where the avatar of the first one is
export const sideTimeStyle = css`
  ${timeStyle};
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  left: 0;
  line-height: 22px;
  opacity: 0;
  padding-right: 10px;
  position: absolute;
  text-align: right;
  width: calc(var(--feed-padding) + ${GUTTER}px);

  ${Container}:hover &, &:focus-visible {
    opacity: 1;
  }
`;

export const SideTime = styled(ULink)`
  ${sideTimeStyle};
`;

export const Time = styled(ULink)`
  ${timeStyle};
  flex-shrink: 0;
`;

export const TipAmounts = styled(UTipAmounts)`
  justify-content: flex-start;

  ${TipItem} {
    background: ${colors.white};
    height: ${PILL_HEIGHT};
  }
`;

export const Username = styled(ULink)`
  border-radius: 4px;
  color: ${colors.primary};
  font-size: 15px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.015em;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;
