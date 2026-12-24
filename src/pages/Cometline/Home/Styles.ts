import styled, {css, keyframes} from 'styled-components';

import {fonts} from 'styles';

import {caption, card, Heading, PrimaryButton} from '../Styles';
import {night} from '../theme';

// Under this width the panel moves below the game, and its top peeks out from under it
const STACKED = '900px';

const breathe = keyframes`
  50% {
    transform: translateY(-5px);
  }
`;

const floating = css`
  color: ${night.ink};
  pointer-events: none;
  position: absolute;
  text-align: center;
  text-shadow: 0 2px 14px #000000b3;
`;

export const Canvas = styled.canvas`
  display: block;
  height: 100%;
  width: 100%;
`;

export const CardLabel = styled.p`
  ${caption};
  margin: 0 0 2px;
`;

export const CardTitle = styled.h1`
  font-size: 20px;
  font-weight: ${fonts.weight.bold};
  line-height: 1.25;
  margin: 0;
`;

export const Chain = styled.div<{$breaking: boolean; $on: boolean}>`
  align-items: center;
  color: ${({$breaking, $on}) => {
    if ($breaking) return night.amber;
    return $on ? night.green : night.muted;
  }};
  display: flex;
  font-size: 17px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.bold};
  gap: 9px;
  margin-top: 8px;
`;

export const Chip = styled.div`
  align-items: center;
  background: ${night.glass};
  border: 1px solid ${night.line};
  border-radius: 999px;
  display: flex;
  gap: 5px;
  height: 38px;
  padding: 0 12px;
`;

export const ChipNumber = styled.span`
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.bold};
  min-width: 26px;
  text-align: right;
`;

export const Container = styled.div`
  background: ${night.canvas};
  color: ${night.ink};
  color-scheme: dark;
  container: cometline / inline-size;
  height: 100%;
`;

export const Countdown = styled.p`
  flex-shrink: 0;
  margin: 0;
  text-align: right;

  span {
    ${caption};
    display: block;
    margin-bottom: 2px;
  }

  strong {
    font-size: 16px;
    font-variant-numeric: tabular-nums;
  }
`;

export const Goal = styled.p`
  color: ${night.muted};
  font-size: 15px;
  line-height: 1.5;
  margin: 6px 0 0;
`;

export const IconButton = styled.button`
  align-items: center;
  background: ${night.glass};
  border: 1px solid ${night.line};
  border-radius: 50%;
  color: ${night.ink};
  cursor: pointer;
  display: flex;
  height: 38px;
  justify-content: center;
  padding: 0;
  pointer-events: auto;
  position: relative;
  width: 38px;

  /* A thumb needs more room than the icon shows */
  &::after {
    content: '';
    inset: -6px;
    position: absolute;
  }

  &:hover {
    border-color: ${night.lineStrong};
  }

  &:focus-visible {
    outline: 3px solid #ffffff;
    outline-offset: 2px;
  }
`;

export const Layout = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  grid-template-rows: minmax(0, 1fr);
  height: 100%;

  @container cometline (max-width: ${STACKED}) {
    display: block;
  }
`;

export const Panel = styled.aside`
  background: ${night.canvas};
  border-left: 1px solid ${night.line};
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow-y: auto;
  padding: 18px;

  @container cometline (max-width: ${STACKED}) {
    border-left: 0;
    border-top: 1px solid ${night.line};
    padding: 14px 14px 28px;
  }
`;

export const Paused = styled.div`
  ${floating};
  align-items: center;
  background: #070b1ab3;
  display: flex;
  flex-direction: column;
  gap: 6px;
  inset: 0;
  justify-content: center;
`;

export const Pip = styled.i<{$on: boolean}>`
  background: ${({$on}) => ($on ? 'currentColor' : '#ffffff2e')};
  border-radius: 3px;
  display: block;
  height: 5px;
  width: 12px;
`;

export const Pips = styled.span`
  display: flex;
  gap: 3px;
`;

export const Prompt = styled.div`
  bottom: 7%;
  left: 0;
  position: absolute;
  right: 0;

  @media (prefers-reduced-motion: no-preference) {
    animation: ${breathe} 1.8s ease-in-out infinite;
  }
`;

export const PromptNote = styled.p`
  color: ${night.muted};
  font-size: 14px;
  margin: 2px 0 0;
`;

export const PromptTitle = styled.p`
  font-size: 22px;
  font-weight: ${fonts.weight.bold};
  margin: 0;
`;

export const Ready = styled.div`
  ${floating};
  background: linear-gradient(${night.canvas}d9, ${night.canvas}00 240px);
  inset: 0;
  padding: 86px 20px 0;
`;

export const Retry = styled(PrimaryButton)`
  margin-top: 18px;
  pointer-events: auto;
`;

export const Rules = styled.section`
  ${card};

  li {
    color: ${night.muted};
    font-size: 14px;
    line-height: 1.55;
  }

  ul {
    display: grid;
    gap: 8px;
    margin: 10px 0 0;
    padding-left: 18px;
  }
`;

export const RulesTitle = Heading;

export const Score = styled.div`
  font-size: 34px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
  line-height: 1;
`;

export const ScoreBox = styled.div`
  left: 18px;
  pointer-events: none;
  position: absolute;
  text-shadow: 0 1px 10px #000000a6;
  top: 16px;
`;

export const ScoreNote = styled.div`
  color: ${night.muted};
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  margin-top: 5px;
`;

export const SkyCard = styled.header`
  ${card};
  align-items: center;
  display: flex;
  gap: 14px;
  justify-content: space-between;
`;

export const SkyName = styled.p`
  font-size: 30px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
  line-height: 1.15;
  margin: 0;
`;

export const SkyNumber = styled.p`
  ${caption};
  color: ${night.muted};
  margin: 0 0 4px;
`;

export const Spark = styled.svg<{$on: boolean}>`
  color: ${({$on}) => ($on ? '#a9dcff' : '#ffffff3d')};
  fill: ${({$on}) => ($on ? 'currentColor' : 'none')};
`;

export const Stage = styled.section<{$flying: boolean}>`
  cursor: pointer;
  height: 100%;
  min-height: 420px;
  overflow: hidden;
  position: relative;
  /* A tap with a moving finger must not scroll the page away in the middle of a flight */
  touch-action: ${({$flying}) => ($flying ? 'none' : 'manipulation')};
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  -webkit-touch-callout: none;
  -webkit-user-select: none;

  @container cometline (max-width: ${STACKED}) {
    height: calc(100% - 64px);
  }
`;

export const Status = styled.div`
  ${floating};
  align-items: center;
  display: flex;
  flex-direction: column;
  inset: 0;
  justify-content: center;
  padding: 20px;
`;

export const Tools = styled.div`
  display: flex;
  gap: 8px;
  pointer-events: none;
  position: absolute;
  right: 16px;
  top: 14px;
`;
