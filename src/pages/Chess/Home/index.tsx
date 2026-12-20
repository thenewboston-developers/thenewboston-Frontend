import {useSelector} from 'react-redux';
import {mdiArrowRight} from '@mdi/js';
import Icon from '@mdi/react';

import {useIsAuthenticated} from 'hooks';
import {getSelf} from 'selectors/state';
import {ChessMatch} from 'types/chess';
import {hasGuestGameSession} from 'utils/guestGames';

import ChessNavigation from '../ChessNavigation';
import Hero from '../Hero';
import Leaderboard from '../Leaderboard';
import Rules from '../Rules';
import {formatMinutes, formatRatingDelta, getPlayerName, POOL_LABELS, RESULT_LABELS, SIDE_LABELS} from '../utils';

import * as S from './Styles';
import useMatchLists from './useMatchLists';

const OUTCOME_LABELS = {draw: 'Draw', lost: 'Lost', won: 'Won'};

const getAction = (match: ChessMatch) => {
  if (match.status === 'finished') return 'View result';
  if (match.status === 'pending') {
    return match.your_side === match.host_side ? 'Awaiting reply' : 'Review challenge';
  }
  if (!match.your_side) return 'Watch live';
  return match.active_side === match.your_side ? 'Your move' : 'Resume';
};

const getOutcome = (match: ChessMatch): keyof typeof OUTCOME_LABELS | null => {
  if (!match.your_side) return null;
  if (!match.winner) return 'draw';
  return match.winner === match.your_side ? 'won' : 'lost';
};

const getStatus = (match: ChessMatch) => {
  if (match.status === 'pending') return 'Challenge';
  if (match.status === 'finished') {
    const result = match.winner ? `${getPlayerName(match, match.winner)} won` : 'Draw';
    const reason = RESULT_LABELS[match.result_reason];
    return reason ? `${result} · ${reason}` : result;
  }
  const turn = match.active_side ? `${SIDE_LABELS[match.active_side]} to move` : 'In play';
  if (!match.last_move) return turn;
  return `${turn} · Last move ${match.last_move.san}`;
};

const getTerms = (match: ChessMatch) => {
  const stake = match.stake_amount ? `${match.stake_amount.toLocaleString()} TNB each` : 'Free play';
  return `${formatMinutes(match.time_limit_seconds)} · ${stake}`;
};

// The player is the one who has to do something next
const isWaitingOnPlayer = (match: ChessMatch) => {
  if (!match.your_side) return false;
  if (match.status === 'pending') return match.your_side !== match.host_side;
  return match.status === 'active' && match.active_side === match.your_side;
};

const Players = ({match}: {match: ChessMatch}) => (
  <S.Players>
    <S.Player>
      <S.SideDot $white />
      {getPlayerName(match, 'white')}
    </S.Player>{' '}
    <span>vs.</span>{' '}
    <S.Player>
      <S.SideDot $white={false} />
      {getPlayerName(match, 'black')}
    </S.Player>
  </S.Players>
);

const GameCard = ({match}: {match: ChessMatch}) => {
  const urgent = isWaitingOnPlayer(match);
  return (
    <S.Card $urgent={urgent} data-waiting={urgent} to={`/chess/matches/${match.id}`}>
      <S.CardBoard board={match.board} lastMove={match.last_move?.move} perspective={match.your_side ?? 'white'} />
      <S.CardBody>
        <Players match={match} />
        <S.Detail>{getStatus(match)}</S.Detail>
        <S.Terms>{getTerms(match)}</S.Terms>
        <S.Action $urgent={urgent}>
          {getAction(match)}
          <Icon aria-hidden path={mdiArrowRight} size="15px" />
        </S.Action>
      </S.CardBody>
    </S.Card>
  );
};

const ResultRow = ({match}: {match: ChessMatch}) => {
  const outcome = getOutcome(match);
  const score = match.your_side && match.ratings?.[match.your_side];
  return (
    <S.ResultRow to={`/chess/matches/${match.id}`}>
      {outcome && <S.Outcome data-outcome={outcome}>{OUTCOME_LABELS[outcome]}</S.Outcome>}
      <S.ResultText>
        <Players match={match} />
        {match.ratings && score && score.delta !== null && (
          <S.Rating $delta={score.delta}>
            {POOL_LABELS[match.ratings.pool]} {score.rating} <span>{formatRatingDelta(score.delta)}</span>
          </S.Rating>
        )}
        <S.Terms>
          {getStatus(match)} · {getTerms(match)}
        </S.Terms>
      </S.ResultText>
      <S.Action>
        {getAction(match)}
        <Icon aria-hidden path={mdiArrowRight} size="15px" />
      </S.Action>
    </S.ResultRow>
  );
};

const CardSection = ({id, matches, title}: {id: string; matches: ChessMatch[]; title: string}) => (
  <S.Section aria-labelledby={id}>
    <S.SectionHeader>
      <h2 id={id}>{title}</h2>
      <span>{matches.length}</span>
    </S.SectionHeader>
    <S.Cards>
      {matches.map((match) => (
        <GameCard key={match.id} match={match} />
      ))}
    </S.Cards>
  </S.Section>
);

interface LobbyProps {
  authenticated: boolean;
  selfId?: number | null;
}

const Lobby = ({authenticated, selfId}: LobbyProps) => {
  const {active, challenges, error, history, live, loading, retry} = useMatchLists(
    authenticated || hasGuestGameSession(),
  );
  const count = active.length + challenges.length;

  return (
    <S.Page>
      <S.Container>
        <ChessNavigation>
          {count > 0 && <S.JumpLink href="#your-games">Your games ({count}) ↓</S.JumpLink>}
        </ChessNavigation>
        <Hero authenticated={authenticated} selfId={selfId} />
        {count > 0 && (
          <div id="your-games" tabIndex={-1}>
            {challenges.length > 0 && <CardSection id="chess-challenges" matches={challenges} title="Challenges" />}
            {active.length > 0 && <CardSection id="chess-active" matches={active} title="Your active matches" />}
          </div>
        )}
        {loading ? (
          <S.Section aria-label="Loading matches…" role="status">
            <S.SectionHeader>
              <h2>Watch live</h2>
            </S.SectionHeader>
            <S.Cards>
              <S.Skeleton />
              <S.Skeleton />
              <S.Skeleton />
            </S.Cards>
          </S.Section>
        ) : (
          !error &&
          (live.length > 0 ? (
            <CardSection id="chess-live" matches={live} title="Watch live" />
          ) : (
            <S.Section aria-labelledby="chess-live">
              <S.SectionHeader>
                <h2 id="chess-live">Watch live</h2>
              </S.SectionHeader>
              <S.Empty>
                <strong>No public games are in progress.</strong>
                Start a game and it will appear here for everyone to watch.
              </S.Empty>
            </S.Section>
          ))
        )}
        {history.length > 0 && (
          <S.Section aria-labelledby="chess-recent">
            <S.SectionHeader>
              <h2 id="chess-recent">Your recent matches</h2>
            </S.SectionHeader>
            <S.Results>
              {history.map((match) => (
                <ResultRow key={match.id} match={match} />
              ))}
            </S.Results>
          </S.Section>
        )}
        <Leaderboard />
        <Rules />
      </S.Container>
      {error && (
        <S.Notices>
          <S.Notice role="alert">
            {error}
            <S.Button $secondary onClick={retry} type="button">
              Retry
            </S.Button>
          </S.Notice>
        </S.Notices>
      )}
    </S.Page>
  );
};

// A different player needs fresh form fields, match lists and creation keys.
const Home = () => {
  const authenticated = useIsAuthenticated();
  const self = useSelector(getSelf);
  return <Lobby authenticated={authenticated} key={authenticated ? self.id : 'guest'} selfId={self.id} />;
};

export default Home;
