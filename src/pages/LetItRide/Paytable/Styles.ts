import styled, {css} from 'styled-components';

import {plate, table, tablePanel} from '../theme';

export const Basis = styled.p`
  align-items: center;
  background: #0c1425;
  border-radius: 9px;
  color: ${table.mist};
  display: flex;
  flex-wrap: wrap;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  gap: 5px;
  justify-content: space-between;
  margin: 18px 0 22px;
  padding: 12px;

  strong {
    color: ${table.ivory};
    font-weight: 600;
  }
`;

export const Footnote = styled.p`
  border-top: 1px solid ${table.line};
  color: ${table.mist};
  font-size: 12.5px;
  line-height: 1.55;
  margin: 4px 0 0;
  padding-top: 14px;
`;

export const Paytable = styled.section`
  ${tablePanel};
  display: flex;
  flex-direction: column;
  padding: clamp(16px, 2cqw, 24px);
`;

export const Row = styled.tr<{$held: boolean; $won: boolean}>`
  td,
  th {
    border-top: 1px solid ${table.line};
    padding: 10px 0;
    transition: background 0.3s ease;
  }

  td {
    color: ${table.mist};
    font-variant-numeric: tabular-nums;
    font-weight: 500;
    padding-left: 6px;
    text-align: right;
    white-space: nowrap;
  }

  td:last-child {
    color: ${table.goldLight};
    font-weight: 650;
    padding-left: 14px;
  }

  th {
    color: ${table.ivory};
    font-weight: 500;
    text-align: left;
  }

  &:first-child th {
    color: ${table.gold};
    font-weight: 650;
  }

  ${({$held, $won}) =>
    ($held || $won) &&
    css`
      && td,
      && th {
        background: ${$won ? '#7fe3b026' : table.goldSoft};
        color: ${$won ? table.win : table.goldLight};
      }

      th {
        padding-left: 6px;
      }

      td:last-child {
        padding-right: 6px;
      }
    `}

  @media (max-height: 760px), (max-width: 768px) {
    td,
    th {
      padding-bottom: 8px;
      padding-top: 8px;
    }
  }
`;

export const Table = styled.table`
  border-collapse: collapse;
  flex: 1;
  font-size: clamp(12px, 1.4cqw, 14px);
  height: 100%;
  line-height: 1.4;
  width: 100%;

  thead th {
    ${plate};
    color: ${table.mist};
    font-size: 10px;
    letter-spacing: 0.08em;
    padding: 0 0 10px;
    text-align: right;
    white-space: nowrap;

    &:first-child {
      text-align: left;
    }

    &:last-child {
      padding-left: 14px;
    }
  }

  @container (max-width: 810px) {
    font-size: 13px;
  }
`;

export const Tag = styled.span`
  display: block;
  font-size: 11px;
  font-weight: 700;
`;
