import styled from 'styled-components';

import {palette} from '../../theme';

export * from '../Styles';

// A building that is queued or going up: it already holds its place on the plot, so it is drawn there, faded
export const Rising = styled.span`
  border: 1px dashed #cfc6ae;
  border-radius: 8px;
  display: inline-flex;
  padding: 2px;

  svg {
    opacity: 0.55;
  }
`;

export const RisingNote = styled.em`
  color: ${palette.goldDeep};
  font-style: normal;
`;
