import {Link as ULink} from 'react-router-dom';
import styled from 'styled-components';

import {colors, fonts, radii, shadows} from 'styles';

export const Action = styled.button`
  background: transparent;
  border: none;
  border-radius: ${radii.small};
  color: ${colors.palette.blue[600]};
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  min-height: 36px;
  padding: 0 10px;

  &:hover {
    background: ${colors.whiteHover};
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const Container = styled.section`
  padding: 0 10px 16px;
`;

export const Count = styled.span`
  color: ${colors.secondary};
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.medium};
`;

export const Heading = styled.h2`
  align-items: center;
  color: ${colors.primary};
  display: flex;
  font-size: 16px;
  font-weight: ${fonts.weight.semiBold};
  gap: 8px;
  height: 72px;
  margin: 0 10px;

  @media (max-width: 960px) {
    height: 62px;
  }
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

export const Placeholder = styled.li`
  align-items: center;
  display: flex;
  gap: 12px;
  height: 46px;
  line-height: 1;
  padding: 0 10px;
`;

export const Portrait = styled.div`
  flex-shrink: 0;
  position: relative;
`;

export const Profile = styled(ULink)`
  align-items: center;
  border-radius: ${radii.small};
  color: ${colors.primary};
  display: flex;
  gap: 12px;
  padding: 7px 10px;

  &:hover {
    background: ${colors.whiteHover};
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
  color: ${colors.secondary};
  font-size: 13px;
  padding: 6px 10px;
`;

export const Username = styled.span`
  font-size: 14px;
  font-weight: ${fonts.weight.medium};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const You = styled.span`
  color: ${colors.secondary};
  flex-shrink: 0;
  font-size: 12px;
  margin-left: auto;
`;
