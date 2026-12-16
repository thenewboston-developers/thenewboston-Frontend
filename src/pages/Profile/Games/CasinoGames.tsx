import {GamingCasinoGame, SFC} from 'types';
import {getTimeAgo} from 'utils/dates';

import {countOf, gameInfo} from './catalog';
import * as S from './Styles';

export interface CasinoGamesProps {
  games: GamingCasinoGame[];
}

// The casino games the member has played and how many rounds of each. What they staked and won is theirs to know.
const CasinoGames: SFC<CasinoGamesProps> = ({className, games}) => (
  <S.CasinoList className={className}>
    {games.map((game) => {
      const info = gameInfo(game.game);

      return (
        <S.CasinoGame key={game.game}>
          {info.art ? <S.GameArt alt="" src={info.art} /> : null}
          <S.GameTitle>
            {info.path ? (
              <S.GameName to={info.path}>{info.name}</S.GameName>
            ) : (
              <S.GameNameText>{info.name}</S.GameNameText>
            )}
            <S.GameCount>{countOf(game.rounds, 'round')}</S.GameCount>
            {game.last_played_at ? (
              <S.GameCount>Last played {getTimeAgo(game.last_played_at).toLowerCase()}</S.GameCount>
            ) : null}
          </S.GameTitle>
        </S.CasinoGame>
      );
    })}
  </S.CasinoList>
);

export default CasinoGames;
