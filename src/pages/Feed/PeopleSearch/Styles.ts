import {Link as ULink} from 'react-router-dom';
import styled, {css} from 'styled-components';

import {breakpoints, cardStyle, colors, fonts, radii, shadows} from 'styles';

const singleLine = css`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const Announcement = styled.div`
  clip-path: inset(50%);
  height: 1px;
  overflow: hidden;
  position: absolute;
  white-space: nowrap;
  width: 1px;
`;

export const Bio = styled.div`
  ${singleLine};
  color: ${colors.secondary};
  font-size: 13px;
  margin-top: 2px;
`;

export const Clear = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: 50%;
  color: ${colors.secondary};
  cursor: pointer;
  display: flex;
  flex-shrink: 0;
  height: 36px;
  justify-content: center;
  margin-right: 7px;
  width: 36px;

  &:hover {
    background: ${colors.whiteHover};
    color: ${colors.primary};
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const Container = styled.div`
  flex: 1;
  margin-left: auto;
  max-width: 360px;
  min-width: 0;
  position: relative;
  z-index: 5;

  @media (max-width: ${breakpoints.mini}) {
    max-width: none;

    &:focus-within {
      background: ${colors.white};
      left: 12px;
      position: absolute;
      right: 12px;
    }
  }
`;

export const Details = styled.div`
  flex: 1;
  min-width: 0;
`;

export const Field = styled.div`
  align-items: center;
  background: ${colors.whiteHover};
  border: 1px solid transparent;
  border-radius: ${radii.medium};
  color: ${colors.secondary};
  display: flex;
  position: relative;
  transition:
    border-color 0.15s,
    box-shadow 0.15s;

  > svg {
    left: 12px;
    pointer-events: none;
    position: absolute;
  }

  &:hover {
    border-color: ${colors.borderDarker};
  }

  &:focus-within {
    background: ${colors.white};
    border-color: ${colors.palette.blue[500]};
    box-shadow: ${shadows.focusRing};
    color: ${colors.palette.blue[500]};
  }
`;

export const Input = styled.input`
  appearance: none;
  background: transparent;
  border: none;
  color: ${colors.primary};
  flex: 1;
  font-family: ${fonts.family.default};
  font-size: 14px;
  height: 38px;
  min-width: 0;
  outline: none;
  padding: 0 8px 0 40px;

  &::placeholder {
    color: ${colors.secondary};
    opacity: 1;
  }

  &::-webkit-search-cancel-button {
    appearance: none;
  }

  @media (max-width: ${breakpoints.mobile}) {
    font-size: 16px;
  }
`;

export const Message = styled.div`
  align-items: center;
  color: ${colors.secondary};
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
  padding: 18px 12px;
  text-align: center;
`;

export const Option = styled(ULink)`
  align-items: center;
  border-radius: ${radii.medium};
  display: flex;
  gap: 12px;
  padding: 10px 12px;
  text-decoration: none;

  > svg {
    color: ${colors.secondary};
    flex-shrink: 0;
  }

  &:hover {
    text-decoration: none;
  }

  &[aria-selected='true'] {
    background: ${colors.whiteHover};

    > svg {
      color: ${colors.accent};
    }
  }
`;

export const Panel = styled.div`
  ${cardStyle};
  box-shadow: ${shadows.popover};
  left: 0;
  max-height: min(420px, 50dvh);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 6px;
  position: absolute;
  right: 0;
  top: calc(100% + 8px);
`;

export const Retry = styled.button`
  background: none;
  border: none;
  color: ${colors.palette.blue[500]};
  cursor: pointer;
  font: inherit;
  font-weight: ${fonts.weight.semiBold};
  padding: 4px;
  text-decoration: underline;
`;

export const Shortcut = styled.kbd`
  background: ${colors.white};
  border: 1px solid ${colors.borderSubtle};
  border-radius: 6px;
  color: ${colors.secondary};
  font-family: ${fonts.family.navigation};
  font-size: 12px;
  font-weight: ${fonts.weight.medium};
  padding: 3px 7px;
  margin-right: 9px;
  pointer-events: none;
  white-space: nowrap;

  @media (max-width: ${breakpoints.mobile}), (pointer: coarse) {
    display: none;
  }
`;

export const Username = styled.div`
  ${singleLine};
  font-weight: ${fonts.weight.semiBold};
`;
