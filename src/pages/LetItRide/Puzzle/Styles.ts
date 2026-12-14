import styled from 'styled-components';

import {focusRing, table, toolButton} from '../theme';

export const Card = styled.span<{$red: boolean}>`
  background: ${table.ivory};
  border-radius: 5px;
  color: ${({$red}) => ($red ? table.red : table.spade)};
  font:
    bold 16px Georgia,
    serif;
  padding: 8px 4px;
  text-align: center;
  width: 40px;
`;

export const Cards = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
`;

export const Lantern = styled.img<{$lit: boolean}>`
  filter: ${({$lit}) => ($lit ? 'drop-shadow(0 0 5px #ff8a29)' : 'grayscale(1)')};
  height: 22px;
  opacity: ${({$lit}) => ($lit ? 1 : 0.45)};
`;

export const Next = styled.button`
  ${toolButton};
  background: ${table.goldSoft};
  color: ${table.goldLight};
  display: block;
  margin-top: 8px;
`;

export const Options = styled.div`
  display: grid;
  gap: 5px;
  grid-template-columns: repeat(auto-fit, minmax(min(132px, 100%), 1fr));

  button {
    ${toolButton};
    border-color: ${table.lineStrong};
    padding: 4px 6px;
  }
`;

export const Puzzle = styled.details`
  border-top: 1px solid ${table.line};
  color: ${table.mist};
  font-size: 13px;
  line-height: 1.5;
  padding-top: 8px;

  strong {
    color: ${table.ivory};
  }

  summary {
    ${focusRing};
    color: ${table.goldLight};
    cursor: pointer;
    font-weight: 600;
    line-height: 36px;
  }
`;

export const Score = styled.span`
  align-items: center;
  display: inline-flex;
  gap: 5px;
  margin-left: 12px;
  vertical-align: middle;
`;
