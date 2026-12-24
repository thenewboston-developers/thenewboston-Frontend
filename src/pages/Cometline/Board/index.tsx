import {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {Flame, Trophy} from 'lucide-react';

import {getCometlineRecords} from 'api/cometline';
import Avatar from 'components/Avatar';
import {CometlinePlayer, CometlineRecord, CometlineToday} from 'types/cometline';
import {isCancellationError} from 'utils/errors';

import {PendingFlight} from '../storage';
import {CoinDot} from '../Styles';
import {count} from '../words';

import * as S from './Styles';

interface BoardProps {
  guestBest: PendingFlight | null;
  isAuthenticated: boolean;
  today: CometlineToday | null;
}

interface Row {
  mine: boolean;
  note: string;
  rank: number | null;
  score: number;
  user: CometlinePlayer | null;
}

const PLACEHOLDERS = 5;

const Board = ({guestBest, isAuthenticated, today}: BoardProps) => {
  const [recordsFailed, setRecordsFailed] = useState(false);
  const [records, setRecords] = useState<CometlineRecord[] | null>(null);
  const [tab, setTab] = useState<'records' | 'today'>('today');
  const you = today?.you ?? null;

  // A finished flight can change the records, so they are read again after each one
  const flights = you?.flights ?? 0;
  useEffect(() => {
    if (tab !== 'records') return undefined;
    const controller = new AbortController();
    getCometlineRecords(controller.signal)
      .then((next) => {
        setRecords(next);
        setRecordsFailed(false);
      })
      .catch((error) => {
        if (!isCancellationError(error)) setRecordsFailed(true);
      });
    return () => controller.abort();
  }, [flights, tab]);

  const getTodayRows = (): Row[] | null => {
    if (!today) return null;
    const rows: Row[] = today.board.map(({rank, score, stars, user}) => ({
      mine: user.id === you?.user.id,
      note: count(stars, 'star'),
      rank,
      score,
      user,
    }));
    if (you && !rows.some(({mine}) => mine)) {
      rows.push({mine: true, note: count(you.stars, 'star'), rank: you.rank, score: you.score, user: you.user});
    }
    if (guestBest && !isAuthenticated) {
      rows.push({mine: true, note: 'Sign in to get a place', rank: null, score: guestBest.score, user: null});
    }
    return rows;
  };

  const getRecordRows = (): Row[] | null =>
    records?.map(({rank, score, sky, user}) => ({mine: user.id === you?.user.id, note: sky, rank, score, user})) ??
    null;

  const renderCoins = () => {
    const limit = today?.coins.daily_limit ?? 100;
    const paid = today?.coins.paid_today ?? 0;
    let note = `Every coin is 1 TNB, up to ${limit} a day.`;
    if (today && !today.coins.pool_open) note = 'The reward fund is empty, so coins only score right now.';
    else if (today && !isAuthenticated) note = `Every coin is 1 TNB, up to ${limit} a day. Sign in to keep them.`;
    else if (paid >= limit) note = `That is all ${limit} for today. More with the next sky.`;
    return (
      <S.Coins>
        <S.CoinRow>
          <CoinDot />
          <strong>
            {paid} of {limit}
          </strong>
          TNB today
          {today && today.your_streak > 1 && (
            <S.Streak title="Days in a row you have flown">
              <Flame aria-hidden="true" size={14} />
              {today.your_streak} days
            </S.Streak>
          )}
        </S.CoinRow>
        <S.Track>
          <S.Fill style={{width: `${Math.min(100, (paid / limit) * 100)}%`}} />
        </S.Track>
        <S.Note>{note}</S.Note>
      </S.Coins>
    );
  };

  const renderRow = ({mine, note, rank, score, user}: Row) => (
    <S.Row $mine={mine} key={user?.id ?? 'guest'}>
      {/* First place is green with a trophy: gold would read as a warning */}
      <S.Rank $first={rank === 1} aria-label={rank ? `Place ${rank}` : 'No place yet'}>
        {rank === 1 ? <Trophy aria-hidden="true" size={13} strokeWidth={2.5} /> : (rank ?? '–')}
      </S.Rank>
      {user ? (
        <S.Player as={Link} to={`/profile/${user.id}`}>
          <Avatar fallbackName={user.username} loading="lazy" size="30px" src={user.avatar} />
          <S.Names>
            <S.Name>{user.username}</S.Name>
            <S.RowNote>{note}</S.RowNote>
          </S.Names>
        </S.Player>
      ) : (
        <S.Player>
          <S.Names>
            <S.Name>You</S.Name>
            <S.RowNote>{note}</S.RowNote>
          </S.Names>
        </S.Player>
      )}
      <S.Points>{score.toLocaleString()}</S.Points>
    </S.Row>
  );

  const renderRows = () => {
    const rows = tab === 'today' ? getTodayRows() : getRecordRows();
    if (!rows) {
      if (tab === 'records' && recordsFailed) return <S.Empty>The records did not load. Try again shortly.</S.Empty>;
      return Array.from({length: PLACEHOLDERS}, (_, index) => <S.Placeholder aria-hidden="true" key={index} />);
    }
    if (!rows.length) return <S.Empty>Nobody has flown yet. The first flight leads.</S.Empty>;
    return <S.Rows>{rows.map(renderRow)}</S.Rows>;
  };

  return (
    <S.Card aria-label="Leaderboard">
      {renderCoins()}
      <S.Tabs role="tablist">
        <S.Tab $on={tab === 'today'} aria-selected={tab === 'today'} onClick={() => setTab('today')} role="tab">
          Today{today && today.players > 0 ? ` (${today.players.toLocaleString()})` : ''}
        </S.Tab>
        <S.Tab $on={tab === 'records'} aria-selected={tab === 'records'} onClick={() => setTab('records')} role="tab">
          All time
        </S.Tab>
      </S.Tabs>
      <S.List>{renderRows()}</S.List>
      {tab === 'today' && today?.winner_yesterday && (
        <S.Yesterday>
          Yesterday, <strong>{today.winner_yesterday.user.username}</strong> won {today.winner_yesterday.sky} with{' '}
          {today.winner_yesterday.score.toLocaleString()} points.
        </S.Yesterday>
      )}
    </S.Card>
  );
};

export default Board;
