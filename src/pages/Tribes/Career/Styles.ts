import {Link} from 'react-router-dom';
import styled, {css} from 'styled-components';

import {breakpoints} from 'styles';

import {fonts, palette, shadows} from '../theme';

export * from '../DiscoveryStyles';

// Green stands for the best figure and the top place. Gold is kept for warnings.
const LEAD = {ink: '#2a6248', line: palette.mint, wash: '#e8f2e6'};

// The round emblem of a level: the number on forest green inside a pale ring
export const Emblem = styled.span<{$dark?: boolean; $size: number}>`
  align-items: center;
  background: radial-gradient(circle at 32% 24%, #2f7d63, ${palette.forest} 62%, ${palette.pine});
  border: ${({$size}) => Math.max(2, Math.round($size / 22))}px solid
    ${({$dark}) => ($dark ? 'rgba(167, 214, 180, 0.85)' : palette.mint)};
  border-radius: 50%;
  box-shadow:
    inset 0 0 0 ${({$size}) => Math.max(1, Math.round($size / 30))}px rgba(255, 255, 255, 0.16),
    0 3px 10px -4px rgba(13, 31, 26, 0.55);
  color: ${palette.white};
  display: inline-flex;
  flex-direction: column;
  flex-shrink: 0;
  font-family: ${fonts.display};
  font-feature-settings: 'tnum';
  font-size: ${({$size}) => Math.round($size * 0.44)}px;
  font-weight: 600;
  height: ${({$size}) => $size}px;
  justify-content: center;
  letter-spacing: -0.02em;
  line-height: 1;
  width: ${({$size}) => $size}px;

  small {
    color: ${palette.mint};
    font-family: ${fonts.ui};
    font-size: ${({$size}) => Math.max(8, Math.round($size * 0.14))}px;
    font-weight: 750;
    letter-spacing: 0.12em;
    margin-bottom: ${({$size}) => Math.round($size * 0.04)}px;
    text-transform: uppercase;
  }
`;

// A player's level beside their name in a list
export const Chip = styled.span`
  align-items: center;
  background: ${LEAD.wash};
  border: 1px solid ${LEAD.line};
  border-radius: 999px;
  color: ${LEAD.ink};
  display: inline-flex;
  flex-shrink: 0;
  font-feature-settings: 'tnum';
  font-size: 10.5px;
  font-weight: 750;
  letter-spacing: 0.02em;
  line-height: 1;
  padding: 3px 7px;
  white-space: nowrap;
`;

// Level, title and the bar to the next level
export const Level = styled.div<{$dark?: boolean}>`
  align-items: center;
  display: grid;
  gap: 18px;
  grid-template-columns: auto minmax(0, 1fr);

  @media (max-width: ${breakpoints.mini}) {
    gap: 14px;
  }
`;

export const LevelBody = styled.div<{$dark?: boolean}>`
  min-width: 0;

  h2,
  h3 {
    color: ${({$dark}) => ($dark ? palette.white : palette.text)};
    font-family: ${fonts.display};
    font-size: clamp(22px, 2.6vw, 28px);
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.15;
    margin: 0;
  }
`;

export const LevelLine = styled.div<{$dark?: boolean}>`
  align-items: baseline;
  color: ${({$dark}) => ($dark ? '#a9bfb1' : palette.muted)};
  display: flex;
  flex-wrap: wrap;
  font-feature-settings: 'tnum';
  font-size: 12.5px;
  gap: 2px 12px;
  justify-content: space-between;
  line-height: 1.5;

  strong {
    color: ${({$dark}) => ($dark ? palette.white : palette.text)};
    font-weight: 700;
  }
`;

export const LevelNote = styled.p<{$dark?: boolean}>`
  color: ${({$dark}) => ($dark ? '#a9bfb1' : palette.faint)};
  font-size: 12.5px;
  line-height: 1.5;
  margin: 6px 0 0;
`;

// The top of a career page: who it is, then their level
export const Summit = styled.div`
  align-items: center;
  display: grid;
  gap: 24px 32px;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);

  @media (max-width: 900px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Player = styled.div`
  align-items: center;
  display: flex;
  gap: 14px;
  margin-bottom: 18px;
  min-width: 0;

  > div {
    min-width: 0;
  }

  strong {
    color: ${palette.white};
    display: block;
    font-size: 17px;
    letter-spacing: -0.01em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    color: #a9bfb1;
    display: block;
    font-size: 12.5px;
    line-height: 1.5;
  }
`;

// A row of the figures a career leads with: tournaments, wins, awards
export const Headline = styled.dl<{$dark?: boolean}>`
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
  margin: 0;

  > div {
    background: ${({$dark}) => ($dark ? 'rgba(255, 255, 255, 0.07)' : '#faf7ee')};
    border: 1px solid ${({$dark}) => ($dark ? 'rgba(255, 255, 255, 0.1)' : palette.line)};
    border-radius: 14px;
    min-width: 0;
    padding: 12px 14px;
  }

  dt {
    color: ${({$dark}) => ($dark ? '#a9bfb1' : palette.muted)};
    font-size: 11.5px;
    font-weight: 650;
    letter-spacing: 0.02em;
    order: 2;
  }

  dd {
    color: ${({$dark}) => ($dark ? palette.white : palette.text)};
    font-feature-settings: 'tnum';
    font-size: 22px;
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.2;
    margin: 0;
  }

  > div {
    display: flex;
    flex-direction: column;
  }
`;

// One lifetime figure: its picture, what it counts and the number
export const Figure = styled.div`
  align-items: center;
  background: #faf7ee;
  border: 1px solid ${palette.line};
  border-radius: 14px;
  display: flex;
  gap: 12px;
  min-width: 0;
  padding: 12px 14px;

  > div {
    min-width: 0;
  }

  span {
    color: ${palette.muted};
    display: block;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.35;
  }

  strong {
    display: block;
    font-feature-settings: 'tnum';
    font-size: 20px;
    letter-spacing: -0.02em;
    line-height: 1.25;
  }
`;

// What XP was earned for: a name on the left, the XP on the right
export const Lines = styled.dl<{$dark?: boolean}>`
  display: grid;
  gap: 0;
  margin: 0;

  > div {
    align-items: baseline;
    border-bottom: 1px solid ${({$dark}) => ($dark ? 'rgba(255, 255, 255, 0.09)' : palette.lineSoft)};
    display: flex;
    gap: 12px;
    justify-content: space-between;
    padding: 8px 0;
  }

  > div:last-child {
    border-bottom: 0;
  }

  dt {
    color: ${({$dark}) => ($dark ? '#c4d6c9' : palette.muted)};
    font-size: 13px;
    line-height: 1.4;
  }

  dd {
    color: ${({$dark}) => ($dark ? palette.white : palette.text)};
    font-feature-settings: 'tnum';
    font-size: 13px;
    font-weight: 700;
    margin: 0;
    white-space: nowrap;
  }
`;

export const LinesTotal = styled.div<{$dark?: boolean}>`
  dt,
  dd {
    color: ${({$dark}) => ($dark ? palette.white : palette.text)} !important;
    font-size: 14px !important;
    font-weight: 750 !important;
  }
`;

// One finished tournament of a career
export const Entry = styled.article`
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 16px;
  display: grid;
  gap: 14px 22px;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
  padding: 16px 18px;

  @media (max-width: 860px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const EntryHead = styled.div`
  align-items: center;
  display: flex;
  gap: 12px;
  min-width: 0;

  > div {
    min-width: 0;
  }

  h3 {
    font-size: 15.5px;
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.3;
    margin: 0;
  }

  p {
    color: ${palette.muted};
    font-size: 12.5px;
    line-height: 1.5;
    margin: 1px 0 0;
  }
`;

export const EntryLink = styled(Link)`
  border-radius: 4px;
  color: inherit;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const EntryFacts = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
`;

// A plain fact about a tournament. The first place is green with a trophy, never gold.
export const Fact = styled.span<{$lead?: boolean}>`
  align-items: center;
  background: ${({$lead}) => ($lead ? LEAD.wash : '#f5f1e6')};
  border: 1px solid ${({$lead}) => ($lead ? LEAD.line : palette.line)};
  border-radius: 999px;
  color: ${({$lead}) => ($lead ? LEAD.ink : palette.muted)};
  display: inline-flex;
  font-size: 12px;
  font-weight: 650;
  gap: 5px;
  line-height: 1;
  padding: 6px 10px;
  white-space: nowrap;
`;

export const EntryFigures = styled.p`
  color: ${palette.faint};
  font-feature-settings: 'tnum';
  font-size: 12.5px;
  line-height: 1.6;
  margin: 12px 0 0;
`;

export const EntryXp = styled.div`
  background: #faf7ee;
  border: 1px solid ${palette.lineSoft};
  border-radius: 12px;
  padding: 6px 14px;
`;

// The step a tournament moved a career: level before, an arrow, level after
export const Step = styled.div<{$dark?: boolean}>`
  align-items: center;
  color: ${({$dark}) => ($dark ? '#a9bfb1' : palette.faint)};
  display: flex;
  gap: 12px;

  > svg {
    flex-shrink: 0;
  }
`;

export const Gain = styled.div<{$dark?: boolean}>`
  align-items: baseline;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;

  strong {
    color: ${({$dark}) => ($dark ? palette.white : palette.text)};
    font-family: ${fonts.display};
    font-feature-settings: 'tnum';
    font-size: clamp(34px, 5vw, 46px);
    font-weight: 600;
    letter-spacing: -0.03em;
    line-height: 1;
  }

  span {
    color: ${({$dark}) => ($dark ? '#a9bfb1' : palette.muted)};
    font-size: 13.5px;
  }
`;

export const Rose = styled.p`
  align-items: center;
  background: rgba(167, 214, 180, 0.14);
  border: 1px solid rgba(167, 214, 180, 0.4);
  border-radius: 999px;
  color: ${palette.mint};
  display: inline-flex;
  font-size: 13px;
  font-weight: 650;
  gap: 7px;
  margin: 0;
  padding: 6px 12px;
`;

export const Result = styled.div`
  display: grid;
  gap: 22px 36px;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);

  @media (max-width: 900px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const ResultSide = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
`;

// The strip under the lobby's hero: the reader's level on the left, where to go on the right
export const Bar = styled.section`
  align-items: center;
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 18px;
  box-shadow: ${shadows.card};
  display: grid;
  gap: 16px 28px;
  grid-template-columns: minmax(0, 1.2fr) auto auto;
  padding: 18px 22px;

  @media (max-width: 1000px) {
    grid-template-columns: minmax(0, 1fr);
  }

  @media (max-width: ${breakpoints.mini}) {
    border-radius: 16px;
    padding: 16px;
  }
`;

export const BarFigures = styled.dl`
  display: flex;
  gap: 22px;
  margin: 0;

  > div {
    display: flex;
    flex-direction: column;
  }

  dt {
    color: ${palette.muted};
    font-size: 11.5px;
    font-weight: 650;
    order: 2;
  }

  dd {
    font-feature-settings: 'tnum';
    font-size: 20px;
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.2;
    margin: 0;
  }
`;

// The bar keeps its height while the career loads, so the tournaments below never jump
export const BarPlaceholder = styled.div`
  background: #f5f1e6;
  border-radius: 12px;
  height: 64px;
`;

export const SectionHead = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 10px 16px;
  justify-content: space-between;
  margin-bottom: 12px;

  h2 {
    margin: 0;
  }

  p {
    margin: 2px 0 0;
  }
`;

// The leaderboard's table. The reader's own row is sand with a dark pill, the first place green with a trophy.
export const Board = styled.table`
  border-collapse: collapse;
  font-size: 13.5px;
  text-align: left;
  width: 100%;

  th {
    color: ${palette.faint};
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.04em;
    padding: 10px 6px;
    text-align: right;
    text-transform: uppercase;
    white-space: nowrap;
  }

  th:first-child {
    background: ${palette.white};
    left: 0;
    position: sticky;
    text-align: left;
    z-index: 1;
  }

  td {
    border-top: 1px solid ${palette.lineSoft};
    font-feature-settings: 'tnum';
    padding: 10px 6px;
    text-align: right;
    vertical-align: middle;
    white-space: nowrap;
  }

  th:first-child,
  td:first-child {
    padding-left: 12px;
  }

  th:last-child,
  td:last-child {
    padding-right: 14px;
  }

  td:first-child {
    text-align: left;
  }
`;

export const BoardRow = styled.tr<{$own?: boolean}>`
  background: ${({$own}) => ($own ? palette.sand : palette.white)};

  /* The player stays in view while the figures scroll sideways on a narrow screen */
  td:first-child {
    background: inherit;
    left: 0;
    position: sticky;
    z-index: 1;
  }

  ${({$own}) =>
    $own &&
    css`
      td:first-child {
        box-shadow: inset 3px 0 0 ${palette.forest};
      }
    `}
`;

export const BoardScroll = styled.div`
  margin: 0 -8px;
  overflow-x: auto;
  transition: opacity 0.15s ease;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// Shown between the list and the reader's own row when they stand below it
export const BoardGap = styled.tr`
  td {
    color: ${palette.faint};
    font-size: 12px;
    padding: 6px 12px;
    text-align: left !important;
  }
`;

export const SortButton = styled.button<{$active?: boolean}>`
  align-items: center;
  background: none;
  border: 0;
  border-radius: 6px;
  color: ${({$active}) => ($active ? palette.text : palette.faint)};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-weight: ${({$active}) => ($active ? 800 : 700)};
  gap: 3px;
  letter-spacing: inherit;
  margin: -4px -6px;
  padding: 4px 6px;
  text-transform: inherit;

  &:hover {
    color: ${palette.text};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const Sorted = styled.td<{$active?: boolean}>`
  color: ${({$active}) => ($active ? palette.text : palette.muted)};
  font-weight: ${({$active}) => ($active ? 750 : 500)};
`;

export const Rank = styled.span<{$lead?: boolean}>`
  align-items: center;
  background: ${({$lead}) => ($lead ? LEAD.wash : '#f1ecdf')};
  border: 1px solid ${({$lead}) => ($lead ? LEAD.line : 'transparent')};
  border-radius: 999px;
  color: ${({$lead}) => ($lead ? LEAD.ink : palette.muted)};
  display: inline-flex;
  font-size: 12px;
  font-weight: 750;
  gap: 4px;
  height: 26px;
  justify-content: center;
  /* Wide enough for the trophy beside the number, so every row's picture lines up */
  min-width: 46px;
  padding: 0 8px;
`;

export const Who = styled.div`
  align-items: center;
  display: flex;
  gap: 10px;
  min-width: 0;

  > div {
    min-width: 0;
  }

  a,
  > div > span {
    color: inherit;
    display: block;
    font-weight: 700;
    max-width: 220px;
    overflow: hidden;
    text-decoration: none;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  a:hover {
    text-decoration: underline;
  }

  a:focus-visible {
    border-radius: 4px;
    box-shadow: ${shadows.focus};
    outline: none;
  }

  small {
    align-items: center;
    color: ${palette.faint};
    display: flex;
    font-size: 11.5px;
    gap: 6px;
    line-height: 1.4;
    white-space: nowrap;
  }

  @media (max-width: ${breakpoints.mini}) {
    gap: 8px;

    a,
    > div > span {
      max-width: 118px;
    }
  }
`;

export const You = styled.b`
  background: ${palette.forest};
  border-radius: 999px;
  color: ${palette.white};
  flex-shrink: 0;
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.06em;
  line-height: 1;
  padding: 3px 6px;
  text-transform: uppercase;
`;

export const Toolbar = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  justify-content: space-between;
  margin-bottom: 8px;

  > div:first-child {
    min-width: min(100%, 280px);
  }
`;

// The short ranking on the lobby: one line a player
export const Top = styled.ol`
  display: grid;
  gap: 0;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    align-items: center;
    border-top: 1px solid ${palette.lineSoft};
    display: grid;
    gap: 12px;
    grid-template-columns: auto minmax(0, 1fr) auto;
    padding: 9px 8px;
  }

  li:first-child {
    border-top: 0;
  }
`;

export const TopRow = styled.li<{$own?: boolean}>`
  background: ${({$own}) => ($own ? palette.sand : 'transparent')};
  border-radius: ${({$own}) => ($own ? '10px' : 0)};
`;

export const TopXp = styled.strong`
  font-feature-settings: 'tnum';
  font-size: 13.5px;
  white-space: nowrap;
`;

// The ladder of titles: the ones held are solid, the next is outlined, the rest are faint
export const Ladder = styled.ol`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fill, minmax(min(190px, 100%), 1fr));
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const Rung = styled.li<{$state: 'ahead' | 'held' | 'now'}>`
  align-items: center;
  background: ${({$state}) => ($state === 'now' ? LEAD.wash : '#faf7ee')};
  border: 1px solid ${({$state}) => ($state === 'now' ? LEAD.line : palette.line)};
  border-radius: 12px;
  display: flex;
  gap: 10px;
  opacity: ${({$state}) => ($state === 'ahead' ? 0.62 : 1)};
  padding: 9px 12px;

  > div {
    min-width: 0;
  }

  strong {
    display: block;
    font-size: 13.5px;
    line-height: 1.3;
  }

  small {
    color: ${palette.muted};
    display: block;
    font-feature-settings: 'tnum';
    font-size: 11.5px;
    line-height: 1.4;
  }
`;

export const Rules = styled.div`
  display: grid;
  gap: 18px 32px;
  grid-template-columns: repeat(2, minmax(0, 1fr));

  h3 {
    margin: 0 0 4px;
  }

  @media (max-width: 760px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Countries = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    align-items: center;
    background: #faf7ee;
    border: 1px solid ${palette.line};
    border-radius: 999px;
    display: inline-flex;
    font-size: 12.5px;
    font-weight: 650;
    gap: 7px;
    padding: 5px 11px 5px 6px;
  }

  small {
    color: ${palette.faint};
    font-feature-settings: 'tnum';
    font-weight: 600;
  }
`;

export const Playing = styled.ul`
  display: grid;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    align-items: center;
    background: #faf7ee;
    border: 1px solid ${palette.line};
    border-radius: 12px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px 14px;
    justify-content: space-between;
    padding: 10px 14px;
  }

  strong {
    display: block;
    font-size: 14px;
  }

  small {
    color: ${palette.muted};
    display: block;
    font-size: 12px;
  }
`;

// The small card on a tournament's overview: the reader's level and what this tournament is worth so far
export const Now = styled.div`
  align-items: center;
  display: grid;
  gap: 14px 28px;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) auto;

  @media (max-width: 1000px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const NowEarned = styled.div`
  min-width: 0;

  span {
    color: ${palette.muted};
    display: block;
    font-size: 12px;
    font-weight: 650;
  }

  strong {
    display: block;
    font-feature-settings: 'tnum';
    font-size: 22px;
    letter-spacing: -0.02em;
    line-height: 1.25;
  }

  small {
    color: ${palette.faint};
    display: block;
    font-size: 12px;
    line-height: 1.45;
  }
`;
