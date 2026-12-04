import styled, {keyframes} from 'styled-components';

import {breakpoints} from 'styles';

import {easing, fonts, palette} from '../theme';

export * from '../Styles';

const grow = keyframes`
  from {
    transform: scaleY(0);
  }

  to {
    transform: scaleY(1);
  }
`;

export const Attack = styled.div`
  align-items: center;
  border-bottom: 1px solid ${palette.lineSoft};
  display: grid;
  gap: 8px 14px;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) minmax(120px, 0.9fr);
  padding: 12px 0;

  &:last-child {
    border-bottom: 0;
  }

  > svg {
    color: ${palette.ember};
  }

  @media (max-width: 720px) {
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);

    > div:last-child {
      grid-column: 1 / -1;
    }
  }
`;

export const Bar = styled.span<{$color: string; $value: number}>`
  background: #ece6d6;
  border-radius: 999px;
  display: block;
  height: 6px;
  margin-top: 5px;
  overflow: hidden;
  width: 100%;

  &::after {
    background: ${({$color}) => $color};
    border-radius: inherit;
    content: '';
    display: block;
    height: 100%;
    transition: width 0.9s ${easing.out};
    width: ${({$value}) => Math.max(0, Math.min(100, $value))}%;
  }
`;

export const Damage = styled.div`
  font-feature-settings: 'tnum';
  font-size: 13px;
  font-weight: 700;

  small {
    color: ${palette.faint};
    font-size: 11.5px;
    font-weight: 600;
    margin-left: 6px;
  }
`;

export const Intro = styled.div`
  margin: 0 auto;
  max-width: 640px;
  padding: 10px 0 4px;
  text-align: center;

  h2 {
    font-family: ${fonts.display};
    font-size: clamp(26px, 3.4vw, 36px);
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.12;
    margin-bottom: 10px;
  }

  p {
    justify-content: center;
  }
`;

// One step of the podium. Its height, colour and place in the row come from the rank alone, so countries that share a
// rank stand on the same step.
export const Pedestal = styled.div<{$rank: number}>`
  align-items: flex-start;
  animation: ${grow} 0.9s ${easing.out} both;
  animation-delay: ${({$rank}) => (3 - $rank) * 0.15}s;
  background: ${({$rank}) =>
    ({
      1: `linear-gradient(180deg, ${palette.goldBright}, ${palette.gold})`,
      2: 'linear-gradient(180deg, #dfe6ea, #a9b6be)',
      3: 'linear-gradient(180deg, #d9a273, #a86a32)',
    })[$rank]};
  border-radius: 14px 14px 0 0;
  color: #2b1e05;
  display: flex;
  font-family: ${fonts.display};
  font-size: 34px;
  font-weight: 700;
  height: ${({$rank}) => ({1: 132, 2: 96, 3: 70})[$rank]}px;
  justify-content: center;
  padding-top: 10px;
  transform-origin: 50% 100%;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Podium = styled.div`
  align-items: flex-end;
  display: flex;
  gap: 12px;
  justify-content: center;
  margin: 26px auto 0;
  max-width: 620px;
`;

export const Rank = styled.span<{$rank: number}>`
  align-items: center;
  background: ${({$rank}) => ({1: palette.goldWash, 2: '#eef1f3', 3: '#f6e9dd'})[$rank] ?? '#f1ede2'};
  border: 1px solid ${({$rank}) => ({1: '#efdcae', 2: '#d8dee2', 3: '#e9cfb6'})[$rank] ?? palette.line};
  border-radius: 10px;
  color: ${({$rank}) => ({1: palette.goldDeep, 2: '#55646e', 3: '#8a5a2c'})[$rank] ?? palette.muted};
  display: inline-flex;
  font-size: 13px;
  font-weight: 750;
  height: 30px;
  justify-content: center;
  min-width: 36px;
  padding: 0 8px;
`;

export const Score = styled.strong<{$positive: boolean}>`
  color: ${({$positive}) => ($positive ? '#2a6248' : palette.emberDeep)};
  font-size: 15px;
`;

export const Side = styled.div`
  align-items: center;
  display: flex;
  gap: 9px;
  min-width: 0;

  strong {
    display: block;
    font-size: 13.5px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    color: ${palette.faint};
    display: block;
    font-size: 11.5px;
  }
`;

// A step is as wide as up to three countries; a larger tie wraps onto more rows above it instead. However crowded
// its neighbours are, a step keeps the width it has on a podium of three, so a country's name still fits on it.
export const Step = styled.div<{$rank: number; $size: number}>`
  display: flex;
  flex: ${({$size}) => Math.min($size, 3)} 1 0;
  flex-direction: column;
  max-width: ${({$size}) => Math.min($size, 3) * 220}px;
  min-width: min(96px, 30%);
  order: ${({$rank}) => ({1: 2, 2: 1, 3: 3})[$rank] ?? $rank};
  text-align: center;
`;

export const StepScore = styled.small<{$shared: boolean}>`
  color: #a9bfb1;
  display: block;
  font-size: 12px;
  font-weight: 600;
  margin: ${({$shared}) => ($shared ? 8 : 0)}px 0 10px;
`;

export const Tile = styled.div`
  align-items: center;
  background: #faf7ee;
  border: 1px solid ${palette.line};
  border-radius: 14px;
  display: flex;
  gap: 12px;
  padding: 12px 14px;

  span {
    color: ${palette.muted};
    display: block;
    font-size: 12px;
    font-weight: 600;
  }

  strong {
    font-feature-settings: 'tnum';
    font-size: 20px;
    letter-spacing: -0.02em;
  }
`;

export const Winner = styled.div`
  align-items: center;
  display: flex;
  flex: 1 1 96px;
  flex-direction: column;
  max-width: 220px;
  min-width: 0;

  strong {
    color: ${palette.white};
    display: block;
    font-size: 15px;
    margin-top: 8px;
    overflow-wrap: anywhere;
  }

  @media (max-width: ${breakpoints.mini}) {
    flex-basis: 84px;
  }
`;

export const Winners = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 14px 10px;
  justify-content: center;
`;
