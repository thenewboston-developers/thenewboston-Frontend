import {Link as ULink} from 'react-router-dom';
import styled from 'styled-components';

import {boardPanel, chess, focusRing, ghostButton, goldButton, serif} from '../theme';

export const Axis = styled.div`
  color: ${chess.quiet};
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  gap: 4px;
  justify-content: space-between;

  @container chess-content (max-width: 380px) {
    span:nth-child(2) {
      flex-basis: 100%;
      order: 1;
      text-align: center;
    }
  }
`;

export const Breakdown = styled.div`
  background: ${chess.raised};
  border-radius: 6px;
  display: flex;
  height: 10px;
  margin-bottom: 10px;
  overflow: hidden;
`;

export const Change = styled.span<{$delta: number}>`
  color: ${({$delta}) => {
    if (!$delta) return chess.mist;
    return $delta > 0 ? chess.mint : chess.rose;
  }};
  font-size: 14px;
  font-weight: 600;
`;

export const Columns = styled.div`
  display: grid;
  gap: 16px;
  grid-template-columns: minmax(0, 1fr) minmax(320px, 32%);
  margin-bottom: 16px;

  @container chess-content (max-width: 800px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Cursor = styled.div`
  background: ${chess.gold}99;
  bottom: 0;
  position: absolute;
  top: 0;
  width: 1px;

  span {
    background: ${chess.gold};
    border: 2px solid ${chess.ink};
    border-radius: 50%;
    box-shadow: 0 0 0 4px ${chess.gold}30;
    height: 13px;
    position: absolute;
    transform: translate(-50%, -50%);
    width: 13px;
  }
`;

export const Description = styled.p`
  color: ${chess.mist};
  font-size: 13px;
  line-height: 1.6;
  margin: 16px 0 0;
`;

export const Empty = styled.div`
  align-items: center;
  color: ${chess.mist};
  display: flex;
  flex-direction: column;
  font-size: 15px;
  gap: 12px;
  height: 100%;
  justify-content: center;
  line-height: 1.6;
  min-height: 220px;
  text-align: center;

  span {
    max-width: 42ch;
  }

  svg {
    color: ${chess.gold};
  }

  button {
    ${ghostButton};
  }
`;

export const GridLine = styled.div`
  border-top: 1px dashed ${chess.edgeBright};
  left: 0;
  position: absolute;
  right: 0;

  span {
    color: ${chess.mist};
    font-size: 12px;
    position: absolute;
    right: calc(100% + 10px);
    transform: translateY(-50%);
  }
`;

export const Header = styled.div`
  align-items: center;
  color: ${chess.mist};
  display: flex;
  flex-wrap: wrap;
  font-size: 13px;
  gap: 8px;
  justify-content: space-between;

  h1 {
    color: ${chess.ivory};
    font: 500 clamp(32px, 5cqi, 52px) / 1.2 ${serif};
    letter-spacing: -0.035em;
    margin: 0;
  }
`;

export const Outcome = styled.span`
  background: ${chess.raised};
  border-radius: 6px;
  color: ${chess.mist};
  font-size: 12px;
  font-weight: 600;
  padding: 5px;
  text-align: center;
  width: 58px;

  &[data-result='win'] {
    background: ${chess.mintSoft};
    color: ${chess.mint};
  }

  &[data-result='loss'] {
    background: ${chess.dangerSoft};
    color: ${chess.rose};
  }
`;

export const Panel = styled.section`
  ${boardPanel};
  font-variant-numeric: tabular-nums;
  min-width: 0;
  padding: clamp(14px, 2cqi, 24px);

  h2 {
    color: ${chess.ivory};
    font-size: 19px;
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.3;
    margin: 0;
  }
`;

export const PlayLink = styled(ULink)`
  ${goldButton};

  &:hover {
    color: ${chess.ink};
  }
`;

export const Plot = styled.div`
  height: 168px;
  margin: 20px 10px 16px 44px;
  position: relative;

  &:focus-within {
    outline: 2px solid ${chess.gold};
    outline-offset: 6px;
  }

  svg {
    overflow: visible;
    position: absolute;
  }

  input {
    cursor: crosshair;
    height: 100%;
    inset: 0;
    margin: 0;
    opacity: 0;
    position: absolute;
    width: 100%;
  }
`;

export const Pools = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: 20px 0 16px;

  button {
    ${boardPanel};
    ${focusRing};
    align-items: baseline;
    cursor: pointer;
    display: flex;
    flex-wrap: wrap;
    font-family: inherit;
    gap: 5px 10px;
    padding: clamp(12px, 1.6cqi, 20px);
    text-align: left;

    &:hover {
      border-color: ${chess.mint};
    }

    &[aria-pressed='true'] {
      background: linear-gradient(135deg, #1d4a49, ${chess.panel});
      border-color: ${chess.gold};
      box-shadow: inset 0 0 0 1px ${chess.gold};

      span {
        color: ${chess.gold};
      }
    }
  }

  span {
    align-items: center;
    color: ${chess.mist};
    display: flex;
    flex-basis: 100%;
    font-size: 15px;
    font-weight: 600;
    gap: 6px;
  }

  strong {
    color: ${chess.ivory};
    font-size: clamp(24px, 3cqi, 34px);
    font-weight: 600;
    letter-spacing: -0.03em;
  }

  small {
    color: ${chess.mist};
    font-size: 13px;
  }

  @container chess-content (max-width: 670px) {
    gap: 8px;
    grid-template-columns: repeat(2, minmax(0, 1fr));

    small {
      flex-basis: 100%;
    }
  }
`;

export const Ranges = styled.div`
  background: ${chess.sunken};
  border: 1px solid ${chess.edge};
  border-radius: 10px;
  display: flex;
  padding: 3px;

  button {
    ${focusRing};
    background: transparent;
    border: none;
    border-radius: 7px;
    color: ${chess.mist};
    cursor: pointer;
    font-family: inherit;
    font-size: 13px;
    font-weight: 600;
    min-height: 34px;
    min-width: 40px;

    &:hover,
    &[aria-pressed='true'] {
      background: ${chess.raised};
      color: ${chess.mint};
    }
  }
`;

export const Readout = styled.div`
  align-items: baseline;
  color: ${chess.mist};
  display: flex;
  flex-wrap: wrap;
  font-size: 13px;
  gap: 4px 10px;
  margin-top: 10px;

  @container chess-content (max-width: 400px) {
    span:last-child {
      flex-basis: 100%;
    }
  }

  strong {
    color: ${chess.ivory};
    font-size: 32px;
    font-weight: 600;
  }
`;

export const Row = styled.div`
  ${focusRing};
  align-items: center;
  border-top: 1px solid ${chess.edge};
  color: ${chess.mist};
  display: flex;
  font-size: 14px;
  gap: 14px;
  padding: 14px 0;

  &:first-of-type {
    margin-top: 14px;
  }

  &:last-child {
    padding-bottom: 0;
  }

  &[href]:hover {
    color: ${chess.mint};
    text-decoration: none;

    strong {
      color: ${chess.mint};
    }
  }

  div {
    flex: 1;
    overflow-wrap: anywhere;
  }

  strong {
    color: ${chess.text};
    font-weight: 600;
  }

  time {
    display: block;
    font-size: 12px;
    margin-top: 4px;
  }

  ${Change} {
    min-width: 3ch;
    text-align: right;
  }

  @container chess-content (max-width: 500px) {
    gap: 8px;

    svg {
      display: none;
    }
  }
`;

export const Stats = styled.dl`
  display: flex;
  gap: 8px;
  justify-content: space-between;
  margin: 22px 0;

  dt {
    color: ${chess.mist};
    font-size: 13px;
  }

  dd {
    color: ${chess.ivory};
    font-size: 22px;
    font-weight: 600;
    margin: 4px 0 0;
  }
`;

export const Training = styled.div`
  border-top: 1px solid ${chess.edge};
  margin-top: 20px;
  padding-top: 18px;

  strong {
    align-items: center;
    color: ${chess.ivory};
    display: flex;
    gap: 4px;
  }

  svg {
    color: ${chess.gold};
  }

  progress {
    accent-color: ${chess.gold};
    display: block;
    height: 14px;
    margin: 8px 0 14px;
    width: 100%;
  }
`;
