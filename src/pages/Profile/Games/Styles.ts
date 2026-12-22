import {Link as ULink} from 'react-router-dom';
import styled, {css} from 'styled-components';

import {breakpoints, cardStyle, colors, eyebrowStyle, fonts, radii} from 'styles';

type MatchResult = 'drawn' | 'lost' | 'won';
type TournamentStatus = 'active' | 'finished' | 'upcoming';

// Use the same fills in the bar and its key. A stripe distinguishes draws even in grayscale.
const RECORD_FILLS: Record<MatchResult, string> = {
  drawn: `repeating-linear-gradient(120deg, ${colors.palette.blue[500]} 0 2px, ${colors.palette.blue[200]} 2px 4px)`,
  lost: colors.borderSubtle,
  won: colors.palette.green[700],
};

const RESULT_COLORS: Record<MatchResult, {background: string; text: string}> = {
  drawn: {background: colors.palette.gray[100], text: colors.secondary},
  lost: {background: '#fdecec', text: colors.palette.red[600]},
  won: {background: colors.palette.green[50], text: colors.palette.green[800]},
};

const STATUS_COLORS: Record<TournamentStatus, {background: string; text: string}> = {
  active: {background: colors.palette.green[50], text: colors.palette.green[800]},
  finished: {background: colors.palette.gray[100], text: colors.secondary},
  upcoming: {background: colors.palette.blue[50], text: colors.palette.blue[600]},
};

const focusRing = css`
  &:focus-visible {
    box-shadow:
      0 0 0 2px ${colors.white},
      0 0 0 4px ${colors.palette.blue[500]};
    outline: 2px solid transparent;
    outline-offset: 2px;
  }
`;

const pill = css`
  align-items: center;
  border-radius: ${radii.pill};
  display: inline-flex;
  flex-shrink: 0;
  font-size: 12px;
  font-weight: ${fonts.weight.semiBold};
  gap: 4px;
  line-height: 1;
  padding: 5px 9px;
  white-space: nowrap;
`;

export const Award = styled.li`
  ${pill};
  background: ${colors.palette.gray[100]};
  color: ${colors.primary};
`;

export const Awards = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  list-style: none;
  margin: 8px 0 0;
  padding: 0;
`;

export const Card = styled.div`
  ${cardStyle};
  overflow: hidden;
`;

// The member's Tribes career in one line, above their record. It opens the career page.
export const Career = styled(ULink)`
  align-items: center;
  border-bottom: 1px solid ${colors.borderSubtle};
  color: inherit;
  display: grid;
  gap: 14px;
  grid-template-columns: auto minmax(0, 1fr) auto;
  padding: 14px 20px;
  transition: background 0.15s ease;

  &:focus-visible {
    box-shadow: inset 0 0 0 2px ${colors.palette.blue[500]};
    outline: none;
  }

  &:hover {
    background: ${colors.palette.gray[50]};
    text-decoration: none;
  }

  @media (max-width: ${breakpoints.mini}) {
    padding: 14px;
  }
`;

export const CareerBody = styled.span`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;

  strong {
    color: ${colors.primary};
    font-size: 15px;
    font-weight: ${fonts.weight.bold};
    line-height: 1.3;
  }

  span {
    color: ${colors.secondary};
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    line-height: 1.4;
  }
`;

export const CareerGo = styled.span`
  align-items: center;
  color: ${colors.palette.blue[600]};
  display: inline-flex;
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  gap: 2px;
  white-space: nowrap;
`;

export const CareerLevel = styled.span`
  align-items: center;
  background: ${colors.palette.green[50]};
  border: 2px solid ${colors.palette.green[600]};
  border-radius: 50%;
  color: ${colors.palette.green[800]};
  display: inline-flex;
  font-size: 17px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.bold};
  height: 44px;
  justify-content: center;
  width: 44px;
`;

export const CasinoGame = styled.li`
  ${cardStyle};
  align-items: center;
  display: flex;
  gap: 12px;
  min-width: 0;
  padding: 12px 14px;
`;

export const CasinoList = styled.ul`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr));
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const Challenge = styled(ULink)`
  ${focusRing};
  align-items: center;
  background: ${colors.palette.blue[50]};
  border-radius: ${radii.medium};
  color: ${colors.palette.blue[600]};
  display: flex;
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  gap: 8px;
  justify-content: center;
  margin-top: auto;
  min-height: 44px;
  padding: 10px 14px;

  &:hover {
    background: ${colors.palette.blue[100]};
    color: ${colors.palette.blue[800]};
    text-decoration: none;
  }
`;

// On a phone the page has no padding of its own, the gutters line the tab up with the top of the profile
export const Container = styled.div`
  margin: 0 auto;
  max-width: 720px;
  width: 100%;

  @media (max-width: ${breakpoints.mini}) {
    width: calc(100% - 32px);
  }
`;

// The record in three numbers, over the list of tournaments
export const Figures = styled.dl`
  border-bottom: 1px solid ${colors.borderSubtle};
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: 0;

  > div {
    min-width: 0;
    padding: 16px 20px;
  }

  > div + div {
    border-left: 1px solid ${colors.borderSubtle};
  }

  dd {
    color: ${colors.primary};
    font-size: 22px;
    font-variant-numeric: tabular-nums;
    font-weight: ${fonts.weight.bold};
    letter-spacing: -0.02em;
    line-height: 1.2;
    margin: 4px 0 0;
  }

  dt {
    ${eyebrowStyle};
  }

  @media (max-width: ${breakpoints.mini}) {
    > div {
      padding: 14px;
    }

    dd {
      font-size: 19px;
    }
  }
`;

export const Game = styled.li`
  ${cardStyle};
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  padding: 16px;
`;

export const GameArt = styled.img`
  border-radius: ${radii.medium};
  flex-shrink: 0;
  height: 48px;
  object-fit: cover;
  width: 48px;
`;

export const GameCount = styled.span`
  color: ${colors.secondary};
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  line-height: 1.4;
`;

export const GameFacts = styled.p`
  color: ${colors.secondary};
  display: flex;
  flex-direction: column;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  gap: 2px;
  line-height: 1.5;
  margin: 0;

  strong {
    color: ${colors.primary};
    font-weight: ${fonts.weight.semiBold};
  }
`;

export const GameHead = styled.div`
  align-items: center;
  display: flex;
  gap: 12px;
  min-width: 0;
`;

const gameName = css`
  color: ${colors.primary};
  font-size: 15px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.01em;
  line-height: 1.3;
  overflow-wrap: anywhere;
`;

export const GameName = styled(ULink)`
  ${focusRing};
  ${gameName};
  border-radius: 4px;

  &:hover {
    text-decoration: underline;
  }
`;

export const GameNameText = styled.span`
  ${gameName};
`;

export const Games = styled.ul`
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(auto-fill, minmax(min(290px, 100%), 1fr));
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const GameTitle = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
`;

export const Loading = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
`;

export const Match = styled.li<{$canShare: boolean}>`
  align-items: center;
  display: grid;
  gap: 4px 12px;
  grid-template-areas: ${({$canShare}) =>
    $canShare ? "'result game opponent time share'" : "'result game opponent time'"};
  grid-template-columns: 52px minmax(0, 1fr) minmax(0, 1.2fr) 96px ${({$canShare}) => $canShare && '36px'};
  min-height: 52px;
  padding: 10px 20px;

  & + & {
    border-top: 1px solid ${colors.borderSubtle};
  }

  @media (max-width: ${breakpoints.mini}) {
    grid-template-areas: ${({$canShare}) =>
      $canShare
        ? "'result game share' 'result opponent share' 'result time share'"
        : "'result game time' 'result opponent opponent'"};
    grid-template-columns: 52px minmax(0, 1fr) auto;
    padding: 12px 14px;

    time {
      text-align: ${({$canShare}) => ($canShare ? 'left' : 'right')};
    }
  }
`;

export const Matches = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const MatchGame = styled.span`
  color: ${colors.primary};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  grid-area: game;
  min-width: 0;
  overflow-wrap: anywhere;
`;

export const MatchTime = styled.time`
  color: ${colors.secondary};
  font-size: 13px;
  grid-area: time;
  text-align: right;
  white-space: nowrap;
`;

export const Opponent = styled.span`
  align-items: center;
  color: ${colors.secondary};
  display: flex;
  font-size: 14px;
  gap: 6px;
  grid-area: opponent;
  min-width: 0;
`;

export const OpponentLink = styled(ULink)`
  ${focusRing};
  align-items: center;
  border-radius: 4px;
  color: ${colors.primary};
  display: inline-flex;
  font-weight: ${fonts.weight.semiBold};
  gap: 6px;
  min-width: 0;
  overflow-wrap: anywhere;

  &:hover {
    text-decoration: underline;
  }
`;

// Where a country stands. First place is green with a trophy, as the game itself shows its leaders.
export const Place = styled.span<{$isFirst: boolean}>`
  ${pill};
  background: ${({$isFirst}) => ($isFirst ? colors.palette.green[50] : colors.palette.gray[100])};
  color: ${({$isFirst}) => ($isFirst ? colors.palette.green[800] : colors.primary)};
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  padding: 6px 10px;
`;

export const Record = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

// No gaps or minimum widths, so a zero count takes no space.
export const RecordBar = styled.div`
  border-radius: ${radii.pill};
  display: flex;
  height: 8px;
  overflow: hidden;

  @media (forced-colors: active) {
    display: none;
  }
`;

export const RecordCount = styled.span<{$result: MatchResult}>`
  align-items: center;
  color: ${({$result}) => ($result === 'won' ? colors.palette.green[800] : colors.secondary)};
  display: inline-flex;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  font-weight: ${({$result}) => ($result === 'won' ? fonts.weight.bold : fonts.weight.semiBold)};
  gap: 6px;

  &::before {
    background: ${({$result}) => RECORD_FILLS[$result]};
    border-radius: 2px;
    content: '';
    height: 10px;
    width: 10px;

    @media (forced-colors: active) {
      display: none;
    }
  }
`;

export const RecordKey = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
`;

export const RecordPart = styled.span<{$result: MatchResult}>`
  background: ${({$result}) => RECORD_FILLS[$result]};
  flex-basis: 0;
`;

export const Result = styled.span<{$result: MatchResult}>`
  ${pill};
  background: ${({$result}) => RESULT_COLORS[$result].background};
  color: ${({$result}) => RESULT_COLORS[$result].text};
  grid-area: result;
  justify-content: center;
  justify-self: start;
  min-width: 46px;
`;

export const Section = styled.section`
  & + & {
    margin-top: 28px;
  }
`;

export const SectionHead = styled.div`
  align-items: baseline;
  display: flex;
  flex-wrap: wrap;
  gap: 2px 12px;
  margin-bottom: 12px;
`;

export const SectionNote = styled.p`
  color: ${colors.secondary};
  font-size: 13px;
  line-height: 1.4;
`;

export const SectionTitle = styled.h2`
  color: ${colors.primary};
  font-size: 17px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
  line-height: 1.4;
`;

export const Share = styled.div`
  grid-area: share;
`;

export const Standing = styled.span`
  align-items: flex-end;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: 4px;
  text-align: right;

  @media (max-width: ${breakpoints.mini}) {
    align-items: flex-start;
    flex-direction: row;
    flex-wrap: wrap;
    gap: 4px 8px;
    grid-column: 2;
    text-align: left;
  }
`;

export const StandingNote = styled.span`
  color: ${colors.secondary};
  font-size: 12px;
  line-height: 1.4;

  @media (max-width: ${breakpoints.mini}) {
    align-self: center;
  }
`;

export const Status = styled.span<{$status: TournamentStatus}>`
  ${pill};
  background: ${({$status}) => STATUS_COLORS[$status].background};
  color: ${({$status}) => STATUS_COLORS[$status].text};
  font-size: 11px;
  padding: 4px 8px;

  &::before {
    background: currentColor;
    border-radius: 50%;
    content: '';
    display: ${({$status}) => ($status === 'active' ? 'block' : 'none')};
    height: 6px;
    width: 6px;
  }
`;

export const Tournament = styled.li`
  & + & {
    border-top: 1px solid ${colors.borderSubtle};
  }
`;

export const TournamentBody = styled.span`
  display: block;
  min-width: 0;
`;

export const TournamentDates = styled.span`
  white-space: nowrap;

  &::before {
    content: '·';
    margin: 0 6px;
  }
`;

export const TournamentFlag = styled.span`
  align-items: center;
  align-self: start;
  color: ${colors.secondary};
  display: flex;
  height: 24px;
  justify-content: center;
  margin-top: 2px;
  width: 36px;
`;

export const TournamentLine = styled.span`
  color: ${colors.secondary};
  display: block;
  font-size: 13px;
  line-height: 1.5;
  margin-top: 2px;

  strong {
    color: ${colors.primary};
    font-weight: ${fonts.weight.semiBold};
  }
`;

export const TournamentLink = styled(ULink)`
  align-items: center;
  color: inherit;
  display: grid;
  gap: 8px 14px;
  grid-template-columns: 36px minmax(0, 1fr) auto;
  padding: 14px 20px;
  transition: background 0.15s ease;

  &:focus-visible {
    box-shadow: inset 0 0 0 2px ${colors.palette.blue[500]};
    outline: none;
  }

  &:hover {
    background: ${colors.palette.gray[50]};
    text-decoration: none;
  }

  @media (max-width: ${breakpoints.mini}) {
    grid-template-columns: 36px minmax(0, 1fr);
    padding: 14px;
  }
`;

export const Tournaments = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const TournamentTitle = styled.span`
  align-items: center;
  color: ${colors.primary};
  display: flex;
  flex-wrap: wrap;
  font-size: 15px;
  font-weight: ${fonts.weight.bold};
  gap: 4px 8px;
  letter-spacing: -0.01em;
  line-height: 1.3;

  > span:first-child {
    min-width: 0;
    overflow-wrap: anywhere;
  }
`;

export const WinRate = styled.span`
  align-items: flex-end;
  color: ${colors.secondary};
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  font-size: 12px;
  line-height: 1.3;

  strong {
    color: ${colors.primary};
    font-size: 18px;
    font-variant-numeric: tabular-nums;
    font-weight: ${fonts.weight.bold};
    letter-spacing: -0.02em;
  }
`;
