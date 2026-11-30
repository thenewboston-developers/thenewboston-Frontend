import styled from 'styled-components';

import {breakpoints, colors, fonts} from 'styles';

// As tall as its controls with and without them, so the list below never moves
export const Container = styled.div`
  align-items: center;
  display: flex;
  gap: 12px 16px;
  justify-content: space-between;
  margin-bottom: 16px;
  min-height: 40px;

  @media (max-width: ${breakpoints.mini}) {
    align-items: stretch;
    flex-direction: column;
    justify-content: center;
  }
`;

export const Controls = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  gap: 12px;
  min-width: 0;

  @media (max-width: ${breakpoints.mini}) {
    flex-wrap: wrap;
  }
`;

export const Summary = styled.div`
  color: ${colors.secondary};
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  line-height: 1.4;
  min-width: 0;
  overflow-wrap: anywhere;

  strong {
    color: ${colors.primary};
    font-weight: ${fonts.weight.bold};
  }
`;
