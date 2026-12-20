import {Link as ULink} from 'react-router-dom';
import styled, {keyframes} from 'styled-components';

import * as GameResult from 'components/GameResultPanel/Styles';
import {breakpoints, fonts} from 'styles';

import {boardPanel, caption, chess, focusRing, ghostButton, placeholder, rise, serif} from './theme';

// Under this width of the page the moves and controls sit below the board instead of beside it
const STACKED = '880px';

const blink = keyframes`
  0%, 80%, 100% {
    opacity: 0.25;
  }

  40% {
    opacity: 1;
  }
`;

const flag = keyframes`
  50% {
    background: #b93a31;
  }
`;

const ribbon = keyframes`
  0% {
    opacity: 0;
    transform: translateY(-50%) scaleX(0.6);
  }

  12%, 82% {
    opacity: 1;
    transform: translateY(-50%) scaleX(1);
  }

  100% {
    opacity: 0;
    transform: translateY(-50%) scaleX(1);
  }
`;

export const BoardWrap = styled.div<{$dimmed?: boolean; $reviewing?: boolean}>`
  border-radius: 8px;
  // A gold frame marks a look back at an earlier move, so it is never mistaken for the game itself
  outline: 3px solid ${({$reviewing}) => ($reviewing ? chess.gold : 'transparent')};
  outline-offset: 3px;
  position: relative;
  transition: outline-color 150ms;

  > :first-child {
    filter: ${({$dimmed}) => ($dimmed ? 'saturate(0.35) brightness(0.62)' : 'none')};
    transition: filter 200ms;
  }
`;

// What a player has taken, small enough to sit under a name
export const Captured = styled.div`
  align-items: center;
  color: ${chess.quiet};
  display: flex;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  height: 20px;
  min-width: 0;

  svg {
    flex: 0 0 20px;
    height: 20px;
    margin-right: -8px;
    width: 20px;
  }

  svg[data-gap='true'] {
    margin-left: 6px;
  }

  svg:first-child {
    margin-left: -2px;
  }

  span {
    margin-left: 12px;
  }

  span:first-child {
    margin-left: 0;
  }
`;

export const ChallengeFaces = styled.div`
  align-items: center;
  display: grid;
  gap: 10px;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  margin: 4px 0 16px;

  > span {
    ${caption};
    color: ${chess.quiet};
  }
`;

export const ChallengePlayer = styled.div`
  align-items: center;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  text-align: center;

  strong {
    font-size: 14px;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    align-items: center;
    color: ${chess.mist};
    display: inline-flex;
    font-size: 12px;
    gap: 4px;
  }

  small svg {
    height: 16px;
    width: 16px;
  }
`;

export const Check = styled.span`
  background: ${chess.dangerSoft};
  border: 1px solid ${chess.danger};
  border-radius: 999px;
  color: ${chess.rose};
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  padding: 2px 8px;
  text-transform: uppercase;
`;

export const Clock = styled.span<{$active: boolean; $low: boolean}>`
  background: ${({$active, $low}) => {
    if ($active && $low) return chess.danger;
    return $active ? chess.ivory : chess.sunken;
  }};
  border: 1px solid ${({$active}) => ($active ? 'transparent' : chess.edge)};
  border-radius: 9px;
  color: ${({$active, $low}) => {
    if ($active && $low) return '#fff';
    if ($active) return chess.ink;
    return $low ? chess.rose : chess.mist;
  }};
  flex: 0 0 auto;
  font-size: clamp(18px, 4.6cqw, 24px);
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  line-height: 1.2;
  min-width: 4.6em;
  padding: 6px 12px;
  text-align: center;
  transition:
    background 200ms,
    color 200ms;

  &[data-flagging='true'] {
    animation: ${flag} 1s ease-in-out infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;

    &[data-flagging='true'] {
      animation: none;
    }
  }
`;

export const Controls = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;

  > button {
    flex: 1 1 auto;
  }
`;

export const Expiry = styled.div`
  background: ${chess.sunken};
  border-radius: 999px;
  height: 6px;
  margin: 6px 0 0;
  overflow: hidden;

  span {
    background: ${chess.mint};
    border-radius: inherit;
    display: block;
    height: 100%;
    transition: width 1s linear;
  }
`;

export const Face = styled.div<{$computer?: boolean}>`
  align-items: center;
  background: ${({$computer}) => ($computer ? chess.raised : 'transparent')};
  border-radius: 50%;
  color: ${chess.mint};
  display: flex;
  flex: 0 0 auto;
  height: 38px;
  justify-content: center;
  position: relative;
  width: 38px;
`;

// The color a player has, as a small disc on the corner of the face
export const FaceSide = styled.span<{$white: boolean}>`
  background: ${({$white}) => ($white ? chess.ivory : chess.night)};
  border: 2px solid ${chess.canvas};
  border-radius: 50%;
  bottom: -3px;
  box-shadow: 0 0 0 1px ${({$white}) => ($white ? '#0006' : '#ffffff59')};
  height: 15px;
  position: absolute;
  right: -3px;
  width: 15px;
`;

export const Facts = styled.div`
  align-items: center;
  background: ${chess.raised};
  border: 1px solid ${chess.edge};
  border-radius: 999px;
  color: ${chess.mint};
  display: flex;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.3;
  min-width: 0;
  padding: 6px 12px;
  white-space: nowrap;

  span + span::before {
    color: ${chess.quiet};
    content: '·';
    margin: 0 7px;
  }

  span:first-child {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  @container chess-content (max-width: 520px) {
    span + span {
      display: none;
    }
  }
`;

export const IconButton = styled.button`
  ${ghostButton};
  flex: 0 0 auto;
  min-height: 40px;
  padding: 0;
  width: 40px;

  &[aria-pressed='true'] {
    background: #1e4f52;
    border-color: ${chess.mint};
    color: ${chess.mintLight};
  }
`;

export const MatchGrid = styled.div`
  align-items: start;
  display: grid;
  gap: 20px;
  grid-template-columns: minmax(0, 1fr) minmax(300px, 360px);
  justify-content: center;

  @container chess-content (max-width: ${STACKED}) {
    gap: 14px;
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Material = styled.span`
  color: ${chess.mist};
`;

export const MoveButton = styled.button`
  background: transparent;
  border: 0;
  border-radius: 6px;
  color: ${chess.text};
  cursor: pointer;
  font: inherit;
  font-weight: 600;
  min-height: 30px;
  padding: 4px 8px;
  text-align: left;

  &:hover:not(:disabled) {
    background: ${chess.mintSoft};
  }

  &:disabled {
    cursor: default;
  }

  &[data-current='true'] {
    background: ${chess.ivory};
    color: ${chess.ink};
  }

  &:focus-visible {
    outline: 2px solid ${chess.gold};
    outline-offset: -2px;
  }
`;

export const MoveList = styled.div`
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  height: clamp(150px, 100dvh - 590px, 380px);
  overflow-y: auto;
  padding: 6px 8px;
  scrollbar-color: ${chess.edgeBright} transparent;
  scrollbar-width: thin;

  > div {
    align-items: center;
    border-radius: 8px;
    display: grid;
    gap: 4px;
    grid-template-columns: 2.6em minmax(0, 1fr) minmax(0, 1fr);
    padding: 1px 4px;
  }

  > div:nth-child(even) {
    background: #ffffff08;
  }

  > div > span {
    color: ${chess.quiet};
    font-size: 13px;
    text-align: right;
  }

  > p {
    color: ${chess.quiet};
    font-size: 13px;
    line-height: 1.6;
    margin: 0;
    padding: 12px 8px;
  }

  &:focus-visible {
    outline: 2px solid ${chess.gold};
    outline-offset: -2px;
  }

  @container chess-content (max-width: ${STACKED}) {
    height: 136px;
  }
`;

export const MoveNav = styled.div`
  border-top: 1px solid ${chess.edge};
  display: grid;
  gap: 6px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  padding: 10px;

  button {
    ${ghostButton};
    min-height: 40px;
    padding: 0;
  }
`;

export const Moves = styled.section`
  ${boardPanel};
  min-width: 0;
  overflow: hidden;
`;

export const MovesHeader = styled.header`
  align-items: center;
  border-bottom: 1px solid ${chess.edge};
  display: flex;
  gap: 10px;
  min-height: 46px;
  padding: 8px 12px 8px 14px;

  h2 {
    ${caption};
    color: ${chess.mist};
    margin: 0 auto 0 0;
  }

  span {
    color: ${chess.quiet};
    font-size: 12px;
    white-space: nowrap;
  }
`;

export const NavTools = styled.div`
  align-items: center;
  display: flex;
  flex: 0 0 auto;
  gap: 8px;
`;

// Trouble is reported over the page, never by pushing the board
export const Notice = styled.div`
  animation: ${rise} 180ms ease-out;
  background: #3a1c19;
  border: 1px solid #b0584b;
  border-radius: 12px;
  box-shadow: 0 12px 32px #000a;
  color: #ffd2ca;
  font-size: 14px;
  line-height: 1.5;
  max-width: 460px;
  padding: 12px 16px;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Notices = styled.div`
  align-items: center;
  bottom: 24px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  left: 50%;
  max-width: calc(100vw - 32px);
  pointer-events: none;
  position: fixed;
  translate: -50% 0;
  width: max-content;
  z-index: 60;

  > * {
    pointer-events: auto;
  }

  @media (max-width: ${breakpoints.mobile}) {
    bottom: 84px;
  }
`;

export const Player = styled.div`
  align-items: center;
  container-type: inline-size;
  display: flex;
  gap: 10px;
  min-height: 58px;
  padding: 8px 2px;
`;

export const PlayerName = styled.div`
  align-items: baseline;
  display: flex;
  font-size: 15px;
  gap: 6px;
  line-height: 1.3;
  min-width: 0;

  strong {
    font-weight: ${fonts.weight.semiBold};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  span {
    color: ${chess.quiet};
    flex: 0 0 auto;
    font-size: 12px;
  }
`;

export const PlayerRating = styled.small`
  color: ${chess.mist};
  flex-shrink: 0;
  font-size: 13px;
  font-variant-numeric: tabular-nums;

  @container (max-width: 360px) {
    b {
      display: none;
    }
  }
`;

export const PlayerText = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
`;

export const RatingChange = styled.b<{$delta: number}>`
  color: ${({$delta}) => {
    if ($delta < 0) return chess.rose;
    return $delta > 0 ? chess.mint : chess.quiet;
  }};
`;

export const RatingLink = styled(ULink)`
  ${focusRing};
  align-items: center;
  background: ${chess.sunken};
  border: 1px solid ${chess.edge};
  border-radius: 12px;
  color: ${chess.mint};
  display: flex;
  flex-wrap: wrap;
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  gap: 6px;
  justify-content: space-between;
  padding: 10px 14px;

  strong {
    color: ${chess.ivory};
    display: block;
    font-size: 22px;
    font-variant-numeric: tabular-nums;
  }

  b {
    font-size: 15px;
  }

  &:hover {
    border-color: ${chess.mint};
    color: ${chess.mintLight};
    text-decoration: none;
  }
`;

// The winner's king, or both kings for a draw
export const ResultArt = styled.div<{$draw: boolean}>`
  align-items: center;
  background: radial-gradient(circle at 50% 32%, #2f746d, #0c2a2f 72%);
  border: 1px solid ${chess.edgeBright};
  border-radius: 50%;
  box-shadow: 0 0 0 5px #8ee4d114;
  display: flex;
  height: 92px;
  justify-content: center;
  margin: 2px auto;
  width: 92px;

  svg {
    flex: 0 0 auto;
    height: ${({$draw}) => ($draw ? '50px' : '66px')};
    margin: ${({$draw}) => ($draw ? '0 -7px' : '0')};
    width: ${({$draw}) => ($draw ? '50px' : '66px')};
  }
`;

export const ResultWrap = styled.div`
  animation: ${rise} 260ms ease-out;

  ${GameResult.Panel} {
    background:
      radial-gradient(ellipse at 90% 0, #f2cc7926, transparent 55%), linear-gradient(160deg, #123238, ${chess.sunken});
    border-color: ${chess.edgeBright};
    border-radius: 18px;
    box-shadow: none;
    color: ${chess.text};
    margin: 0;
    padding: 20px;
  }

  ${GameResult.Header} {
    gap: 12px;
    margin-bottom: 16px;
    min-height: 0;
  }

  ${GameResult.Artwork} {
    flex-basis: 96px;
    margin: 0;
    width: 96px;
  }

  ${GameResult.Eyebrow} {
    margin-bottom: 10px;
  }

  ${GameResult.Title} {
    font-family: ${serif};
    font-size: clamp(26px, 9cqw, 34px);
    font-weight: normal;
    letter-spacing: -0.01em;
  }

  ${GameResult.Description} {
    margin-top: 6px;
  }

  ${GameResult.Content} {
    gap: 14px;
    padding-top: 16px;
  }

  ${GameResult.Description},
  ${GameResult.Note},
  ${GameResult.Eyebrow} span {
    color: ${chess.mist};
  }

  ${GameResult.Actions} > a,
  ${GameResult.Actions} > button {
    flex: 1 1 auto;
    min-height: 46px;
    padding: 10px 16px;
  }

  ${GameResult.Actions} > a:not(:first-child) {
    color: ${chess.mint};
  }

  ${GameResult.Actions} > button:focus-visible,
  ${GameResult.Actions} > a:focus-visible {
    outline-color: ${chess.gold};
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// The way back from an earlier move to the game as it stands
export const Review = styled.button`
  ${focusRing};
  align-items: center;
  background: transparent;
  border: 1px solid ${chess.gold};
  border-radius: 999px;
  color: ${chess.gold};
  cursor: pointer;
  display: inline-flex;
  flex: 0 0 auto;
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  gap: 5px;
  min-height: 30px;
  padding: 3px 10px;
  white-space: nowrap;

  &:hover {
    background: #f4cc7a1f;
  }
`;

// The moment a game is decided is announced across the board itself
export const Ribbon = styled.div`
  animation: ${ribbon} 3.2s ease-out both;
  background: linear-gradient(90deg, transparent, ${chess.night}f5 14%, ${chess.night}f5 86%, transparent);
  color: ${chess.ivory};
  left: 0;
  padding: 3.2cqw 0;
  pointer-events: none;
  position: absolute;
  right: 0;
  text-align: center;
  top: 50%;
  transform: translateY(-50%);
  z-index: 8;

  strong {
    display: block;
    font-family: ${serif};
    font-size: clamp(26px, 8cqw, 52px);
    font-weight: normal;
    letter-spacing: 0.01em;
    line-height: 1.1;
  }

  span {
    ${caption};
    color: ${chess.gold};
    display: block;
    margin-top: 0.8cqw;
  }

  @media (prefers-reduced-motion: reduce) {
    animation-name: none;
    display: none;
  }
`;

export const SideDot = styled.span<{$white: boolean}>`
  background: ${({$white}) => ($white ? chess.ivory : chess.night)};
  border-radius: 50%;
  box-shadow: 0 0 0 1px ${({$white}) => ($white ? '#0006' : '#ffffff73')};
  flex: 0 0 12px;
  height: 12px;
  width: 12px;
`;

export const Sidebar = styled.aside`
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
`;

export const Skeleton = styled.div`
  ${placeholder};
  aspect-ratio: 1;
  border-radius: 6px;
`;

export const SoundControls = styled.div`
  > button {
    ${ghostButton};
    font-size: 0;
    gap: 0;
    min-height: 40px;
    padding: 0;
    width: 40px;
  }

  > button[aria-pressed='true'] {
    background: #1e4f52;
    border-color: ${chess.mint};
    color: ${chess.mintLight};
  }

  > button:hover {
    filter: none;
  }
`;

export const Stat = styled.div`
  align-items: center;
  border-top: 1px solid ${chess.edge};
  display: flex;
  font-size: 14px;
  gap: 12px;
  justify-content: space-between;
  line-height: 1.5;
  padding: 10px 0;

  span {
    color: ${chess.mist};
  }

  strong {
    font-variant-numeric: tabular-nums;
  }
`;

// One slot for whose turn it is, a challenge that waits for an answer, or the result
export const StatusCard = styled.section`
  ${boardPanel};
  min-width: 0;
  padding: 16px 18px;
`;

// The board and both players, never taller than the window allows
export const Table = styled.div`
  container: chess-table / inline-size;
  margin: 0 auto;
  max-width: clamp(300px, 100dvh - 232px, 720px);
  min-width: 0;
  width: 100%;
`;

export const Thinking = styled.span`
  display: inline-flex;
  gap: 3px;
  margin-left: 4px;

  i {
    animation: ${blink} 1.2s ease-in-out infinite;
    background: currentColor;
    border-radius: 50%;
    height: 4px;
    width: 4px;
  }

  i:nth-child(2) {
    animation-delay: 150ms;
  }

  i:nth-child(3) {
    animation-delay: 300ms;
  }

  @media (prefers-reduced-motion: reduce) {
    i {
      animation: none;
    }
  }
`;

export const Turn = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  font-size: 16px;
  gap: 8px 10px;
  line-height: 1.3;
  min-height: 24px;

  strong {
    font-weight: ${fonts.weight.semiBold};
  }
`;

export const TurnHint = styled.p`
  align-items: center;
  color: ${chess.mist};
  display: flex;
  font-size: 13px;
  line-height: 1.5;
  margin: 6px 0 0;
  min-height: 20px;
`;

export const Watching = styled.div`
  ${boardPanel};
  align-items: center;
  border-radius: 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px 16px;
  justify-content: space-between;
  margin-bottom: 14px;
  padding: 10px 14px;

  p {
    color: ${chess.mist};
    font-size: 14px;
    line-height: 1.5;
    margin: 0;
  }
`;
