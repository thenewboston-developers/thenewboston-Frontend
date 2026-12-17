import {Link as ULink} from 'react-router-dom';
import styled from 'styled-components';

import UAuthButtons from 'components/AuthButtons';
import {breakpoints, colors, fonts, radii} from 'styles';

export const AuthButtons = styled(UAuthButtons)`
  flex-shrink: 0;
  gap: 8px;

  > button {
    border-radius: ${radii.medium};
    height: 40px;
    padding: 0 16px;
  }

  @media (max-width: ${breakpoints.mini}) {
    flex: 1;
    justify-content: center;

    > button {
      flex: 1;
      padding: 0 6px;
      white-space: nowrap;
    }
  }
`;

export const Container = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  font-size: 13px;
  gap: 12px;
  justify-content: space-between;
`;

export const Content = styled.div`
  color: ${colors.secondary};
  flex: 1;

  @media (max-width: ${breakpoints.mini}) {
    display: none;
  }
`;

export const Heading = styled.h2`
  color: ${colors.primary};
  font-family: ${fonts.family.navigation};
  font-size: 16px;
  font-weight: ${fonts.weight.semiBold};
  margin: 0 0 4px;
`;

export const PlayLink = styled(ULink)`
  color: ${colors.palette.blue[600]};
  font-weight: ${fonts.weight.semiBold};
`;

export const PlayNote = styled.span`
  @media (max-width: 1250px) {
    display: none;
  }
`;
