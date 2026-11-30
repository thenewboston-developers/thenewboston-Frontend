import {Link} from 'react-router-dom';
import styled, {css, keyframes} from 'styled-components';

import {Card as UCard, ProfileLink as UProfileLink} from '../Styles';
import {easing, fadeUp, fonts, palette, pop, shadows} from '../theme';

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
export const ChatCard = styled(UCard)`
  scroll-margin-top: 78px;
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

  button {
    min-height: 64px;
  }

  @media (max-width: 480px) {
    button {
      min-height: 42px;
    }
  }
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

  span {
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

// One row where the thread is wide enough for it, so that it covers little of the message; two rows otherwise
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

export const Thread = styled.div`
  background: radial-gradient(600px 300px at 100% 0%, rgba(230, 170, 60, 0.06), transparent 70%), ${palette.paper};
  container-type: inline-size;
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 10px;
  max-height: 380px;
  min-height: 220px;
  overflow-y: auto;
  padding: 22px 16px 16px;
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
export const Toolbar = styled.div<{$pinned: boolean}>`
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 10px;
  box-shadow:
    0 1px 2px rgba(28, 43, 37, 0.08),
    0 8px 20px -10px rgba(28, 43, 37, 0.35);
  display: flex;
  gap: 1px;
  opacity: ${({$pinned}) => ($pinned ? 1 : 0)};
  padding: 2px;
  pointer-events: ${({$pinned}) => ($pinned ? 'auto' : 'none')};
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
