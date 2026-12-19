import styled from 'styled-components';

import {colors} from 'styles';

export const Anchor = styled.a`
  color: ${colors.palette.blue[400]};
  text-decoration: none;

  &:hover {
    color: ${colors.palette.blue[500]};
    text-decoration: underline;
  }
`;
