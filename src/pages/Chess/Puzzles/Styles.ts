import styled from 'styled-components';

import {boardPanel, caption, chess, focusRing, rise, serif} from '../theme';

export {Controls, SideDot, Skeleton, SoundControls} from '../MatchStyles';
export {AuthButtons, Button, Detail, Error, Small, Status, TextLink} from '../Styles';

export const Challenge = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
  justify-content: space-between;
  padding: 0 0 12px;

  > strong {
    align-items: center;
    display: flex;
    font-size: 15px;
    gap: 10px;
  }

  > span {
    color: ${chess.mist};
    font-size: 13px;
  }
`;

export const Delta = styled.span<{$negative: boolean}>`
  background: ${({$negative}) => ($negative ? chess.dangerSoft : chess.mintSoft)};
  border-radius: 8px;
  color: ${({$negative}) => ($negative ? chess.rose : chess.mint)};
  font-size: 14px;
  padding: 4px 7px;
`;

export const Goal = styled.div`
  border-top: 1px solid ${chess.edge};
  margin-top: 16px;
  padding-top: 16px;

  > div:first-child {
    align-items: center;
    color: ${chess.mist};
    display: flex;
    font-size: 14px;
    gap: 8px;
    justify-content: space-between;
  }

  strong {
    color: ${chess.text};
    font-variant-numeric: tabular-nums;
  }
`;

export const Grid = styled.div`
  align-items: start;
  display: grid;
  gap: 16px clamp(18px, 3cqw, 36px);
  grid-template-columns: minmax(0, clamp(420px, 100dvh - 178px, 710px)) minmax(300px, 350px);
  grid-template-rows: auto auto auto 1fr;
  justify-content: center;

  @container chess-content (max-width: 755px) {
    gap: 12px;
    grid-template-columns: minmax(0, 580px);
    grid-template-rows: auto;
  }
`;

export const Heading = styled.header`
  align-items: center;
  display: flex;
  gap: 10px;
  justify-content: space-between;
  min-width: 0;

  h1 {
    color: ${chess.ivory};
    font-family: ${serif};
    font-size: clamp(25px, 3cqw, 33px);
    font-weight: normal;
    letter-spacing: -0.02em;
    line-height: 1.1;
    margin: 6px 0 0;
  }

  span {
    ${caption};
    color: ${chess.gold};
  }
`;

export const Line = styled.div`
  align-items: center;
  background: ${chess.sunken};
  border-radius: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 5px;

  button {
    ${focusRing};
    align-items: center;
    background: none;
    border: none;
    border-radius: 6px;
    color: ${chess.text};
    cursor: pointer;
    display: inline-flex;
    font: inherit;
    font-size: 14px;
    font-weight: 600;
    justify-content: center;
    min-height: 38px;
    min-width: 38px;
    padding: 6px;

    &:hover {
      background: ${chess.raised};
    }

    &[aria-current='step'] {
      background: ${chess.ivory};
      color: ${chess.ink};
    }
  }
`;

export const Meter = styled.div`
  display: flex;
  gap: 5px;
  margin: 10px 0 12px;

  span {
    background: ${chess.edge};
    border-radius: 4px;
    flex: 1;
    height: 8px;
    transition: background 200ms ease;
  }

  span[data-solved='true'] {
    background: ${chess.gold};
  }
`;

export const Panel = styled.section`
  ${boardPanel};
  display: grid;
  gap: 14px;
  min-width: 0;
  padding: 18px;

  @container chess-content (max-width: 500px) {
    gap: 10px;
    padding: 14px;
  }
`;

export const Score = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: 1.2fr 1fr;

  > div + div {
    border-left: 1px solid ${chess.edge};
    padding-left: 16px;
  }

  > div > span {
    color: ${chess.mist};
    font-size: 13px;
  }

  strong {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    font-size: 26px;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    gap: 7px;
    letter-spacing: -0.02em;
    margin-top: 4px;
  }

  svg {
    color: ${chess.gold};
  }
`;

export const Table = styled.div`
  grid-column: 1;
  grid-row: 1 / 5;
  min-width: 0;

  @container chess-content (max-width: 755px) {
    grid-row: 2;
  }
`;

export const Verdict = styled.div<{$missed?: boolean}>`
  animation: ${rise} 180ms ease-out;

  strong {
    align-items: center;
    color: ${({$missed}) => ($missed ? chess.rose : chess.mint)};
    display: flex;
    font-size: 18px;
    gap: 8px;
    line-height: 1.3;
    margin-bottom: 6px;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;
