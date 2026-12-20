import styled, {css} from 'styled-components';

import UEmojiPicker from 'components/EmojiPicker';
import {colors, fonts, radii, shadows} from 'styles';

const pillStyle = css`
  align-items: center;
  background: ${colors.white};
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.pill};
  color: ${colors.secondary};
  cursor: pointer;
  display: flex;
  font-family: ${fonts.family.navigation};
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  height: var(--reaction-height, 28px);
  justify-content: center;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    transform 0.1s ease;

  &:active {
    transform: scale(0.94);
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const Container = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
`;

// Drawn by the system, which lines an emoji up differently than the digits next to it
export const Emoji = styled.span`
  font-family: 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif;
  font-size: 16px;
  line-height: 1;
`;

export const Picker = styled(UEmojiPicker)`
  button {
    ${pillStyle};
    width: 34px;

    &[aria-expanded='true'] {
      background: ${colors.palette.blue[50]};
      border-color: ${colors.palette.blue[300]};
      color: ${colors.palette.blue[600]};
    }

    @media (hover: hover) {
      &:hover {
        border-color: ${colors.borderDarker};
        color: ${colors.primary};
      }
    }
  }
`;

// The reactions of the member themselves are blue, the color of what is theirs elsewhere in the conversation
export const Reaction = styled.button<{$isOwn: boolean}>`
  ${pillStyle};
  font-variant-numeric: tabular-nums;
  gap: 5px;
  padding: 0 9px 0 7px;

  ${({$isOwn}) =>
    $isOwn &&
    css`
      background: ${colors.palette.blue[50]};
      border-color: ${colors.palette.blue[300]};
      color: ${colors.palette.blue[600]};
    `}

  @media (hover: hover) {
    &:hover {
      border-color: ${({$isOwn}) => ($isOwn ? colors.palette.blue[500] : colors.borderDarker)};
    }
  }
`;
