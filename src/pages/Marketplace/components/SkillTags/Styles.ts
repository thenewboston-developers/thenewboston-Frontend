import styled from 'styled-components';

import {colors, fonts, radii} from 'styles';

export const List = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const Tag = styled.li`
  background: ${colors.palette.blue[50]};
  border-radius: ${radii.small};
  color: ${colors.palette.blue[800]};
  font-size: 12px;
  font-weight: ${fonts.weight.medium};
  line-height: 1.5;
  padding: 2px 8px;
`;
