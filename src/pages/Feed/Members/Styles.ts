import {Link as ULink} from 'react-router-dom';
import styled from 'styled-components';

import {colors, eyebrowStyle, fonts, radii, shadows} from 'styles';

export const Action = styled.button`
  background: transparent;
  border: none;
  border-radius: ${radii.small};
  color: ${colors.palette.blue[600]};
  cursor: pointer;
  font: inherit;
  font-weight: ${fonts.weight.semiBold};
  min-height: 40px;
  padding: 0 12px;

  &:hover {
    background: ${colors.whiteHover};
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const Container = styled.div`
  background: ${colors.white};
  display: flex;
  flex-direction: column;
  font-family: ${fonts.family.navigation};
  height: 100%;
`;

export const Count = styled.span`
  background: ${colors.background};
  border-radius: ${radii.pill};
  color: ${colors.secondary};
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};
  padding: 3px 9px;
`;

export const GroupTitle = styled.h3`
  ${eyebrowStyle};
  margin: 20px 10px 8px;
`;

export const Header = styled.h2`
  align-items: center;
  border-bottom: 1px solid ${colors.borderSubtle};
  color: ${colors.primary};
  display: flex;
  flex: 0 0 72px;
  font-size: 16px;
  font-weight: ${fonts.weight.semiBold};
  gap: 8px;
  margin: 0;
  padding: 0 20px;

  @media (max-width: 960px) {
    padding-right: 56px;
  }
`;

export const List = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0 10px 16px;
  scrollbar-color: ${colors.borderDarker} transparent;
  scrollbar-width: thin;
`;

export const OnlineDot = styled.span`
  background: ${colors.palette.green[600]};
  border: 2px solid ${colors.white};
  border-radius: 50%;
  bottom: -1px;
  height: 12px;
  position: absolute;
  right: -1px;
  width: 12px;
`;

export const Portrait = styled.div`
  flex-shrink: 0;
  position: relative;
`;

export const Profile = styled(ULink)<{$online: boolean}>`
  align-items: center;
  border-radius: ${radii.small};
  color: ${({$online}) => ($online ? colors.primary : colors.secondary)};
  display: flex;
  gap: 12px;
  padding: 7px 10px;
  text-decoration: none;

  &:hover {
    background: ${colors.whiteHover};
    color: ${colors.primary};
    text-decoration: none;
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const Rows = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const Status = styled.div`
  align-items: center;
  color: ${colors.secondary};
  display: flex;
  flex-direction: column;
  font-size: 13px;
  gap: 8px;
  padding: 16px 0;
  text-align: center;
`;

export const Username = styled.span`
  font-size: 14px;
  font-weight: ${fonts.weight.medium};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
