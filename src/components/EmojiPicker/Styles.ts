import styled, {css} from 'styled-components';

import {breakpoints, colors, fonts, inputStyle, shadows} from 'styles';

type DisplayMode = 'inline' | 'plain' | 'textarea' | 'toolbar';

export const Container = styled.div<{$displayMode: DisplayMode}>`
  ${({$displayMode}) => {
    if ($displayMode === 'textarea') {
      return css`
        margin-top: 6px;
      `;
    }

    if ($displayMode === 'plain' || $displayMode === 'toolbar') return '';

    return css`
      position: relative;
    `;
  }}

  /* A phone has emojis on its keyboard, so the picker is only kept where it is the one way to choose one */
  @media (max-width: ${breakpoints.mini}) {
    display: ${({$displayMode}) => ($displayMode === 'plain' ? 'block' : 'none')};
  }
`;

export const EmojiPicker = styled.div<{$displayMode: DisplayMode}>`
  background: ${colors.white};
  border: 1px solid ${colors.border};
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  height: 350px;
  position: absolute;
  width: 300px;
  z-index: 1000;

  ${({$displayMode}) =>
    $displayMode === 'inline'
      ? css`
          right: -50px;
          top: 40px;
        `
      : css`
          left: 0;
          top: 100%;
          margin-top: 8px;
        `}
`;

export const EmojiButton = styled.button<{
  $displayMode: DisplayMode;
  $isOpenEmojiPicker?: boolean | false;
}>`
  align-items: center;
  background: none;
  border: none;
  color: ${({$isOpenEmojiPicker}) => ($isOpenEmojiPicker ? colors.palette.blue[500] : colors.palette.gray[600])};
  cursor: pointer;
  display: flex;
  font-weight: 600;
  justify-content: center;
  outline: none;
  transition: color 0.2s;

  &:disabled {
    cursor: default;
    opacity: 0.4;
  }

  ${({$displayMode}) => {
    // Whoever uses it gives it a look
    if ($displayMode === 'plain') {
      return css`
        color: inherit;
        font: inherit;
        padding: 0;
      `;
    }

    if ($displayMode === 'textarea') {
      return css`
        height: 32px;
        width: 32px;

        &:hover {
          color: ${colors.palette.blue[500]};
        }
      `;
    }

    // One of a row of round tool buttons
    if ($displayMode === 'toolbar') {
      return css`
        border-radius: 50%;
        height: 36px;
        transition:
          background 0.15s ease,
          color 0.2s;
        width: 36px;

        &:focus-visible {
          box-shadow: ${shadows.focusRing};
        }

        @media (hover: hover) {
          &:hover:not(:disabled) {
            background: ${colors.palette.blue[50]};
            color: ${colors.palette.blue[500]};
          }
        }
      `;
    }

    return css`
      height: 40px;
      position: relative;
      width: 40px;

      &:hover {
        color: ${colors.palette.blue[500]};
      }
    `;
  }}
`;

export const EmojiGrid = styled.div`
  display: grid;
  flex: 1;
  gap: 2px;
  grid-auto-rows: max-content;
  grid-template-columns: repeat(8, 1fr);
  overflow-x: hidden;
  overflow-y: auto;
  padding: 8px;
`;

export const EmojiItem = styled.button`
  align-items: center;
  background: none;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  font-size: 24px;
  height: 32px;
  justify-content: center;
  line-height: 1;
  max-width: 32px;
  min-width: 32px;
  outline: none;
  padding: 0;
  transition: background-color 0.1s;
  width: 32px;

  &:hover {
    background-color: ${colors.palette.gray[100]};
  }
`;

export const GroupTab = styled.button<{$isActive: boolean}>`
  align-items: center;
  background: ${({$isActive}) => ($isActive ? colors.palette.gray[100] : 'none')};
  border: none;
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  flex: 1;
  font-size: 20px;
  height: 36px;
  justify-content: center;
  outline: none;
  padding: 0;
  transition: background-color 0.1s;

  &:hover {
    background-color: ${colors.palette.gray[100]};
  }
`;

export const GroupTabs = styled.div`
  border-bottom: 1px solid ${colors.border};
  display: flex;
  gap: 2px;
  padding: 8px;
`;

export const NoResults = styled.div`
  color: ${colors.palette.gray[600]};
  grid-column: 1 / -1;
  padding: 32px;
  text-align: center;
`;

export const QuickEmojis = styled.div`
  border-bottom: 1px solid ${colors.border};
  display: flex;
  justify-content: space-between;
  padding: 8px;
`;

export const SearchContainer = styled.div`
  border-bottom: 1px solid ${colors.border};
  padding: 8px;
`;

export const SearchInput = styled.input`
  ${inputStyle};
  border: 1px solid ${colors.border};
  font-family: ${fonts.family.default};
  font-size: 14px;
  width: 100%;

  &:focus {
    border-color: ${colors.palette.blue[500]};
    outline: none;
  }
`;
