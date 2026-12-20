import styled, {css} from 'styled-components';

import UModal, {ModalBody as UModalBody} from 'components/Modal';
import UPostImagesInput from 'components/PostImagesInput';
import {Grid} from 'components/PostImagesInput/Styles';
import {breakpoints, colors, controlStyle, fonts, radii, shadows} from 'styles';

import {IconButton as UIconButton} from '../../Inbox/Styles';

export const Bar = styled.div<{$isDropTarget?: boolean}>`
  align-items: flex-end;
  background: ${colors.whiteHover};
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.large};
  display: flex;
  gap: 6px;
  padding: 7px 7px 7px 14px;
  position: relative;
  transition:
    background 0.15s ease,
    border-color 0.15s ease;

  &:focus-within {
    background: ${colors.white};
    border-color: ${colors.palette.blue[400]};
  }

  ${({$isDropTarget}) =>
    $isDropTarget &&
    css`
      && {
        background: ${colors.palette.blue[50]};
        border-color: ${colors.palette.blue[500]};
        border-style: dashed;
      }
    `}
`;

export const Body = styled(UModalBody)`
  display: grid;
  font-size: 14px;
  gap: 16px;
  grid-template-columns: minmax(0, 1fr);
  padding: 16px;
`;

export const CoinButton = styled(UIconButton)`
  height: 36px;
  width: 36px;

  &:disabled {
    cursor: default;
    opacity: 0.5;
  }

  &:hover:not(:disabled) {
    background: ${colors.palette.blue[50]};
    color: ${colors.palette.blue[600]};
  }
`;

export const Count = styled.span<{$isFull: boolean}>`
  background: ${colors.white};
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.pill};
  color: ${({$isFull}) => ($isFull ? colors.accent : colors.secondary)};
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};
  line-height: 16px;
  padding: 1px 8px;
  pointer-events: none;
  position: absolute;
  right: 12px;
  top: -10px;
`;

// Covers the field while images are held over it, so it is plain where they will land
export const DropHint = styled.div`
  align-items: center;
  background: ${colors.palette.blue[50]};
  border-radius: inherit;
  color: ${colors.palette.blue[600]};
  display: flex;
  font-family: ${fonts.family.navigation};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  gap: 8px;
  inset: 0;
  justify-content: center;
  pointer-events: none;
  position: absolute;
  z-index: 1;
`;

export const Error = styled.span`
  color: ${colors.accent};
  font-size: 13px;
`;

export const Field = styled.label`
  display: flex;
  flex-direction: column;
  font-weight: ${fonts.weight.semiBold};
  gap: 6px;

  input,
  select,
  textarea {
    ${controlStyle};
    font-size: 16px;
    padding: 10px 12px;
    width: 100%;
  }

  textarea {
    resize: vertical;
  }
`;

export const Form = styled.div`
  min-width: 0;
`;

export const Modal = styled(UModal)`
  max-height: calc(100dvh - 24px);
  overflow-y: auto;
  overscroll-behavior: contain;
  width: 400px;
`;

// One row that scrolls sideways, so the conversation gives up as little room as it can
export const Previews = styled(UPostImagesInput)`
  margin-bottom: 6px;
  overflow-x: auto;
  padding: 3px;

  ${Grid} {
    grid-auto-columns: 80px;
    grid-auto-flow: column;
    grid-template-columns: none;
  }
`;

export const Send = styled.button`
  align-items: center;
  background: ${colors.palette.blue[500]};
  border: none;
  border-radius: ${radii.medium};
  color: ${colors.white};
  cursor: pointer;
  display: flex;
  flex-shrink: 0;
  height: 36px;
  justify-content: center;
  padding: 0;
  transition: background 0.15s ease;
  width: 36px;

  &:disabled {
    cursor: default;
    opacity: 0.5;
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }

  @media (hover: hover) {
    &:hover:not(:disabled) {
      background: ${colors.palette.blue[800]};
    }
  }
`;

export const Summary = styled.div`
  background: ${colors.palette.blue[50]};
  border-radius: ${radii.medium};
  color: ${colors.palette.blue[800]};
  font-weight: ${fonts.weight.semiBold};
  overflow-wrap: anywhere;
  padding: 12px;
`;

export const Textarea = styled.textarea`
  background: transparent;
  border: none;
  color: ${colors.primary};
  flex: 1;
  font: inherit;
  font-size: 15px;
  line-height: 22px;
  max-height: min(146px, 25dvh);
  min-height: 36px;
  min-width: 0;
  outline: none;
  overflow-y: auto;
  padding: 7px 0;
  resize: none;

  &::placeholder {
    color: ${colors.secondary};
    opacity: 1;
  }

  @media (max-width: ${breakpoints.mobile}) {
    font-size: 16px;
  }
`;
