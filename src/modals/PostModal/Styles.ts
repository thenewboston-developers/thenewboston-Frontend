import {Form as UForm} from 'formik';
import styled, {css, keyframes} from 'styled-components';

import UAvatar from 'components/Avatar';
import UMentionTextarea from 'components/MentionTextarea';
import UModal from 'components/Modal';
import {Content as ModalContent} from 'components/Modal/Styles';
import {breakpoints, colors, fonts, radii, shadows} from 'styles';

// The form hangs from a fixed distance below the top of the window, so it grows downwards while the post is written
const TOP = 'clamp(16px, 10vh, 96px)';

const appear = keyframes`
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
`;

const openModal = keyframes`
  from {
    opacity: 0;
    transform: translate(-50%, 8px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translate(-50%, 0) scale(1);
  }
`;

const openSheet = keyframes`
  from {
    opacity: 0;
    transform: translateY(24px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`;

export const Author = styled.div`
  align-items: center;
  display: flex;
  gap: 12px;
  min-width: 0;
`;

export const AuthorName = styled.div`
  color: ${colors.primary};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const AuthorNote = styled.div`
  color: ${colors.secondary};
  font-size: 12px;
  line-height: 1.4;
  margin-top: 2px;
`;

export const AuthorText = styled.div`
  min-width: 0;
`;

export const Avatar = styled(UAvatar)`
  flex-shrink: 0;
`;

export const Body = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 16px 20px 20px;

  @media (max-width: ${breakpoints.mini}) {
    padding: 16px 16px 20px;
  }
`;

export const ChannelNotice = styled.div`
  color: ${colors.palette.red[600]};
  font-size: 13px;
  line-height: 1.5;
  padding: 0 16px 10px;

  ${Body} & {
    padding: 0;
  }
`;

export const ChannelPicker = styled.div`
  align-items: center;
  display: flex;
  max-width: 100%;
  min-width: 0;
  position: relative;

  svg {
    color: ${colors.secondary};
    pointer-events: none;
    position: absolute;
    right: 12px;
  }
`;

export const ChannelSelect = styled.select`
  appearance: none;
  background: ${colors.white};
  border: 1px solid ${colors.borderDarker};
  border-radius: ${radii.pill};
  color: ${colors.primary};
  cursor: pointer;
  field-sizing: content;
  font-family: ${fonts.family.default};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  height: 38px;
  max-width: 100%;
  min-width: 0;
  padding: 0 36px 0 14px;
  text-overflow: ellipsis;

  &:disabled {
    color: ${colors.secondary};
    cursor: default;
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }

  @media (hover: hover) {
    &:hover:not(:disabled) {
      background: ${colors.whiteHover};
    }
  }
`;

// Covers the form, so nothing in it can be used until the question is answered
export const Discard = styled.div`
  align-items: center;
  animation: ${appear} 0.15s ease-out;
  backdrop-filter: blur(2px);
  background: rgba(255, 255, 255, 0.86);
  border-radius: 20px;
  display: flex;
  inset: 0;
  justify-content: center;
  padding: 24px;
  position: absolute;
  z-index: 2;

  @media (max-width: ${breakpoints.mini}) {
    border-radius: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const DiscardButton = styled.button<{$tone: 'danger' | 'neutral'}>`
  border: 1px solid transparent;
  border-radius: ${radii.pill};
  cursor: pointer;
  font-family: ${fonts.family.default};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  height: 40px;
  padding: 0 18px;
  transition: background 0.15s ease;

  ${({$tone}) =>
    $tone === 'danger'
      ? css`
          background: ${colors.palette.red[500]};
          color: ${colors.white};

          @media (hover: hover) {
            &:hover {
              background: ${colors.palette.red[600]};
            }
          }
        `
      : css`
          background: ${colors.white};
          border-color: ${colors.borderDarker};
          color: ${colors.primary};

          @media (hover: hover) {
            &:hover {
              background: ${colors.whiteHover};
            }
          }
        `}

  &:focus-visible {
    box-shadow:
      0 0 0 2px ${colors.white},
      0 0 0 4px ${colors.palette.blue[500]};
    outline: none;
  }
`;

export const DiscardButtons = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: center;
  margin-top: 20px;
`;

export const DiscardCard = styled.div`
  background: ${colors.white};
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.large};
  box-shadow: ${shadows.popover};
  max-width: 340px;
  padding: 24px;
  text-align: center;
  width: 100%;
`;

export const DiscardText = styled.p`
  color: ${colors.secondary};
  font-size: 14px;
  line-height: 1.5;
  margin: 6px 0 0;
`;

export const DiscardTitle = styled.h2`
  color: ${colors.primary};
  font-size: 17px;
  font-weight: ${fonts.weight.semiBold};
  line-height: 1.3;
  margin: 0;
`;

// Shown while files are dragged over the page
export const DropZone = styled.div`
  align-items: center;
  animation: ${appear} 0.12s ease-out;
  background: rgba(232, 244, 250, 0.94);
  border: 2px dashed ${colors.palette.blue[400]};
  border-radius: 20px;
  color: ${colors.palette.blue[600]};
  display: flex;
  flex-direction: column;
  font-size: 15px;
  font-weight: ${fonts.weight.semiBold};
  gap: 10px;
  inset: 0;
  justify-content: center;
  padding: 24px;
  pointer-events: none;
  position: absolute;
  text-align: center;
  z-index: 2;

  @media (max-width: ${breakpoints.mini}) {
    border-radius: 0;
  }
`;

export const FileInput = styled.input`
  display: none;
`;

export const Footer = styled.div`
  align-items: center;
  border-top: 1px solid ${colors.borderSubtle};
  display: flex;
  flex-shrink: 0;
  gap: 12px;
  padding: 10px 16px 10px 12px;

  @media (max-width: ${breakpoints.mini}) {
    padding-bottom: max(10px, env(safe-area-inset-bottom));
  }
`;

// Not positioned, so the layers that cover the form are measured from the edges of the modal
export const Form = styled(UForm)`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
`;

export const Main = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
`;

export const Modal = styled(UModal)`
  animation-name: ${openModal};
  max-height: calc(100vh - ${TOP} - 24px);
  max-height: calc(100dvh - ${TOP} - 24px);
  top: ${TOP};
  transform: translateX(-50%);
  width: 600px;

  ${ModalContent} {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  /* On a phone the form is the whole screen, or what the keyboard leaves of it */
  @media (max-width: ${breakpoints.mini}) {
    animation-name: ${openSheet};
    border-radius: 0;
    height: 100vh;
    height: var(--post-form-height, 100dvh);
    left: 0;
    max-height: none;
    max-width: none;
    top: var(--post-form-top, 0);
    transform: none;
    width: 100%;
  }
`;

export const PostHeader = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: space-between;
`;

export const RetryButton = styled.button`
  background: transparent;
  border: none;
  color: ${colors.palette.blue[600]};
  cursor: pointer;
  font: inherit;
  font-weight: ${fonts.weight.semiBold};
  padding: 0;

  &:hover {
    text-decoration: underline;
  }
`;

export const Status = styled.div`
  color: ${colors.secondary};
  flex: 1;
  font-size: 13px;
  min-width: 0;
  overflow: hidden;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

// The text of the post: no box around it, and as tall as what has been written
export const Textarea = styled(UMentionTextarea)`
  textarea {
    background: transparent;
    border: none;
    border-radius: 0;
    color: ${colors.primary};
    font-size: 17px;
    line-height: 1.5;
    min-height: 104px;
    outline: none;
    padding: 0;

    &::placeholder {
      color: ${colors.secondary};
      opacity: 1;
    }
  }
`;

export const ToolButton = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: 50%;
  color: ${colors.palette.gray[600]};
  cursor: pointer;
  display: flex;
  height: 36px;
  justify-content: center;
  padding: 0;
  transition:
    background 0.15s ease,
    color 0.15s ease;
  width: 36px;

  &:disabled {
    cursor: default;
    opacity: 0.4;
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }

  @media (hover: hover) {
    &:hover:not(:disabled) {
      background: ${colors.palette.blue[50]};
      color: ${colors.palette.blue[500]};
    }
  }
`;

export const Tools = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  gap: 2px;
`;

export const VideoNote = styled.div`
  align-items: center;
  background: ${colors.palette.gray[50]};
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.medium};
  display: flex;
  gap: 12px;
  overflow: hidden;
`;

export const VideoText = styled.div`
  color: ${colors.secondary};
  display: flex;
  flex-direction: column;
  font-size: 13px;
  gap: 2px;
  line-height: 1.4;
  min-width: 0;
  padding: 8px 12px 8px 0;
`;

export const VideoThumbnail = styled.img`
  aspect-ratio: 16 / 9;
  background: ${colors.palette.gray[200]};
  display: block;
  flex-shrink: 0;
  object-fit: cover;
  width: 112px;
`;

export const VideoTitle = styled.span`
  color: ${colors.primary};
  font-weight: ${fonts.weight.semiBold};
`;
