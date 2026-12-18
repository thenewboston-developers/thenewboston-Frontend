// Every player of Tribes ranked by one figure of their career, over all time or the last 30 days

import {useSelector} from 'react-redux';
import {Link, useSearchParams} from 'react-router-dom';
import {ArrowDown, ArrowLeft, RefreshCw, Trophy, UserRound} from 'lucide-react';

import {getSelf} from 'selectors/state';
import {TribesLeaderboardPeriod, TribesLeaderboardRow, TribesLeaderboardSort} from 'types/tribes';
import {analyticsArea} from 'utils/analyticsAttributes';

import {count, plural} from '../common';
import EmptyState from '../components/EmptyState';
import PlayerAvatar from '../components/PlayerAvatar';
import {ordinal} from '../History/awardKinds';

import {figure, isPeriod, isSort, PERIODS, SORTS} from './model';
import * as S from './Styles';
import {useLeaderboard} from './useCareer';

const LISTED = 100;

export const PlayerCell = ({own, row}: {own: boolean; row: TribesLeaderboardRow}) => {
  const name = row.user?.username ?? 'Former player';
  return (
    <S.Who>
      <S.Rank $lead={row.rank === 1} aria-label={`${ordinal(row.rank)} place`}>
        {row.rank === 1 && <Trophy aria-hidden size={12} />}
        {count(row.rank)}
      </S.Rank>
      <PlayerAvatar avatar={row.user?.avatar} name={name} size={32} />
      <div>
        {row.user ? <Link to={`/tribes/career/${row.user.id}`}>{name}</Link> : <span>{name}</span>}
        <small>
          {own && <S.You>You</S.You>}
          <span>
            Level {row.level.level} · {row.level.title}
          </span>
        </small>
      </div>
    </S.Who>
  );
};

const value = (row: TribesLeaderboardRow, sort: TribesLeaderboardSort) => {
  if (sort === 'xp' || sort === 'tournaments' || sort === 'wins' || sort === 'awards') return count(row[sort]);
  return figure(row[sort]);
};

const Leaderboard = () => {
  const self = useSelector(getSelf);
  const [params, setParams] = useSearchParams();
  const periodParam = params.get('period');
  const sortParam = params.get('sort');
  const period: TribesLeaderboardPeriod = isPeriod(periodParam) ? periodParam : 'all';
  const sort: TribesLeaderboardSort = isSort(sortParam) ? sortParam : 'xp';
  const {data: board, error, loading, retry} = useLeaderboard(period, sort, LISTED, self.id);

  // The address keeps the choice, so a ranking can be shared and the back button returns to the one before
  const choose = (next: {period?: TribesLeaderboardPeriod; sort?: TribesLeaderboardSort}) => {
    const query: Record<string, string> = {};
    const nextPeriod = next.period ?? period;
    const nextSort = next.sort ?? sort;
    if (nextPeriod !== 'all') query.period = nextPeriod;
    if (nextSort !== 'xp') query.sort = nextSort;
    setParams(query, {replace: true});
  };

  const phrase = SORTS.find((entry) => entry.key === sort)?.phrase ?? 'XP earned';
  const listed = board?.results ?? [];
  const you = board?.you ?? null;
  const youListed = !!you && listed.some((row) => row.user?.id === you.user?.id);

  const renderRow = (row: TribesLeaderboardRow) => {
    const own = !!self.id && row.user?.id === self.id;
    return (
      <S.BoardRow $own={own} key={row.user?.id ?? `rank-${row.rank}`}>
        <td>
          <PlayerCell own={own} row={row} />
        </td>
        {SORTS.map((entry) => (
          <S.Sorted $active={entry.key === sort} key={entry.key}>
            {value(row, entry.key)}
          </S.Sorted>
        ))}
      </S.BoardRow>
    );
  };

  const renderTable = () => {
    if (error && !board)
      return (
        <S.Banner $tone="ember" role="alert">
          <div>{error}</div>
          <S.Button $size="small" onClick={retry}>
            <RefreshCw size={14} /> Try again
          </S.Button>
        </S.Banner>
      );
    if (!board) return <S.Loading role="status">Loading the leaderboard…</S.Loading>;
    if (!listed.length)
      return (
        <EmptyState scene="banners" title={period === 'recent' ? 'Nothing in the last 30 days' : 'No careers yet'}>
          {period === 'recent'
            ? 'No tournament has finished in the last 30 days. The all-time ranking counts every tournament.'
            : 'Players appear here when their first tournament ends.'}
        </EmptyState>
      );
    return (
      <S.BoardScroll aria-busy={loading} style={{opacity: loading ? 0.6 : 1}}>
        <S.Board>
          <thead>
            <tr>
              <th scope="col">Player</th>
              {SORTS.map((entry) => (
                <th aria-sort={entry.key === sort ? 'descending' : undefined} key={entry.key} scope="col">
                  <S.SortButton
                    $active={entry.key === sort}
                    onClick={() => choose({sort: entry.key})}
                    title={`Rank by ${entry.phrase}`}
                    type="button"
                  >
                    {entry.label}
                    {entry.key === sort && <ArrowDown aria-hidden size={12} />}
                  </S.SortButton>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {listed.map(renderRow)}
            {you && !youListed && (
              <>
                <S.BoardGap>
                  <td colSpan={SORTS.length + 1}>Your place</td>
                </S.BoardGap>
                {renderRow(you)}
              </>
            )}
          </tbody>
        </S.Board>
      </S.BoardScroll>
    );
  };

  return (
    <S.Container {...analyticsArea('tribes')}>
      <S.Content>
        <S.GuideHeader>
          <div>
            <S.Eyebrow>Tribes / Leaderboard</S.Eyebrow>
            <h1>Leaderboard</h1>
          </div>
          <S.Actions>
            <S.Button $secondary as={Link} to="/tribes/career">
              <UserRound size={16} /> Your career
            </S.Button>
            <S.Button $secondary as={Link} to="/tribes">
              <ArrowLeft size={16} /> All tournaments
            </S.Button>
          </S.Actions>
        </S.GuideHeader>
        <S.Card>
          <S.Toolbar>
            <S.Segmented aria-label="Which tournaments count" role="radiogroup">
              {PERIODS.map((entry) => (
                <S.Segment key={entry.key}>
                  <input
                    checked={period === entry.key}
                    name="leaderboard-period"
                    onChange={() => choose({period: entry.key})}
                    type="radio"
                  />
                  <span>{entry.label}</span>
                </S.Segment>
              ))}
            </S.Segmented>
            <S.Hint aria-live="polite">
              Ranked by {phrase}
              {board ? ` · ${plural(board.players, 'player')}` : ''}
            </S.Hint>
          </S.Toolbar>
          {renderTable()}
          <S.Hint style={{marginTop: 12}}>
            A tournament counts when it ends. Choose a column to rank by it. Levels always show a player’s whole career.
          </S.Hint>
        </S.Card>
      </S.Content>
    </S.Container>
  );
};

export default Leaderboard;
