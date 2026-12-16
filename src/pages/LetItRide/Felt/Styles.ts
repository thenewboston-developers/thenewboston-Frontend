import styled, {css, keyframes} from 'styled-components';

import lantern from '../lantern.svg';
import {plate, table} from '../theme';

import grain from './grain.svg';

export type SpotState = 'deciding' | 'empty' | 'lost' | 'pulled' | 'riding' | 'waiting' | 'won';

const callPulse = keyframes`
  from { box-shadow: 0 0 0 0 ${table.gold}b3; }
  to { box-shadow: 0 0 0 10px ${table.gold}00; }
`;

const reveal = keyframes`
  from { opacity: 0; transform: translateY(4px); }
`;

export const Cards = styled.div`
  display: flex;
  gap: min(1.55cqw, 14px);
`;

export const Circle = styled.span<{$state: SpotState}>`
  align-items: center;
  background: #230f264d;
  border: 1.5px solid ${table.gold}c9;
  border-radius: 50%;
  box-shadow:
    inset 0 0 0 3px #260c2980,
    inset 0 0 0 4px #f7dc944d;
  color: ${table.goldLight};
  display: flex;
  font:
    bold calc(var(--spot-size) * 0.4) Georgia,
    serif;
  height: var(--spot-size);
  justify-content: center;
  margin-bottom: 6px;
  width: var(--spot-size);

  ${({$state}) =>
    ($state === 'pulled' || $state === 'lost') &&
    css`
      border-style: dashed;
      opacity: 0.65;
    `}

  ${({$state}) =>
    $state === 'deciding' &&
    css`
      animation: ${callPulse} 1.5s ease-out infinite;
      background: ${table.goldSoft};
      border-color: ${table.goldLight};
    `}

  ${({$state}) =>
    $state === 'won' &&
    css`
      border-color: ${table.win};
      box-shadow: 0 0 16px #6ce4ae80;
    `}

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Deal = styled.div`
  align-items: end;
  display: flex;
  gap: min(5cqw, 48px);
  justify-content: center;
  margin-top: clamp(16px, 3.7cqw, 34px);
`;

export const Felt = styled.div`
  --card-width: min(15.3cqw, 118px, max(92px, 14.5vh));
  --spot-size: clamp(58px, 12cqw, 88px);
  --chip-size: calc(var(--spot-size) * 0.76);
  align-content: center;
  background:
    radial-gradient(ellipse at 19% 8%, #ff94363b, transparent 29%),
    radial-gradient(ellipse at 81% 8%, #ff94363b, transparent 29%),
    radial-gradient(ellipse at 50% 42%, ${table.feltBright}, ${table.felt} 52%, ${table.feltDeep} 102%);
  box-shadow:
    inset 0 0 45px #110717a8,
    inset 0 -2px #dcc07991;
  display: grid;
  flex: 1;
  isolation: isolate;
  justify-items: center;
  overflow: hidden;
  padding: clamp(24px, 4cqw, 40px) 0 clamp(32px, 5.3cqw, 52px);
  position: relative;

  &::before {
    background: url(${grain});
    content: '';
    inset: 0;
    mix-blend-mode: soft-light;
    opacity: 0.72;
    pointer-events: none;
    position: absolute;
    z-index: -1;
  }

  &::after {
    border: 1px solid #edcf817d;
    border-radius: 10px 10px 50% 50% / 10px 10px 8cqw 8cqw;
    box-shadow:
      0 0 0 4px #230f2626,
      0 0 0 5px #edcf813b;
    content: '';
    inset: 13px 13px 16px;
    pointer-events: none;
    position: absolute;
    z-index: -1;
  }

  @media (max-height: 800px) {
    --card-width: min(15.3cqw, max(82px, 13.4vh));
    --spot-size: clamp(58px, 12cqw, 9.8vh);
    padding-bottom: 34px;
    padding-top: 23px;
  }

  @container play (max-width: 460px) {
    --card-width: 15.8cqw;

    &::after {
      border-radius: 10px 10px 50% 50% / 10px 10px 22px 22px;
      inset: 9px 9px 12px;
    }
  }
`;

export const Group = styled.div`
  display: grid;
  gap: 13px;
`;

export const GroupLabel = styled.span`
  ${plate};
  align-items: center;
  color: #ffede2;
  display: flex;
  font-size: clamp(9px, 1.8cqw, 12px);
  gap: 10px;
  justify-content: center;
  letter-spacing: 0.13em;
  line-height: 1.25;

  &::before,
  &::after {
    background: #ffc68170;
    content: '';
    flex: 1;
    height: 1px;
  }

  @container play (max-width: 425px) {
    gap: 0;
    letter-spacing: 0.045em;

    &::before,
    &::after {
      display: none;
    }
  }
`;

export const Result = styled.strong<{$won: boolean}>`
  animation: ${reveal} 0.25s ease both;
  background: ${({$won}) => ($won ? '#062f2c' : '#2b0e25')};
  border: 1px solid currentColor;
  border-radius: 20px;
  color: ${({$won}) => ($won ? table.win : '#ffd3ca')};
  font-variant-numeric: tabular-nums;
  padding: 6px 13px;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Ribbon = styled.div`
  align-items: center;
  color: #fff9eb;
  display: flex;
  font-size: clamp(12px, 2.35cqw, 15px);
  font-weight: 550;
  justify-content: center;
  line-height: 1.45;
  min-height: clamp(51px, 9.8cqw, min(76px, 7.7vh));
  padding: 9px 20px 6px;
  text-align: center;
  text-shadow: 0 1px 3px #2d0c2d99;
`;

export const Spot = styled.div<{$state: SpotState}>`
  color: ${({$state}) => {
    if ($state === 'won') return table.win;
    if ($state === 'lost') return table.loss;
    if ($state === 'deciding') return table.goldLight;
    return '#fae1da';
  }};
  display: grid;
  font-size: clamp(10px, 2cqw, 13px);
  font-variant-numeric: tabular-nums;
  font-weight: ${({$state}) => ($state === 'deciding' ? 700 : 500)};
  gap: 3px;
  justify-items: center;
  text-align: center;
`;

export const SpotCaption = styled.strong`
  align-items: center;
  color: ${table.ivory};
  display: flex;
  font-size: clamp(12px, 2.3cqw, 15px);
  gap: 4px;
  justify-content: center;
  line-height: 1.2;
`;

export const Spots = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  width: min(74cqw, 480px);

  @container play (max-width: 500px) {
    width: 89%;
  }
`;

export const Subtitle = styled.p`
  ${plate};
  color: #f6deb1;
  font-size: clamp(9px, 1.8cqw, 12px);
  font-weight: 600;
  letter-spacing: 0.21em;
  margin: 6px 0 0;
`;

export const Title = styled.h1`
  align-items: center;
  color: ${table.goldLight};
  display: flex;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(18px, 6.35cqw, min(54px, 5.6vh));
  font-weight: 700;
  gap: 0.4em;
  justify-content: center;
  letter-spacing: 0.1em;
  line-height: 1.05;
  text-shadow:
    0 2px 0 #99652f,
    0 4px 12px #23062199;
  text-transform: uppercase;
  white-space: nowrap;

  &::before,
  &::after {
    background: url(${lantern}) center / contain no-repeat;
    content: '';
    filter: drop-shadow(0 0 0.3em #ff9d35ab);
    height: 1.25em;
    width: 1em;
  }
`;

export const Wordmark = styled.div`
  text-align: center;
  user-select: none;
`;
