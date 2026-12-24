import {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {RefreshCw, Trophy} from 'lucide-react';

import {getStartrailLeaderboard} from 'api/startrail';
import {StartrailLeaderboard} from 'types/startrail';

import * as S from './Styles';

interface Props {
  date: string;
  refresh: number;
}

const Leaderboard = ({date, refresh}: Props) => {
  const [failed, setFailed] = useState(false);
  const [leaderboard, setLeaderboard] = useState<StartrailLeaderboard | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    getStartrailLeaderboard(date, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setLeaderboard(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [date, refresh, retry]);

  const renderEntries = () => {
    if (failed)
      return (
        <>
          <S.Note $error role="status">
            The leaderboard is unavailable. Your flight is still ready to play.
          </S.Note>
          <S.TextButton onClick={() => setRetry((value) => value + 1)} type="button">
            <RefreshCw aria-hidden size={14} /> Retry leaderboard
          </S.TextButton>
        </>
      );
    if (!leaderboard) return <S.Note role="status">Loading daily results…</S.Note>;
    if (leaderboard.entries.length === 0) return <S.Note>No saved flights yet. Finish a route and add yours.</S.Note>;
    return (
      <S.Leaderboard aria-label="Daily leaderboard">
        {leaderboard.entries.map((entry) => (
          <li key={entry.user.id}>
            <span aria-label={`Rank ${entry.rank}`}>{entry.rank}</span>
            <Link to={`/profile/${entry.user.id}`}>{entry.user.username}</Link>
            <span>
              {entry.stars} stars<small>{entry.moves} moves</small>
            </span>
          </li>
        ))}
      </S.Leaderboard>
    );
  };

  return (
    <S.Panel aria-labelledby="startrail-leaderboard">
      <S.Eyebrow>
        <Trophy aria-hidden size={13} /> The daily constellation
      </S.Eyebrow>
      <h2 id="startrail-leaderboard">See how your route stacks up</h2>
      <S.Hint>Best result per player. More stars first, then fewer moves. Equal results share a rank.</S.Hint>
      {renderEntries()}
    </S.Panel>
  );
};

export default Leaderboard;
