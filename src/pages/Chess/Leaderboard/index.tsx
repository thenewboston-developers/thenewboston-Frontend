import useGameEarnings from 'components/GameEarningsLeaderboard/useGameEarnings';
import {GameEarningsEntry} from 'types/gameEarnings';

import Piece from '../Piece';

import * as S from './Styles';

// The first three ranks are a king, a queen and a rook. Everyone after them is a pawn on the way up.
const RANK_PIECES: Record<number, string> = {1: 'K', 2: 'Q', 3: 'R'};

const EarnerRow = ({entry}: {entry: GameEarningsEntry}) => {
  const profilePath = `/profile/${entry.user.id}`;
  const wins = entry.rewarded_wins;
  return (
    <tr>
      <td>
        <S.Rank>
          <S.RankPiece $major={entry.rank <= 3}>
            <Piece piece={RANK_PIECES[entry.rank] ?? 'P'} />
          </S.RankPiece>
          #{entry.rank}
        </S.Rank>
      </td>
      <td>
        <S.Player>
          <S.AvatarLink aria-hidden="true" tabIndex={-1} to={profilePath}>
            <S.Avatar fallbackName={entry.user.username} size="40px" src={entry.user.avatar} />
          </S.AvatarLink>
          <S.Identity>
            <S.Username to={profilePath}>{entry.user.username}</S.Username>
            <S.Wins>
              {wins.toLocaleString()} rewarded {wins === 1 ? 'win' : 'wins'}
            </S.Wins>
          </S.Identity>
        </S.Player>
      </td>
      <td>
        <S.Amount>
          {entry.total_earned.toLocaleString()}
          <small>TNB</small>
        </S.Amount>
      </td>
    </tr>
  );
};

const Leaderboard = () => {
  const {data, error, loading, page, retry, setPage, totalPages} = useGameEarnings('chess');
  const entries = data?.results ?? [];

  return (
    <S.Board aria-labelledby="chess-earners-title" id="top-earners">
      <S.Header>
        <S.Crest aria-hidden="true">
          <Piece piece="K" />
        </S.Crest>
        <S.Heading>
          <S.Eyebrow>Chess rewards leaderboard</S.Eyebrow>
          <S.Title id="chess-earners-title">Top earners</S.Title>
          <S.Description>
            Real wins. Real rewards. All-time TNB paid from the community game fund for checkmating the computer.
          </S.Description>
        </S.Heading>
        <S.Period>All time</S.Period>
      </S.Header>
      {loading && (
        <S.Message role="status">
          <span>Loading top earners…</span>
        </S.Message>
      )}
      {!loading && error && (
        <S.Message role="alert">
          <span>We couldn’t load the leaderboard.</span>
          <S.Retry onClick={retry} type="button">
            Try again
          </S.Retry>
        </S.Message>
      )}
      {!loading && !error && !entries.length && (
        <S.Message>
          <S.EmptyRow aria-hidden="true">
            <Piece piece="R" />
            <Piece piece="Q" />
            <Piece piece="K" />
          </S.EmptyRow>
          <strong>The first spot is up for grabs.</strong>
          <span>Checkmate the computer with an account to earn TNB while the fund has coins.</span>
        </S.Message>
      )}
      {!loading && !error && !!entries.length && (
        <>
          <S.Table>
            <caption>TNB rewards paid to players in Chess. Equal earnings share a rank.</caption>
            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">Player</th>
                <th scope="col">TNB earned</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <EarnerRow entry={entry} key={entry.user.id} />
              ))}
            </tbody>
          </S.Table>
          <S.Footer>
            <S.Note>Paid rewards only. Guest games and player stakes aren’t included.</S.Note>
            <S.Pagination currentPage={page} onPageChange={setPage} totalPages={totalPages} />
          </S.Footer>
        </>
      )}
    </S.Board>
  );
};

export default Leaderboard;
