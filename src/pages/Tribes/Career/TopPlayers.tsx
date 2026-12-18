import {Link} from 'react-router-dom';
import {ArrowRight} from 'lucide-react';

import {TribesLeaderboardRow} from 'types/tribes';

import {PlayerCell} from './Leaderboard';
import {xp} from './model';
import * as S from './Styles';
import {useLeaderboard} from './useCareer';

const SHOWN = 5;

// The first few places of the all-time ranking, on the lobby. Nothing is shown until somebody has a career.
const TopPlayers = ({userId}: {userId?: number | null}) => {
  const {data: board} = useLeaderboard('all', 'xp', SHOWN, userId);
  if (!board?.results.length) return null;
  const {results, you} = board;
  const youListed = !!you && results.some((row) => row.user?.id === you.user?.id);

  const renderRow = (row: TribesLeaderboardRow) => {
    const own = !!userId && row.user?.id === userId;
    return (
      <S.TopRow $own={own} key={row.user?.id ?? `rank-${row.rank}`}>
        <PlayerCell own={own} row={row} />
        <span />
        <S.TopXp>{xp(row.xp)}</S.TopXp>
      </S.TopRow>
    );
  };

  return (
    <S.Card as="section" aria-label="Top players">
      <S.SectionHead>
        <div>
          <h2>Top players</h2>
          <S.Hint>By XP earned across every tournament</S.Hint>
        </div>
        <S.Button $secondary $size="small" as={Link} to="/tribes/leaderboard">
          Full leaderboard <ArrowRight size={14} />
        </S.Button>
      </S.SectionHead>
      <S.Top>
        {results.map(renderRow)}
        {you && !youListed && renderRow(you)}
      </S.Top>
    </S.Card>
  );
};

export default TopPlayers;
