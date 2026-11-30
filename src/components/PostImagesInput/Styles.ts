import UIcon from '@mdi/react';
import styled, {css} from 'styled-components';

import {colors, fonts, radii, shadows} from 'styles';

const overlayButtonStyle = css`
  align-items: center;
  background: rgba(15, 20, 25, 0.72);
  border: none;
  color: ${colors.white};
  cursor: pointer;
  display: flex;
  justify-content: center;
  padding: 0;
  transition: background 0.15s ease;

  &:disabled {
    cursor: default;
    opacity: 0.4;
  }

  &:focus-visible {
    box-shadow:
      0 0 0 2px ${colors.white},
      0 0 0 4px ${colors.palette.blue[500]};
    outline: none;
  }

  @media (hover: hover) {
    &:hover:not(:disabled) {
      background: rgba(15, 20, 25, 0.92);
    }
  }
`;

export const AddButton = styled.button`
  align-items: center;
  background: transparent;
  border: 1px solid ${colors.palette.gray[200]};
  border-radius: ${radii.pill};
  color: ${colors.palette.gray[700]};
  cursor: pointer;
  display: inline-flex;
  font-family: ${fonts.family.default};
  font-size: 13px;
  font-weight: ${fonts.weight.medium};
  gap: 6px;
  height: 36px;
  padding: 0 16px;
  transition: background 0.15s ease;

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
      background: ${colors.palette.gray[50]};
    }
  }
`;

export const AddButtonIcon = styled(UIcon)`
  flex-shrink: 0;
`;

export const AddTile = styled.button`
  align-items: center;
  aspect-ratio: 1 / 1;
  background: ${colors.palette.gray[50]};
  border: 1.5px dashed ${colors.borderDarker};
  border-radius: ${radii.medium};
  color: ${colors.secondary};
  cursor: pointer;
  display: flex;
  flex-direction: column;
  font-family: ${fonts.family.default};
  font-size: 12px;
  font-weight: ${fonts.weight.medium};
  gap: 2px;
  justify-content: center;
  padding: 0;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;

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
      background: ${colors.palette.blue[50]};
      border-color: ${colors.palette.blue[400]};
      color: ${colors.palette.blue[600]};
    }
  }
`;

export const Container = styled.div``;

export const FileInput = styled.input`
  display: none;
`;

// Positioned, so the place of every image can be measured inside it
export const Grid = styled.div<{$isDragging: boolean}>`
  cursor: ${({$isDragging}) => ($isDragging ? 'grabbing' : 'auto')};
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
  position: relative;
`;

export const Image = styled.img`
  display: block;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
  user-select: none;
  width: 100%;
`;

export const MoveButton = styled.button`
  ${overlayButtonStyle};
  border-radius: 50%;
  height: 26px;
  width: 26px;
`;

// Always there on touch screens, where nothing can be dragged; elsewhere they appear with the pointer or the focus
export const MoveButtons = styled.div`
  bottom: 6px;
  display: flex;
  gap: 6px;
  justify-content: center;
  left: 0;
  position: absolute;
  right: 0;

  @media (hover: hover) {
    opacity: 0;
    transition: opacity 0.15s ease;
  }
`;

export const Position = styled.span`
  align-items: center;
  background: rgba(15, 20, 25, 0.72);
  border-radius: ${radii.pill};
  color: ${colors.white};
  display: flex;
  font-size: 11px;
  font-weight: ${fonts.weight.semiBold};
  height: 20px;
  justify-content: center;
  left: 6px;
  min-width: 20px;
  padding: 0 6px;
  position: absolute;
  top: 6px;
`;

export const RemoveButton = styled.button`
  ${overlayButtonStyle};
  border-radius: 50%;
  height: 24px;
  position: absolute;
  right: 6px;
  top: 6px;
  width: 24px;
`;

export const Status = styled.div`
  color: ${colors.secondary};
  font-size: 13px;
  margin-top: 8px;
  min-height: 18px;
`;

export const State = styled.div`
  align-items: center;
  background: rgba(255, 255, 255, 0.72);
  color: ${colors.primary};
  display: flex;
  inset: 0;
  justify-content: center;
  position: absolute;
`;

export const StateBadge = styled.span<{$tone: 'error' | 'success'}>`
  align-items: center;
  background: ${({$tone}) => ($tone === 'error' ? colors.palette.red[500] : colors.palette.green[600])};
  border: 2px solid ${colors.white};
  border-radius: 50%;
  bottom: 6px;
  color: ${colors.white};
  display: flex;
  height: 24px;
  justify-content: center;
  position: absolute;
  right: 6px;
  width: 24px;
`;

export const Tile = styled.div<{$isDraggable: boolean; $isDragged: boolean; $isFailed: boolean}>`
  aspect-ratio: 1 / 1;
  background: ${colors.palette.gray[100]};
  border-radius: ${radii.medium};
  cursor: ${({$isDraggable}) => ($isDraggable ? 'grab' : 'default')};
  overflow: hidden;
  position: relative;
  touch-action: pan-y;
  transition:
    box-shadow 0.15s ease,
    scale 0.15s ease;

  ${({$isFailed}) =>
    $isFailed &&
    css`
      box-shadow: 0 0 0 2px ${colors.palette.red[500]};
    `}

  ${({$isDragged}) =>
    $isDragged &&
    css`
      box-shadow: ${shadows.cardHover}, ${shadows.focusRing};
      cursor: grabbing;
      scale: 1.04;
      z-index: 1;
    `}

  &:focus-within ${MoveButtons}, &:hover ${MoveButtons} {
    opacity: 1;
  }
`;
