import {Link} from 'react-router-dom';
import styled, {css, keyframes} from 'styled-components';

import UEmojiPicker from 'components/EmojiPicker';
import ULinkify from 'components/Linkify';

import {Card as UCard, ProfileLink as UProfileLink} from '../Styles';
import {easing, fadeIn, fadeUp, fonts, palette, pop, shadows, spin} from '../theme';

export * from '../Styles';

// What floats over a message: the reaction picker and the question asked before deleting
const floating = css<{$own: boolean}>`
  animation: ${pop} 0.16s ${easing.out} both;
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 12px;
  box-shadow: ${shadows.lifted};
  color: ${palette.text};
  position: absolute;
  top: -16px;
  z-index: 3;
  ${({$own}) => ($own ? 'right: 0;' : 'left: 0;')}

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// Draws the eye to the message a notification led to, then lets go of it
const flash = keyframes`
  0%, 55% {
    box-shadow: 0 0 0 4px rgba(230, 170, 60, 0.55), 0 0 0 9px rgba(230, 170, 60, 0.16);
  }

  100% {
    box-shadow: 0 0 0 4px rgba(230, 170, 60, 0), 0 0 0 9px rgba(230, 170, 60, 0);
  }
`;

// A picture picked for the message being written
export const Attachment = styled.div<{$failed: boolean}>`
  background: ${palette.sand};
  border-radius: 10px;
  box-shadow: 0 0 0 ${({$failed}) => ($failed ? `2px ${palette.ember}` : `1px ${palette.line}`)};
  flex-shrink: 0;
  height: 56px;
  position: relative;
  width: 56px;

  img {
    border-radius: inherit;
    display: block;
    height: 100%;
    object-fit: cover;
    width: 100%;
  }
`;

export const AttachmentBusy = styled.span`
  align-items: center;
  background: rgba(13, 31, 26, 0.5);
  border-radius: inherit;
  color: ${palette.white};
  display: flex;
  inset: 0;
  justify-content: center;
  position: absolute;

  svg {
    animation: ${spin} 0.9s linear infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    svg {
      animation: none;
    }
  }
`;

export const AttachmentRemove = styled.button`
  align-items: center;
  background: ${palette.ink};
  border: 2px solid ${palette.white};
  border-radius: 50%;
  color: ${palette.white};
  cursor: pointer;
  display: flex;
  height: 22px;
  justify-content: center;
  padding: 0;
  position: absolute;
  right: -7px;
  top: -7px;
  width: 22px;

  &:hover:enabled {
    background: ${palette.emberDeep};
  }

  &:disabled {
    cursor: default;
    opacity: 0;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  @media (pointer: coarse) {
    height: 26px;
    width: 26px;
  }
`;

// The pictures of the message being written. The row rides at the foot of the conversation, over its last lines,
// so that it takes no room from the page around the chat.
export const Attachments = styled.div`
  align-items: center;
  backdrop-filter: blur(8px);
  background: rgba(255, 255, 255, 0.94);
  border-top: 1px solid ${palette.line};
  bottom: 0;
  display: flex;
  flex-shrink: 0;
  gap: 10px;
  overflow-x: auto;
  padding: 11px 16px 10px;
  position: sticky;
  z-index: 1;
`;

export const AttachmentsNote = styled.span`
  color: ${palette.muted};
  font-size: 12px;
  font-weight: 600;
  margin-left: auto;
  padding-left: 6px;
  white-space: nowrap;
`;

// The picture sits beside the foot of the message, on the far side for the viewer's own. Reactions go on a row of
// their own underneath, so they do not pull the picture down with them.
export const Bubble = styled.article<{$open: boolean; $own: boolean}>`
  animation: ${fadeUp} 0.3s ${easing.out} both;
  display: grid;
  gap: 4px 8px;
  grid-template-columns: ${({$own}) => ($own ? 'minmax(0, 1fr) auto' : 'auto minmax(0, 1fr)')};
  max-width: 100%;
  position: relative;
  z-index: ${({$open}) => ($open ? 3 : 'auto')};

  > a {
    align-self: end;
    grid-column: ${({$own}) => ($own ? 2 : 1)};
    grid-row: 1;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// A message that tags the viewer is edged in gold, so it is found again in a long conversation
export const BubbleBody = styled.div<{
  $deleted: boolean;
  $editing: boolean;
  $flash?: boolean;
  $own: boolean;
  $tagged?: boolean;
}>`
  animation: ${({$flash}) =>
    $flash
      ? css`
          ${flash} 2.6s ease-out both
        `
      : 'none'};
  background: ${({$own, $tagged}) => {
    if ($own) return palette.forest;
    return $tagged ? palette.goldWash : palette.white;
  }};
  border: 1px solid
    ${({$own, $tagged}) => {
      if ($own) return palette.forest;
      return $tagged ? palette.gold : palette.line;
    }};
  border-radius: ${({$own}) => ($own ? '16px 16px 4px 16px' : '16px 16px 16px 4px')};
  box-shadow: 0 1px 2px rgba(28, 43, 37, 0.06);
  color: ${({$own}) => ($own ? palette.white : palette.text)};
  grid-column: ${({$own}) => ($own ? 1 : 2)};
  grid-row: 1;
  justify-self: ${({$own}) => ($own ? 'end' : 'start')};
  max-width: min(520px, 84%);
  min-width: 0;
  padding: 9px 13px 8px;
  position: relative;
  width: ${({$editing}) => ($editing ? '440px' : 'auto')};

  header {
    align-items: center;
    color: ${({$own}) => ($own ? palette.goldBright : palette.moss)};
    display: flex;
    flex-wrap: wrap;
    font-size: 12px;
    font-weight: 700;
    gap: 6px;
    margin-bottom: 2px;
  }

  p {
    font-size: 14px;
    line-height: 1.5;
    margin: 0;
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }

  small {
    color: ${({$own}) => ($own ? 'rgba(255, 255, 255, 0.6)' : palette.faint)};
    display: block;
    font-size: 10.5px;
    margin-top: 3px;
    text-align: right;
  }

  ${({$deleted}) =>
    $deleted &&
    css`
      background: transparent;
      border: 1px dashed #d3c9b0;
      box-shadow: none;
      color: ${palette.faint};

      header {
        color: ${palette.muted};
      }

      p {
        font-style: italic;
      }

      small {
        color: ${palette.faint};
      }
    `}

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Chat = styled.div`
  display: grid;
  grid-template-columns: 250px minmax(0, 1fr);
  min-height: 420px;

  @media (max-width: 800px) {
    grid-template-columns: minmax(0, 1fr);
    min-height: 0;
  }
`;

// The pinned section navigation covers the top of the page, so a jump to the messages stops just below it
// A ring that lights up around the messages when a notification led the player to them, and then fades
const arrived = keyframes`
  0%,
  35% {
    box-shadow:
      0 0 0 3px rgba(230, 170, 60, 0.7),
      ${shadows.card};
  }

  100% {
    box-shadow:
      0 0 0 3px rgba(230, 170, 60, 0),
      ${shadows.card};
  }
`;

export const ChatCard = styled(UCard)<{$arrived?: boolean}>`
  scroll-margin-top: 78px;

  ${({$arrived}) =>
    $arrived &&
    css`
      animation: ${arrived} 2.2s ${easing.out};
    `}
`;

export const ChatHead = styled.div`
  align-items: flex-end;
  border-bottom: 1px solid ${palette.line};
  display: flex;
  flex-wrap: wrap;
  gap: 6px 20px;
  justify-content: space-between;
  padding: 18px 20px 14px;

  h2 {
    margin: 0;
  }

  > p {
    max-width: 360px;
  }
`;

export const Composer = styled.div`
  background: ${palette.white};
  border-top: 1px solid ${palette.line};
  padding: 4px 16px 16px;

  form {
    margin-top: 10px;
  }

  textarea {
    min-height: 42px;
    resize: none;
  }

  form button[type='submit'] {
    min-height: 64px;
  }

  @media (max-width: 480px) {
    form button[type='submit'] {
      min-height: 42px;
    }
  }
`;

// Under the field: what can be put into the message, and how the conversation works
export const ComposerFoot = styled.div`
  align-items: flex-start;
  display: flex;
  gap: 10px;
  margin-top: 6px;

  > p {
    flex: 1;
    margin-top: 8px;
    min-width: 0;
  }
`;

export const ComposerTool = styled.button`
  align-items: center;
  background: transparent;
  border: 0;
  border-radius: 50%;
  color: ${palette.muted};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  height: 36px;
  justify-content: center;
  padding: 0;
  transition:
    background 0.12s ease,
    color 0.12s ease;
  width: 36px;

  &:hover:enabled {
    background: ${palette.sand};
    color: ${palette.text};
  }

  &:disabled {
    cursor: default;
    opacity: 0.4;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const ComposerTools = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  gap: 2px;
  margin-left: -6px;
`;

export const Confirm = styled.div<{$own: boolean}>`
  ${floating};
  display: grid;
  font-size: 12.5px;
  gap: 6px;
  line-height: 1.45;
  padding: 12px;
  width: 236px;

  strong {
    font-size: 13.5px;
  }

  span {
    color: ${palette.muted};
  }

  div {
    display: flex;
    gap: 8px;
    margin-top: 4px;
  }
`;

export const Conversation = styled.div<{$active: boolean; $unread?: boolean}>`
  align-items: center;
  background: ${({$active, $unread}) => {
    if ($active) return palette.white;
    return $unread ? palette.goldWash : 'transparent';
  }};
  border: 1px solid ${({$active}) => ($active ? palette.line : 'transparent')};
  border-radius: 12px;
  box-shadow: ${({$active}) => ($active ? shadows.card : 'none')};
  color: ${palette.text};
  cursor: pointer;
  display: flex;
  flex-shrink: 0;
  font: inherit;
  gap: 10px;
  min-width: 0;
  padding: 9px 10px;
  position: relative;
  text-align: left;
  transition: background 0.15s ease;
  width: 100%;

  > div {
    flex: 1;
    min-width: 0;
  }

  strong {
    display: block;
    font-size: 13.5px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    color: ${palette.faint};
    display: block;
    font-size: 11.5px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &:hover {
    background: ${({$active}) => ($active ? palette.white : 'rgba(255, 255, 255, 0.6)')};
  }

  @media (max-width: 800px) {
    width: 190px;
  }
`;

export const ConversationButton = styled.button`
  align-items: center;
  background: none;
  border: 0;
  color: inherit;
  cursor: pointer;
  display: flex;
  font: inherit;
  gap: 8px;
  padding: 0;
  text-align: left;
  width: 100%;

  strong {
    flex: 1;
  }

  &::after {
    border-radius: 12px;
    content: '';
    inset: 0;
    position: absolute;
  }

  &:focus-visible {
    outline: none;
  }

  &:focus-visible::after {
    box-shadow: ${shadows.focus};
  }
`;

export const UnreadBadge = styled.span`
  align-items: center;
  background: ${palette.emberDeep};
  border-radius: 999px;
  color: ${palette.white};
  display: inline-flex;
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 800;
  justify-content: center;
  line-height: 1;
  min-height: 20px;
  min-width: 20px;
  padding: 3px 6px;
`;

export const DraftMark = styled.span`
  color: ${palette.moss};
  font-weight: 700;
`;

export const ConversationProfileLink = styled(UProfileLink)`
  position: relative;
  z-index: 1;
`;

export const Conversations = styled.div`
  background: #f4efe2;
  border-right: 1px solid ${palette.line};
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow-y: auto;
  padding: 14px 10px;

  > p {
    color: ${palette.faint};
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.1em;
    margin: 8px 8px 4px;
    text-transform: uppercase;
  }

  @media (max-width: 800px) {
    border-bottom: 1px solid ${palette.line};
    border-right: 0;
    flex-direction: row;
    overflow-x: auto;
    padding: 10px;

    > p {
      display: none;
    }
  }
`;

// Shown over the conversation while pictures are dragged over it
export const DropZone = styled.div`
  align-items: center;
  background: rgba(251, 241, 217, 0.94);
  border: 2px dashed ${palette.gold};
  border-radius: 12px;
  color: ${palette.goldDeep};
  display: flex;
  font-size: 14px;
  font-weight: 700;
  gap: 8px;
  inset: 8px;
  justify-content: center;
  pointer-events: none;
  position: absolute;
  z-index: 3;
`;

export const Editor = styled.form`
  display: grid;
  gap: 8px;
  margin: 4px 0 6px;

  textarea {
    max-height: 220px;
    min-height: 42px;
    resize: none;
  }
`;

export const EditorActions = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;

  > span {
    color: rgba(255, 255, 255, 0.72);
    font-size: 11px;
    margin-right: auto;
  }
`;

export const EmojiButton = styled.button<{$mine: boolean}>`
  background: ${({$mine}) => ($mine ? palette.goldWash : 'transparent')};
  border: 1px solid ${({$mine}) => ($mine ? palette.gold : 'transparent')};
  border-radius: 9px;
  cursor: pointer;
  font-size: 19px;
  height: 34px;
  line-height: 1;
  padding: 0;
  transition:
    background 0.12s ease,
    transform 0.12s ${easing.spring};
  width: 34px;

  &:hover:enabled {
    background: ${({$mine}) => ($mine ? palette.goldWash : palette.sand)};
    transform: scale(1.18);
  }

  &:disabled {
    cursor: default;
    opacity: 0.5;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  @media (pointer: coarse) {
    height: 38px;
    width: 38px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// The feed's emoji picker in the colors of the game. On a message of the viewer's own it stands on dark green.
export const EmojiPicker = styled(UEmojiPicker)<{$dark?: boolean}>`
  flex-shrink: 0;

  && button {
    color: ${({$dark}) => ($dark ? 'rgba(255, 255, 255, 0.8)' : palette.muted)};
    min-height: 0;
  }

  && button[aria-expanded='true'] {
    background: ${({$dark}) => ($dark ? 'rgba(255, 255, 255, 0.16)' : palette.goldWash)};
    color: ${({$dark}) => ($dark ? palette.goldBright : palette.goldDeep)};
  }

  && button:hover:not(:disabled) {
    background: ${({$dark}) => ($dark ? 'rgba(255, 255, 255, 0.16)' : palette.sand)};
    color: ${({$dark}) => ($dark ? palette.white : palette.text)};
  }

  && button:focus-visible {
    box-shadow: ${shadows.focus};
  }
`;

// A player tagged in a message. The viewer's own name is set apart from the names of others.
export const Mention = styled(Link)<{$me: boolean; $own: boolean}>`
  background: ${({$me, $own}) => {
    if (!$me) return 'transparent';
    return $own ? 'rgba(246, 200, 101, 0.22)' : 'rgba(230, 170, 60, 0.32)';
  }};
  border-radius: 5px;
  color: ${({$own}) => ($own ? palette.goldBright : palette.moss)};
  font-weight: 700;
  padding: ${({$me}) => ($me ? '1px 4px' : 0)};
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

// The web addresses in a message, as links. They are underlined, since on a bubble of either color the color alone
// would not set them apart from the words or from a tagged name.
export const Links = styled(ULinkify)<{$own: boolean}>`
  && {
    border-radius: 3px;
    color: ${({$own}) => ($own ? palette.white : palette.moss)};
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  &&:hover {
    color: ${({$own}) => ($own ? palette.lineSoft : palette.forest)};
    text-decoration-thickness: 2px;
  }

  &&:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

// The people who can be tagged, offered while a name is typed after an @. It is pinned to the window beside the
// field, so it covers the page instead of pushing it.
export const MentionList = styled.div`
  animation: ${pop} 0.14s ${easing.out} both;
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 12px;
  box-shadow: ${shadows.lifted};
  color: ${palette.text};
  font-family: ${fonts.ui};
  max-height: 252px;
  overflow-y: auto;
  padding: 4px;
  position: fixed;
  z-index: 1200;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const MentionOption = styled.div<{$active: boolean}>`
  align-items: center;
  background: ${({$active}) => ($active ? palette.sand : 'transparent')};
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  font-size: 13.5px;
  gap: 8px;
  min-height: 38px;
  padding: 6px 8px;

  strong {
    font-weight: 700;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    color: ${palette.faint};
    font-size: 11.5px;
    margin-left: auto;
    white-space: nowrap;
  }
`;

export const Palette = styled.div<{$own: boolean}>`
  ${floating};
  display: grid;
  gap: 2px;
  grid-template-columns: repeat(6, auto);
  padding: 5px;

  @container (min-width: 560px) {
    grid-template-columns: repeat(12, auto);
  }
`;

// A picture of a message. Its shape is known before it loads, so the conversation does not jump when it arrives.
export const Picture = styled.button<{$ratio: number; $wide: boolean}>`
  aspect-ratio: ${({$ratio}) => $ratio};
  background: rgba(28, 43, 37, 0.1);
  border: 0;
  border-radius: 10px;
  cursor: zoom-in;
  display: block;
  grid-column: ${({$wide}) => ($wide ? '1 / -1' : 'auto')};
  min-width: 0;
  overflow: hidden;
  padding: 0;
  position: relative;
  width: 100%;

  img {
    display: block;
    height: 100%;
    object-fit: cover;
    transition: filter 0.15s ease;
    width: 100%;
  }

  &:hover:enabled img {
    filter: brightness(0.92);
  }

  &:disabled {
    cursor: default;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

// How many more pictures the message has than the four it shows
export const PictureMore = styled.span`
  align-items: center;
  background: rgba(13, 31, 26, 0.6);
  color: ${palette.white};
  display: flex;
  font-size: 20px;
  font-weight: 700;
  inset: 0;
  justify-content: center;
  position: absolute;
`;

export const Pictures = styled.div<{$count: number}>`
  display: grid;
  gap: 4px;
  grid-template-columns: ${({$count}) => ($count === 1 ? 'minmax(0, 1fr)' : 'repeat(2, minmax(0, 1fr))')};
  margin: 5px 0 4px;
  max-width: 100%;
  width: 300px;
`;

export const PinMark = styled.span<{$own: boolean}>`
  align-items: center;
  color: ${({$own}) => ($own ? 'rgba(255, 255, 255, 0.72)' : palette.goldDeep)};
  display: inline-flex;
  font-size: 10px;
  font-weight: 750;
  gap: 3px;
  letter-spacing: 0.06em;
  margin-left: auto;
  padding-left: 8px;
  text-transform: uppercase;
`;

// Rides at the top of the conversation while it is read, so a pin is one click away from any line of it
export const PinnedBar = styled.button<{$open: boolean}>`
  align-items: center;
  backdrop-filter: blur(8px);
  background: rgba(251, 241, 217, 0.95);
  border: 0;
  border-bottom: 1px solid #ecdcae;
  color: ${palette.text};
  cursor: pointer;
  display: flex;
  flex-shrink: 0;
  font: inherit;
  font-size: 12.5px;
  gap: 8px;
  min-height: 40px;
  padding: 6px 12px 6px 16px;
  position: sticky;
  text-align: left;
  top: 0;
  z-index: 1;

  strong {
    flex-shrink: 0;
    font-weight: 700;
  }

  span {
    color: ${palette.muted};
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  svg {
    color: ${palette.goldDeep};
    flex-shrink: 0;
  }

  svg:last-child {
    color: ${palette.muted};
    rotate: ${({$open}) => ($open ? '180deg' : '0deg')};
    transition: rotate 0.15s ease;
  }

  &:hover {
    background: ${palette.goldWash};
  }

  &:focus-visible {
    box-shadow: inset 0 0 0 2px ${palette.gold};
    outline: none;
  }

  @media (prefers-reduced-motion: reduce) {
    svg:last-child {
      transition: none;
    }
  }
`;

export const PinnedItem = styled.li`
  align-items: center;
  border-radius: 9px;
  display: flex;
  gap: 8px;
  padding-right: 6px;

  img {
    border-radius: 7px;
    flex-shrink: 0;
    height: 40px;
    object-fit: cover;
    width: 40px;
  }

  &:hover {
    background: ${palette.sand};
  }

  button:not(:first-child):hover:enabled {
    background: ${palette.dune};
  }
`;

// Leads to the pinned message in the conversation
export const PinnedJump = styled.button`
  background: none;
  border: 0;
  border-radius: 9px;
  color: ${palette.text};
  cursor: pointer;
  display: grid;
  flex: 1;
  font: inherit;
  gap: 2px;
  min-width: 0;
  padding: 8px 10px;
  text-align: left;

  strong {
    font-size: 12.5px;
    font-weight: 700;
  }

  strong small {
    color: ${palette.faint};
    font-size: 11px;
    font-weight: 500;
    margin-left: 6px;
  }

  span {
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    display: -webkit-box;
    font-size: 13px;
    line-height: 1.45;
    overflow: hidden;
    overflow-wrap: anywhere;
  }

  em {
    color: ${palette.faint};
    font-size: 11px;
    font-style: normal;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

// Every pin of the conversation, opened from the bar. It floats over the conversation instead of pushing it.
export const PinnedList = styled.ul`
  animation: ${fadeIn} 0.16s ${easing.out} both;
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 12px;
  box-shadow: ${shadows.lifted};
  left: 8px;
  list-style: none;
  margin: 0;
  max-height: calc(100% - 54px);
  overflow-y: auto;
  padding: 4px;
  position: absolute;
  right: 8px;
  top: 46px;
  z-index: 2;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Reaction = styled.button<{$mine: boolean}>`
  align-items: center;
  background: ${({$mine}) => ($mine ? palette.goldWash : palette.white)};
  border: 1px solid ${({$mine}) => ($mine ? palette.gold : palette.line)};
  border-radius: 999px;
  color: ${({$mine}) => ($mine ? palette.goldDeep : palette.muted)};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  gap: 5px;
  line-height: 1;
  min-height: 26px;
  padding: 3px 9px 3px 7px;
  transition: border-color 0.12s ease;

  span {
    font-size: 15px;
  }

  &:hover:enabled {
    border-color: ${({$mine}) => ($mine ? palette.goldDeep : '#cfc6ae')};
  }

  &:disabled {
    cursor: default;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  @media (pointer: coarse) {
    min-height: 30px;
  }
`;

export const Reactions = styled.div<{$own: boolean}>`
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  grid-column: ${({$own}) => ($own ? 1 : 2)};
  grid-row: 2;
  justify-content: ${({$own}) => ($own ? 'flex-end' : 'flex-start')};
`;

// What scrolls: the messages, with the bar of pins riding at its top and the pictures being sent at its foot
export const Thread = styled.div`
  background: radial-gradient(600px 300px at 100% 0%, rgba(230, 170, 60, 0.06), transparent 70%), ${palette.paper};
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
`;

export const ThreadHead = styled.div`
  align-items: center;
  border-bottom: 1px solid ${palette.line};
  display: flex;
  flex-wrap: wrap;
  gap: 10px 12px;
  justify-content: space-between;
  padding: 12px 16px;

  h3 {
    font-size: 15px;
    margin: 0;
  }
`;

// Centers the invitation to write in a conversation that has no messages yet
export const ThreadEmpty = styled.div`
  margin: auto 0;
`;

// Holds the conversation and what floats over it: the list of its pins and the place to drop pictures. It keeps one
// height however little has been said. The height follows the window, so the whole chat still fits on the screen.
export const ThreadFrame = styled.div`
  display: flex;
  flex: 1 0 auto;
  flex-direction: column;
  height: clamp(320px, 52vh, 560px);
  isolation: isolate;
  position: relative;
`;

// The messages of the conversation, one under the other. The top is kept clear for the buttons of the first one.
export const ThreadLines = styled.div`
  container-type: inline-size;
  display: flex;
  flex: 1 0 auto;
  flex-direction: column;
  gap: 10px;
  padding: 22px 16px 16px;
`;

// Brings a reader who scrolled up back to the latest message, and says how many they have not read
export const JumpToLatest = styled.button<{$hasNew: boolean}>`
  align-items: center;
  animation: ${fadeUp} 0.22s ${easing.out} both;
  background: ${({$hasNew}) => ($hasNew ? palette.emberDeep : palette.forest)};
  border: 0;
  border-radius: 999px;
  bottom: 12px;
  box-shadow: ${shadows.lifted};
  color: ${palette.white};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  gap: 6px;
  left: 50%;
  padding: 7px 14px 7px 12px;
  position: absolute;
  transition: background 0.15s ease;
  translate: -50% 0;
  white-space: nowrap;
  z-index: 2;

  &:hover {
    background: ${({$hasNew}) => ($hasNew ? palette.ember : palette.moss)};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

// Where the messages the player had not read yet begin, when they opened the conversation
export const NewLine = styled.div`
  align-items: center;
  animation: ${fadeIn} 0.3s ${easing.out} both;
  color: ${palette.emberDeep};
  display: flex;
  font-size: 11px;
  font-weight: 800;
  gap: 10px;
  letter-spacing: 0.06em;
  scroll-margin-top: 12px;
  text-transform: uppercase;

  &::before,
  &::after {
    background: ${palette.ember};
    content: '';
    flex: 1;
    height: 1px;
    opacity: 0.45;
  }
`;

export const ThreadPane = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

export const ToolButton = styled.button<{$danger?: boolean}>`
  align-items: center;
  background: transparent;
  border: 0;
  border-radius: 7px;
  color: ${palette.muted};
  cursor: pointer;
  display: inline-flex;
  height: 28px;
  justify-content: center;
  padding: 0;
  transition:
    background 0.12s ease,
    color 0.12s ease;
  width: 28px;

  &:hover:enabled {
    background: ${({$danger}) => ($danger ? palette.emberWash : palette.sand)};
    color: ${({$danger}) => ($danger ? palette.emberDeep : palette.text)};
  }

  &:disabled {
    cursor: default;
    opacity: 0.5;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  @media (pointer: coarse) {
    height: 36px;
    width: 36px;
  }
`;

// Sits on the top edge of a message. It shows while the pointer is over the message, while one of its buttons has
// the keyboard focus, and after a tap on the message, which is the only way to reach it on a touch screen.
// The player of a video a message links to. It has the shape of the player from the start, so the conversation does
// not move when the video loads.
export const Video = styled.div`
  aspect-ratio: 16 / 9;
  background: ${palette.ink};
  border-radius: 10px;
  margin: 5px 0 4px;
  max-width: 100%;
  overflow: hidden;
  width: 380px;

  iframe {
    border: 0;
    display: block;
    height: 100%;
    width: 100%;
  }
`;

export const Toolbar = styled.div<{$kept: boolean}>`
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 10px;
  box-shadow:
    0 1px 2px rgba(28, 43, 37, 0.08),
    0 8px 20px -10px rgba(28, 43, 37, 0.35);
  display: flex;
  gap: 1px;
  opacity: ${({$kept}) => ($kept ? 1 : 0)};
  padding: 2px;
  pointer-events: ${({$kept}) => ($kept ? 'auto' : 'none')};
  position: absolute;
  right: 8px;
  top: -16px;
  transition: opacity 0.12s ease;
  z-index: 2;

  &:focus-within {
    opacity: 1;
    pointer-events: auto;
  }

  @media (hover: hover) {
    ${Bubble}:hover & {
      opacity: 1;
      pointer-events: auto;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;
