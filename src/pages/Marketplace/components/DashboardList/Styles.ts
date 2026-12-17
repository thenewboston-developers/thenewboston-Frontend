import styled from 'styled-components';

import {textButtonStyle} from '../../mixins';

export const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;

  &[aria-busy='true'] {
    opacity: 0.6;
  }
`;

export const PaginationContainer = styled.div`
  display: flex;
  justify-content: center;
`;

export const TextButton = styled.button`
  ${textButtonStyle};
`;
