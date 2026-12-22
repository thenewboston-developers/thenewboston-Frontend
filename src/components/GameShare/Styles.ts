import styled from 'styled-components';

import UModal from 'components/Modal';
import {colors, fonts, shadows} from 'styles';

export const Action = styled.button`
  align-items: center;
  background: white;
  border: 1px solid ${colors.borderDarker};
  border-radius: 12px;
  color: ${colors.primary};
  cursor: pointer;
  display: inline-flex;
  flex: 1 1 calc(50% - 5px);
  font: 600 14px/1.4 ${fonts.family.default};
  gap: 8px;
  justify-content: center;
  min-height: 44px;
  min-width: 120px;
  padding: 8px 12px;

  &:hover {
    background: ${colors.whiteHover};
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  width: 100%;
`;

export const Body = styled.div`
  display: grid;
  gap: 16px;
  padding: 16px;
`;

export const Card = styled.div<{$tint: string}>`
  align-items: center;
  background: ${({$tint}) => $tint};
  border-radius: 14px;
  color: white;
  display: flex;
  gap: 14px;
  line-height: 1.4;
  overflow: hidden;
  padding-right: 16px;

  img {
    align-self: stretch;
    min-height: 114px;
    object-fit: cover;
    width: 34%;
  }

  div {
    font-size: 15px;
    overflow-wrap: anywhere;
    padding: 16px 0;
  }

  strong {
    display: block;
    font-size: 19px;
    margin-bottom: 4px;
  }
`;

export const Fallback = styled.label`
  color: ${colors.secondary};
  font-size: 14px;
  width: 100%;

  textarea {
    border: 1px solid ${colors.borderDarker};
    border-radius: 8px;
    display: block;
    font: inherit;
    margin-top: 6px;
    padding: 8px;
    resize: vertical;
    width: 100%;
  }
`;

export const Feed = styled(Action)`
  background: ${colors.palette.blue[600]};
  border-color: transparent;
  color: white;
  flex-basis: 100%;

  &:hover {
    background: ${colors.palette.blue[800]};
  }
`;

export const Modal = styled(UModal)`
  color: ${colors.primary};
  color-scheme: light;
  max-height: calc(100dvh - 24px);
  overflow-y: auto;
  overscroll-behavior: contain;
  width: 432px;
`;

export const Note = styled.p`
  color: ${colors.secondary};
  font-size: 14px;
  line-height: 1.5;
  margin: 0;
  width: 100%;
`;

export const Trigger = styled(Action)<{$compact?: boolean}>`
  border-radius: 999px;
  flex: 0 0 auto;
  min-height: 36px;
  min-width: 0;
  padding: ${({$compact}) => ($compact ? '6px 9px' : '6px 13px')};
  width: fit-content;
`;
