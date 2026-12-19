import styled from 'styled-components';

import {breakpoints, colors, fonts, radii, shadows} from 'styles';

import {
  IconButton as UIconButton,
  RowText as URowText,
  TextButton as UTextButton,
  Title as UTitle,
} from '../Inbox/Styles';

export const Container = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
`;

export const Field = styled.label`
  align-items: center;
  background: ${colors.whiteHover};
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.medium};
  color: ${colors.secondary};
  display: flex;
  flex-shrink: 0;
  gap: 8px;
  margin: 12px 12px 4px;
  padding: 0 12px;
  transition:
    background 0.15s ease,
    border-color 0.15s ease;

  &:focus-within {
    background: ${colors.white};
    border-color: ${colors.palette.blue[400]};
  }
`;

export const Handle = styled.span`
  color: ${colors.secondary};
  font-size: 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const Header = styled.header`
  align-items: center;
  border-bottom: 1px solid ${colors.borderSubtle};
  display: flex;
  flex-shrink: 0;
  gap: 4px;
  height: 72px;
  padding: 0 12px 0 8px;

  @media (max-width: ${breakpoints.mobile}) {
    height: 62px;
  }
`;

export const Hint = styled.div`
  align-items: center;
  color: ${colors.secondary};
  display: flex;
  flex-direction: column;
  font-size: 14px;
  gap: 6px;
  line-height: 20px;
  padding: 28px 20px;
  text-align: center;
`;

export const IconButton = styled(UIconButton)``;

export const Input = styled.input`
  background: transparent;
  border: none;
  color: ${colors.primary};
  flex: 1;
  font: inherit;
  font-size: 15px;
  height: 42px;
  min-width: 0;
  outline: none;
  padding: 0;

  &::placeholder {
    color: ${colors.secondary};
    opacity: 1;
  }

  &::-webkit-search-cancel-button {
    display: none;
  }

  @media (max-width: ${breakpoints.mobile}) {
    font-size: 16px;
  }
`;

export const Result = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${radii.medium};
  color: ${colors.primary};
  cursor: pointer;
  display: flex;
  font: inherit;
  gap: 12px;
  padding: 8px 12px;
  text-align: left;
  transition: background 0.15s ease;
  width: 100%;

  &:hover {
    background: ${colors.whiteHover};
  }

  &:focus-visible {
    box-shadow: inset ${shadows.focusRing};
    outline: none;
  }
`;

export const ResultName = styled.span`
  font-family: ${fonts.family.navigation};
  font-size: 15px;
  font-weight: ${fonts.weight.semiBold};
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const Results = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 8px;
  scrollbar-color: ${colors.borderDarker} transparent;
  scrollbar-width: thin;
`;

export const ResultText = styled(URowText)`
  gap: 2px;
`;

export const TextButton = styled(UTextButton)``;

export const Title = styled(UTitle)``;
