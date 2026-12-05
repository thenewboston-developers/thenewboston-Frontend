import styled, {keyframes} from 'styled-components';

import {breakpoints} from 'styles';

import {Badge as UBadge} from '../Styles';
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

// One line of the targeting reveal. The lines of the reader's own country are tinted.
export const Attack = styled.div<{$own?: boolean}>`
  align-items: center;
  background: ${({$own}) => ($own ? palette.goldWash : 'transparent')};
  border-bottom: 1px solid ${palette.lineSoft};
  display: grid;
  gap: 8px 14px;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) minmax(120px, 0.9fr);
  margin: 0 -10px;
  padding: 12px 10px;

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

// One award: its medal and name, then the citizens who hold it. The reader's own award is gilded.
export const Award = styled.article<{$won?: boolean}>`
  background: ${({$won}) => ($won ? `linear-gradient(180deg, ${palette.goldWash}, #fdf8ea)` : '#faf7ee')};
  border: 1px solid ${({$won}) => ($won ? '#e6c979' : palette.line)};
  border-radius: 16px;
  box-shadow: ${({$won}) => ($won ? '0 10px 24px -18px rgba(154, 106, 23, 0.7)' : 'none')};
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  padding: 16px;
`;

export const AwardGrid = styled.div`
  display: grid;
  gap: 14px;
  grid-template-columns: repeat(auto-fill, minmax(min(320px, 100%), 1fr));
`;

export const AwardHead = styled.header`
  align-items: center;
  display: flex;
  gap: 12px;

  > div {
    min-width: 0;
  }

  h3 {
    font-family: ${fonts.display};
    font-size: 18px;
    font-weight: 600;
    letter-spacing: -0.01em;
    line-height: 1.2;
    margin: 0;
  }

  p {
    color: ${palette.muted};
    font-size: 12.5px;
    line-height: 1.4;
    margin: 2px 0 0;
  }
`;

export const AwardNote = styled.p`
  color: ${palette.faint};
  font-size: 12.5px;
  line-height: 1.5;
  margin: 0;
`;

const rowBorder = ({$first, $own}: {$first?: boolean; $own?: boolean}) => {
  if (!$first) return 'transparent';
  return $own ? '#e6c979' : palette.line;
};

// A citizen on an award: place, picture, name and country, then the figure. A winner stands on a card of their own.
export const AwardRow = styled.li<{$first?: boolean; $own?: boolean}>`
  align-items: center;
  background: ${({$first}) => ($first ? palette.white : 'transparent')};
  border: 1px solid ${rowBorder};
  border-radius: 12px;
  display: grid;
  gap: 10px;
  grid-template-columns: 24px auto minmax(0, 1fr) auto;
  padding: ${({$first}) => ($first ? '9px 12px 9px 10px' : '0 13px 0 11px')};
`;

export const AwardRows = styled.ol`
  display: flex;
  flex-direction: column;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const AwardYou = styled.p`
  border-top: 1px dashed ${palette.line};
  color: ${palette.muted};
  font-size: 12.5px;
  line-height: 1.5;
  margin: auto 0 0;
  padding-top: 10px;

  strong {
    color: ${palette.text};
    font-feature-settings: 'tnum';
  }
`;

const percent = (value: number) => `${Math.max(0, Math.min(100, value))}%`;

// `$ghost` is a paler stretch behind the fill: what was aimed, behind what landed
export const Bar = styled.span<{$color: string; $ghost?: number; $value: number}>`
  background: #ece6d6;
  border-radius: 999px;
  display: block;
  height: 6px;
  margin-top: 5px;
  overflow: hidden;
  position: relative;
  width: 100%;

  &::before {
    background: ${({$color}) => $color};
    border-radius: inherit;
    content: '';
    display: ${({$ghost}) => ($ghost === undefined ? 'none' : 'block')};
    height: 100%;
    inset: 0 auto 0 0;
    opacity: 0.28;
    position: absolute;
    width: ${({$ghost = 0}) => percent($ghost)};
  }

  &::after {
    background: ${({$color}) => $color};
    border-radius: inherit;
    content: '';
    display: block;
    height: 100%;
    position: relative;
    transition: width 0.9s ${easing.out};
    width: ${({$value}) => percent($value)};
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

export const Figure = styled.div`
  font-feature-settings: 'tnum';
  text-align: right;

  strong {
    display: block;
    font-size: 15px;
    letter-spacing: -0.01em;
    line-height: 1.2;
  }

  small {
    color: ${palette.faint};
    display: block;
    font-size: 11px;
    line-height: 1.3;
  }
`;

// The citizen an award row names, over the country they belong to. A long name is cut short, never wrapped.
export const Holder = styled.div`
  min-width: 0;

  a,
  small > span {
    display: block;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  strong {
    font-size: 13.5px;
  }

  small {
    align-items: center;
    color: ${palette.faint};
    display: flex;
    font-size: 11.5px;
    gap: 5px;
    margin-top: 2px;
  }
`;

// An award the reader won, named under the result
export const Honor = styled.span`
  align-items: center;
  background: rgba(246, 200, 101, 0.14);
  border: 1px solid rgba(246, 200, 101, 0.5);
  border-radius: 999px;
  color: ${palette.goldBright};
  display: inline-flex;
  font-size: 13px;
  font-weight: 650;
  gap: 6px;
  padding: 5px 12px 5px 7px;

  small {
    color: #a9bfb1;
    font-size: 11px;
    font-weight: 600;
  }
`;

export const Honors = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
  margin-top: 16px;

  > span:first-child {
    color: #a9bfb1;
    font-size: 11px;
    font-weight: 750;
    letter-spacing: 0.12em;
    text-transform: uppercase;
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

// How a country's score came about, as the sum it is: dealt, less received, makes the net score
export const Ledger = styled.div`
  align-items: stretch;
  display: grid;
  gap: 10px;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) auto minmax(0, 1.15fr);
  margin-top: 12px;

  @media (max-width: 620px) {
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  }
`;

// The round frame an award's picture stands in
export const Medallion = styled.span`
  align-items: center;
  background: radial-gradient(circle at 32% 26%, ${palette.white}, ${palette.goldWash} 72%);
  border: 2px solid ${palette.gold};
  border-radius: 50%;
  box-shadow:
    inset 0 0 0 3px rgba(255, 255, 255, 0.75),
    0 3px 8px -3px rgba(154, 106, 23, 0.55);
  display: inline-flex;
  flex-shrink: 0;
  height: 54px;
  justify-content: center;
  width: 54px;
`;

// The "Your country" mark. Where the page is narrow the row's tint says it alone, and the names keep the room.
export const Mine = styled(UBadge)`
  @media (max-width: 720px) {
    display: none;
  }
`;

export const Operator = styled.span`
  align-self: center;
  color: ${palette.faint};
  font-size: 22px;
  font-weight: 600;

  @media (max-width: 620px) {
    &:last-of-type {
      display: none;
    }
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

// A citizen's place on an award: gold, silver and bronze for the first three
export const Place = styled.span<{$rank: number}>`
  align-items: center;
  background: ${({$rank}) => ({1: palette.goldBright, 2: '#d3dce1', 3: '#dcae84'})[$rank] ?? '#ece6d6'};
  border-radius: 50%;
  color: ${({$rank}) => ({1: '#5b3d05', 2: '#44525b', 3: '#5f3a14'})[$rank] ?? palette.muted};
  display: inline-flex;
  font-size: 12px;
  font-weight: 750;
  height: 24px;
  justify-content: center;
  width: 24px;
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

// Why the score came out as it did, one sentence for attack and one for defense
export const Reasons = styled.ul`
  color: ${palette.muted};
  display: grid;
  font-size: 13.5px;
  gap: 8px;
  line-height: 1.55;
  list-style: none;
  margin: 14px 0 0;
  padding: 0;

  li {
    align-items: flex-start;
    display: flex;
    gap: 9px;
  }

  svg {
    color: ${palette.goldDeep};
    flex-shrink: 0;
    margin-top: 3px;
  }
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

// A row of the leaderboard. The reader's own country is tinted.
export const Standing = styled.tr<{$own?: boolean}>`
  background: ${({$own}) => ($own ? palette.goldWash : 'transparent')};

  tbody &:hover {
    background: ${({$own}) => ($own ? palette.goldWash : '#faf7ee')};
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

const SUM_TONES = {
  ember: {background: palette.emberWash, border: '#f3cdc2', color: palette.emberDeep},
  green: {background: '#e8f2e6', border: '#cfe2cb', color: '#2a6248'},
  plain: {background: '#faf7ee', border: palette.line, color: palette.text},
};

// One number of the score's sum
export const Sum = styled.div<{$tone?: keyof typeof SUM_TONES}>`
  background: ${({$tone = 'plain'}) => SUM_TONES[$tone].background};
  border: 1px solid ${({$tone = 'plain'}) => SUM_TONES[$tone].border};
  border-radius: 14px;
  min-width: 0;
  padding: 12px 14px;

  strong {
    color: ${({$tone = 'plain'}) => SUM_TONES[$tone].color};
    display: block;
    font-feature-settings: 'tnum';
    font-size: 26px;
    letter-spacing: -0.02em;
    line-height: 1.15;
  }

  span {
    color: ${palette.muted};
    display: block;
    font-size: 12px;
    font-weight: 600;
    margin-top: 2px;
  }

  @media (max-width: 620px) {
    &:last-child {
      grid-column: 1 / -1;
    }
  }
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

// How many weapons a line of the targeting reveal adds up
export const Weapons = styled.span`
  color: ${palette.faint};
  float: right;
  font-size: 11.5px;
  font-weight: 600;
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

// Marks the reader's own row of an award
export const You = styled.b`
  background: ${palette.gold};
  border-radius: 999px;
  color: #3d2903;
  flex-shrink: 0;
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.06em;
  line-height: 1;
  padding: 3px 6px;
  text-transform: uppercase;
`;
