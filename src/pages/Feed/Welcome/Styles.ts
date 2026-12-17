import {Link as ULink} from 'react-router-dom';
import styled from 'styled-components';

import UAuthButtons from 'components/AuthButtons';
import {breakpoints, colors, fonts, radii, shadows} from 'styles';

export const AuthButtons = styled(UAuthButtons)`
  flex: 1 1 220px;
  gap: 8px;
  justify-content: flex-end;

  > button {
    border-radius: ${radii.medium};
    flex: 1;
    height: 40px;
    max-width: 156px;
    padding: 0 10px;
    white-space: nowrap;
  }

  @media (max-width: ${breakpoints.mini}) {
    > button {
      max-width: none;
    }
  }
`;

export const BrowseLink = styled(ULink)`
  align-items: center;
  color: ${colors.palette.blue[600]};
  display: inline-flex;
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  gap: 4px;
  min-height: 42px;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const Container = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  font-family: ${fonts.family.navigation};
  gap: 8px 16px;
`;

export const ErrorMessage = styled.p`
  color: ${colors.palette.red[700]};
  flex-basis: 100%;
  font-size: 13px;
  margin: 0;
`;

export const Games = styled.div`
  align-items: center;
  display: flex;
  flex: 1 1 294px;
  gap: 12px;

  @media (max-width: ${breakpoints.mini}) {
    justify-content: space-between;
  }
`;

export const Heading = styled.h2`
  color: ${colors.primary};
  font-size: 15px;
  font-weight: ${fonts.weight.semiBold};
  margin: 0;

  @media (max-width: 1350px) {
    display: none;
  }
`;

export const PlayButton = styled.button`
  align-items: center;
  background: #1f382c;
  border: none;
  border-radius: ${radii.medium};
  color: ${colors.white};
  cursor: pointer;
  display: flex;
  font: inherit;
  font-size: 14px;
  font-weight: ${fonts.weight.bold};
  gap: 9px;
  line-height: 1.3;
  padding: 6px 12px 6px 6px;
  text-align: left;
  white-space: nowrap;

  img {
    border-radius: ${radii.small};
    object-fit: cover;
  }

  small {
    color: #d7e8cb;
    display: block;
    font-size: 12px;
    font-weight: ${fonts.weight.medium};
  }

  &:disabled {
    cursor: wait;
    opacity: 0.75;
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }

  &:hover:enabled {
    background: #31513e;
  }
`;
