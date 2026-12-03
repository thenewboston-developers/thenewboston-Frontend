import styled from 'styled-components';

import {Actions as UActions} from '../Styles';

// The buttons that close a card, set off from what is said above them
export const CardActions = styled(UActions)`
  margin-top: 14px;
`;

// What a card says about its weapon or defense, line under line
export const Notes = styled.div`
  display: grid;
  gap: 4px;
  margin-top: 12px;
`;
