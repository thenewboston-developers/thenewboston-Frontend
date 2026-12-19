import {Link} from 'react-router-dom';
import styled from 'styled-components';

import {breakpoints, colors, fonts, radii, shadows} from 'styles';

import {IconButton as UIconButton, TextButton as UTextButton} from '../Inbox/Styles';

export const Back = styled(UIconButton).attrs({as: Link})<{to: string}>`
  display: none;

  @media (max-width: ${breakpoints.mobile}) {
    display: flex;
  }
`;

export const Container = styled.div`
  --thread-padding: clamp(12px, 2vw, 28px);
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  min-width: 0;
`;

export const Header = styled.header`
  align-items: center;
  border-bottom: 1px solid ${colors.borderSubtle};
  display: flex;
  flex-shrink: 0;
  gap: 8px;
  height: 72px;
  padding: 0 12px 0 var(--thread-padding);

  @media (max-width: ${breakpoints.mobile}) {
    gap: 2px;
    height: 62px;
    padding: 0 6px;
  }
`;

export const Member = styled(Link)`
  align-items: center;
  border-radius: ${radii.medium};
  color: inherit;
  display: flex;
  gap: 10px;
  margin-right: auto;
  min-width: 0;
  padding: 4px 8px 4px 4px;
  text-decoration: none;

  &:hover {
    background: ${colors.whiteHover};
    color: inherit;
    text-decoration: none;
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const MemberSpace = styled.span`
  flex: 1;
`;

export const MemberText = styled.span`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

export const Name = styled.span`
  color: ${colors.primary};
  font-family: ${fonts.family.navigation};
  font-size: 16px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
  line-height: 20px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const Notice = styled.div`
  align-items: center;
  color: ${colors.secondary};
  display: flex;
  flex: 1;
  flex-direction: column;
  font-size: 14px;
  gap: 6px;
  justify-content: center;
  line-height: 20px;
  padding: 24px;
  text-align: center;
`;

export const NoticeTitle = styled.strong`
  color: ${colors.primary};
  font-family: ${fonts.family.navigation};
  font-size: 16px;
`;

export const Online = styled.span`
  background: ${colors.palette.green[600]};
  border: 2px solid ${colors.white};
  border-radius: 50%;
  bottom: 0;
  height: 12px;
  position: absolute;
  right: 0;
  width: 12px;
`;

export const Portrait = styled.span`
  flex-shrink: 0;
  position: relative;
`;

export const SavedIcon = styled.span`
  align-items: center;
  background: ${colors.palette.blue[50]};
  border-radius: 50%;
  color: ${colors.palette.blue[600]};
  display: flex;
  flex-shrink: 0;
  height: 40px;
  justify-content: center;
  margin: 0 2px 0 4px;
  width: 40px;
`;

export const Status = styled.span<{$isTyping: boolean}>`
  color: ${({$isTyping}) => ($isTyping ? colors.palette.blue[600] : colors.secondary)};
  font-size: 12px;
  height: 16px;
  line-height: 16px;
`;

export const TextButton = styled(UTextButton)``;
