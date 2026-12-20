import {useSelector} from 'react-redux';

import GameEarningsLeaderboard from 'components/GameEarningsLeaderboard';
import {useIsAuthenticated} from 'hooks';
import {getSelf} from 'selectors/state';
import {ChessMatch} from 'types/chess';
import {hasGuestGameSession} from 'utils/guestGames';

import Hero from '../Hero';
import Piece from '../Piece';
import Rules from '../Rules';
import {getPlayerName, SIDE_LABELS} from '../utils';

import * as S from './Styles';
import useMatchLists from './useMatchLists';

const getAction = (match: ChessMatch) => {
  if (match.status === 'finished') return 'View result';
  if (match.status === 'pending') {
    return match.your_side === match.host_side ? 'Awaiting reply' : 'Review challenge';
  }
  if (!match.your_side) return 'Watch live';
  return match.active_side === match.your_side ? 'Your move' : 'Resume';
};

const getStatus = (match: ChessMatch) => {
  if (match.status === 'pending') return 'Challenge';
  if (match.status === 'finished') return match.winner ? `${getPlayerName(match, match.winner)} won` : 'Draw';
  const turn = match.active_side ? `${SIDE_LABELS[match.active_side]} to move` : 'In play';
  if (!match.last_move) return turn;
  return `${turn} · Last move ${match.last_move.san}`;
};

const MatchList = ({matches, title}: {matches: ChessMatch[]; title: string}) => (
  <S.Section>
    <h2>{title}</h2>
    {!matches.length && <p>No public games are in progress.</p>}
    {matches.map((match) => (
      <S.MatchLink key={match.id} to={`/chess/matches/${match.id}`}>
        <div>
          <S.Players>
            <Piece piece="K" />
            {getPlayerName(match, 'white')} <span>vs.</span> <Piece piece="k" />
            {getPlayerName(match, 'black')}
          </S.Players>
          <S.Detail>
            {getStatus(match)} · {match.time_limit_seconds / 60} min ·{' '}
            {match.stake_amount ? `${match.stake_amount.toLocaleString()} TNB each` : 'Free play'}
          </S.Detail>
        </div>
        <S.Action>{getAction(match)} →</S.Action>
      </S.MatchLink>
    ))}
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
    <S.Container>
      <S.Navigation>
        <S.TextLink to="/games">← All games</S.TextLink>
        {count > 0 && <S.JumpLink href="#your-games">Your games ({count}) ↓</S.JumpLink>}
      </S.Navigation>
      <Hero authenticated={authenticated} selfId={selfId} />
      {error && (
        <S.Error role="alert">
          {error}{' '}
          <S.Button $secondary onClick={retry} type="button">
            Retry
          </S.Button>
        </S.Error>
      )}
      {loading && <S.Status role="status">Loading matches…</S.Status>}
      {count > 0 && (
        <div id="your-games" tabIndex={-1}>
          {challenges.length > 0 && <MatchList matches={challenges} title="Challenges" />}
          {active.length > 0 && <MatchList matches={active} title="Your active matches" />}
        </div>
      )}
      <Rules />
      {!loading && !error && <MatchList matches={live} title="Watch live" />}
      {history.length > 0 && <MatchList matches={history} title="Your recent matches" />}
      <GameEarningsLeaderboard game="chess" />
    </S.Container>
  );
};

// A different player needs fresh form fields, match lists and creation keys.
const Home = () => {
  const authenticated = useIsAuthenticated();
  const self = useSelector(getSelf);
  return <Lobby authenticated={authenticated} key={authenticated ? self.id : 'guest'} selfId={self.id} />;
};

export default Home;
