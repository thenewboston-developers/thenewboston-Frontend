import {mdiSwordCross} from '@mdi/js';
import Icon from '@mdi/react';

import {GamingBoardGame, SFC, UserReadSerializer} from 'types';
import {getTimeAgo} from 'utils/dates';

import {countOf, gameInfo, ordinal, winRate} from './catalog';
import * as S from './Styles';

export interface BoardGamesProps {
  games: GamingBoardGame[];
  opponent: UserReadSerializer | null;
}

// One card for each board game the member has finished a match of: what they won and lost, and what it earned them
const BoardGames: SFC<BoardGamesProps> = ({className, games, opponent}) => {
  const renderFacts = (game: GamingBoardGame) => (
    <S.GameFacts>
      {game.rating !== null ? (
        <span>
          Rating <strong>{game.rating.toLocaleString()}</strong>
          {game.rating_rank ? `, ${ordinal(game.rating_rank)} of all players` : ''}
        </span>
      ) : null}
      {game.earned > 0 ? (
        <span>
          Earned <strong>{game.earned.toLocaleString()} TNB</strong>
        </span>
      ) : null}
      {game.last_played_at ? <span>Last played {getTimeAgo(game.last_played_at).toLowerCase()}</span> : null}
    </S.GameFacts>
  );

  const renderGame = (game: GamingBoardGame) => {
    const info = gameInfo(game.game);
    const record = `${countOf(game.played, 'match', 'matches')}: ${game.won} won, ${game.lost} lost${game.drawn ? `, ${game.drawn} drawn` : ''}`;

    return (
      <S.Game key={game.game}>
        <S.GameHead>
          {info.art ? <S.GameArt alt="" src={info.art} /> : null}
          <S.GameTitle>
            {info.path ? (
              <S.GameName to={info.path}>{info.name}</S.GameName>
            ) : (
              <S.GameNameText>{info.name}</S.GameNameText>
            )}
            <S.GameCount>{countOf(game.played, 'match', 'matches')}</S.GameCount>
          </S.GameTitle>
          <S.WinRate>
            <strong>{winRate(game.won, game.played)}%</strong>
            won
          </S.WinRate>
        </S.GameHead>
        <S.Record aria-label={record} role="img">
          <S.RecordBar>
            <S.RecordPart $result="won" style={{flexGrow: game.won}} />
            <S.RecordPart $result="drawn" style={{flexGrow: game.drawn}} />
            <S.RecordPart $result="lost" style={{flexGrow: game.lost}} />
          </S.RecordBar>
          <S.RecordKey aria-hidden="true">
            <S.RecordCount $result="won">{game.won.toLocaleString()} won</S.RecordCount>
            {game.drawn ? <S.RecordCount $result="drawn">{game.drawn.toLocaleString()} drawn</S.RecordCount> : null}
            <S.RecordCount $result="lost">{game.lost.toLocaleString()} lost</S.RecordCount>
          </S.RecordKey>
        </S.Record>
        {renderFacts(game)}
        {opponent && info.canChallenge && info.path && (
          <S.Challenge
            aria-label={`Challenge ${opponent.username} to ${info.name}`}
            to={`${info.path}?opponent=${opponent.id}`}
          >
            <Icon aria-hidden path={mdiSwordCross} size="18px" />
            Challenge
          </S.Challenge>
        )}
      </S.Game>
    );
  };

  return <S.Games className={className}>{games.map(renderGame)}</S.Games>;
};

export default BoardGames;
