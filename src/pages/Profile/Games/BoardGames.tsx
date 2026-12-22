import {mdiSwordCross} from '@mdi/js';
import Icon from '@mdi/react';

import {GamingBoardGame, SFC, UserReadSerializer} from 'types';
import {getTimeAgo} from 'utils/dates';

import {countOf, formatWinRate, gameInfo, ordinal} from './catalog';
import * as S from './Styles';

export interface BoardGamesProps {
  games: GamingBoardGame[];
  opponent: UserReadSerializer | null;
}

const RESULTS = ['won', 'drawn', 'lost'] as const;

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
            <strong>{formatWinRate(game.won, game.played)}</strong> win rate
          </S.WinRate>
        </S.GameHead>
        <S.Record>
          <S.RecordBar aria-hidden="true">
            {RESULTS.map((result) => (
              <S.RecordPart $result={result} key={result} style={{flexGrow: game[result]}} />
            ))}
          </S.RecordBar>
          <S.RecordKey>
            {RESULTS.map((result) => (
              <S.RecordCount $result={result} key={result}>
                {game[result].toLocaleString()} {result}
              </S.RecordCount>
            ))}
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
