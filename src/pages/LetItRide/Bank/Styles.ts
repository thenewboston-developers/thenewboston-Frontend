import styled from 'styled-components';

import {plate, table} from '../theme';

export const Figures = styled.dl`
  background: #0c1425;
  border-radius: 10px;
  font-size: 13px;
  margin: 16px 0 0;
  padding: 14px;

  dd {
    color: ${table.ivory};
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    margin: 0;
    overflow-wrap: anywhere;
  }

  div {
    color: ${table.mist};
    display: flex;
    gap: 12px;
    justify-content: space-between;

    & + div {
      margin-top: 10px;
    }
  }

  small {
    color: ${table.mist};
    font-size: 11px;
  }
`;

export const Limits = styled.ul`
  list-style: none;
  margin: 8px 0 0;
  padding: 0;

  li {
    align-items: baseline;
    border-bottom: 1px solid ${table.line};
    color: ${table.mist};
    display: flex;
    flex-wrap: wrap;
    font-size: 13.5px;
    gap: 4px 12px;
    justify-content: space-between;
    padding: 10px 0;
  }

  strong {
    color: ${table.goldLight};
    font-variant-numeric: tabular-nums;
  }
`;

export const LimitsNote = styled.p`
  color: ${table.mist};
  font-size: 12px;
  margin: 10px 0 0;
`;

export const LimitsTitle = styled.h3`
  ${plate};
  color: ${table.gold};
  font-size: 10px;
  margin: 22px 0 0;
`;
