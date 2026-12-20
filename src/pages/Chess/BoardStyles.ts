import styled from 'styled-components';

import {boardPanel, chess} from './theme';

export const Clock = styled.span<{$active: boolean}>`
  background: ${({$active}) => ($active ? chess.gold : chess.night)};
  border-radius: 7px;
  color: ${({$active}) => ($active ? chess.ink : chess.mist)};
  font-size: clamp(17px, 3vw, 22px);
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  line-height: 1.2;
  min-width: 5em;
  padding: 6px 12px;
  text-align: center;
`;

export const File = styled.span`
  bottom: 2%;
  position: absolute;
  right: 5%;
`;

export const Frame = styled.div`
  ${boardPanel};
  margin: 0 auto;
  max-width: clamp(420px, 100dvh - 234px, 640px);
  padding: 0 10px;
  width: 100%;

  @container chess-content (max-width: 480px) {
    padding: 0 5px;
  }
`;

export const Grid = styled.div`
  aspect-ratio: 1;
  border-radius: 5px;
  container-type: inline-size;
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  grid-template-rows: repeat(8, 1fr);
  overflow: hidden;
  width: 100%;
`;

export const History = styled.div`
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  max-height: 224px;
  overflow-y: auto;
  scrollbar-color: ${chess.edgeBright} transparent;

  > div {
    align-items: center;
    border-radius: 6px;
    display: grid;
    gap: 6px;
    grid-template-columns: 2.5em 1fr 1fr;
    padding: 8px;
  }

  > div:nth-child(odd) {
    background: ${chess.mintSoft};
  }

  span:first-child {
    color: ${chess.mist};
    text-align: center;
  }

  > div:last-child > span:last-child {
    color: ${chess.gold};
    font-weight: 700;
  }
`;

export const Player = styled.div`
  align-items: center;
  display: flex;
  font-size: 14px;
  gap: 8px;
  padding: 8px 0;

  svg {
    flex: 0 0 30px;
    height: 30px;
  }

  strong {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

export const Promotion = styled.div`
  align-items: center;
  background: #05161ce8;
  border-radius: 5px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  inset: 0;
  justify-content: center;
  position: absolute;

  div {
    display: flex;
    gap: 6px;
    justify-content: center;
    width: 100%;
  }

  button {
    background: ${chess.ivory};
    border: 0;
    border-radius: 8px;
    color: ${chess.ink};
    cursor: pointer;
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    min-height: 44px;
    padding: 8px 4px;
    text-transform: capitalize;
    width: min(22%, 84px);
  }

  button:hover,
  button:focus-visible {
    background: ${chess.gold};
    outline: 2px solid ${chess.gold};
  }

  > button {
    background: ${chess.mist};
  }

  svg {
    display: block;
    margin: auto;
    width: 85%;
  }
`;

export const Rank = styled.span`
  left: 5%;
  position: absolute;
  top: 3%;
`;

export const Square = styled.button<{$checked: boolean; $dark: boolean; $last: boolean; $selected: boolean}>`
  align-items: center;
  background: ${({$checked, $dark, $last, $selected}) => {
    if ($checked) return '#f7816c';
    if ($selected) return '#ffbe4d';
    if ($last) return $dark ? '#91b061' : '#d9e58b';
    return $dark ? chess.boardDark : chess.boardLight;
  }};
  border: 0;
  border-radius: 0;
  color: ${({$checked, $dark, $last, $selected}) =>
    $dark && !$last && !$selected && !$checked ? chess.ivory : chess.ink};
  display: flex;
  font-family: inherit;
  font-size: clamp(9px, 2cqw, 13px);
  font-weight: 700;
  justify-content: center;
  line-height: 1;
  min-height: 0;
  min-width: 0;
  padding: 0;
  position: relative;
  touch-action: manipulation;
  user-select: none;

  &:disabled {
    opacity: 1;
  }

  &[aria-disabled='false'] {
    cursor: pointer;
  }

  &[aria-disabled='false']:hover,
  &:focus-visible {
    box-shadow:
      inset 0 0 0 3px ${chess.ink},
      inset 0 0 0 5px ${chess.gold};
    outline: 0;
  }

  svg {
    filter: drop-shadow(0 2px 1px #0216114d);
    height: 88%;
    pointer-events: none;
    width: 88%;
  }
`;

export const Surface = styled.div`
  position: relative;
`;

export const Target = styled.span<{$capture: boolean}>`
  background: ${({$capture}) => ($capture ? 'transparent' : '#031c22a1')};
  border: ${({$capture}) => ($capture ? '0.85cqw solid #992918b8' : '0')};
  border-radius: 50%;
  box-shadow: 0 0 0 1px #fff6e48a;
  inset: ${({$capture}) => ($capture ? '3%' : '34%')};
  pointer-events: none;
  position: absolute;
`;
