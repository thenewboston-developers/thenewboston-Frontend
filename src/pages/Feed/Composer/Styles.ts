import styled, {css} from 'styled-components';

import UMentionTextarea from 'components/MentionTextarea';
import UPostImagesInput from 'components/PostImagesInput';
import {Grid} from 'components/PostImagesInput/Styles';
import {breakpoints, colors, radii, shadows} from 'styles';

const buttonStyle = css`
  align-items: center;
  border: none;
  border-radius: ${radii.medium};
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
`;

export const Attach = styled.button`
  ${buttonStyle};
  background: transparent;
  color: ${colors.secondary};

  @media (hover: hover) {
    &:hover:not(:disabled) {
      background: ${colors.palette.blue[50]};
      color: ${colors.palette.blue[600]};
    }
  }
`;

export const Bar = styled.div`
  align-items: flex-end;
  background: ${colors.whiteHover};
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.large};
  display: flex;
  gap: 6px;
  padding: 7px;
  transition:
    background 0.15s ease,
    border-color 0.15s ease;

  &:focus-within {
    background: ${colors.white};
    border-color: ${colors.palette.blue[400]};
  }
`;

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
  ${buttonStyle};
  background: ${colors.palette.blue[500]};
  color: ${colors.white};

  @media (hover: hover) {
    &:hover:not(:disabled) {
      background: ${colors.palette.blue[800]};
    }
  }
`;

export const Textarea = styled(UMentionTextarea)`
  flex: 1;
  min-width: 0;

  textarea {
    background: transparent;
    border: none;
    color: ${colors.primary};
    font-size: 15px;
    line-height: 22px;
    max-height: min(146px, 25dvh);
    min-height: 36px;
    outline: none;
    overflow-y: auto;
    padding: 7px 0;

    &::placeholder {
      color: ${colors.secondary};
      opacity: 1;
    }

    @media (max-width: ${breakpoints.mobile}) {
      font-size: 16px;
    }
  }
`;
