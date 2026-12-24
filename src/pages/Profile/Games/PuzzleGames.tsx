import {SFC} from 'types';
import {GamingPuzzle} from 'types/api/gaming';
import {getTimeAgo} from 'utils/dates';

import {countOf, gameInfo} from './catalog';
import * as S from './Styles';

interface PuzzleGamesProps {
  puzzles: GamingPuzzle[];
}

const PuzzleGames: SFC<PuzzleGamesProps> = ({className, puzzles}) => (
  <S.Games className={className}>
    {puzzles.map((puzzle) => {
      const info = gameInfo(puzzle.game);

      return (
        <S.Game key={puzzle.game}>
          <S.GameHead>
            {info.art ? <S.GameArt alt="" src={info.art} /> : null}
            <S.GameTitle>
              {info.path ? (
                <S.GameName to={info.path}>{info.name}</S.GameName>
              ) : (
                <S.GameNameText>{info.name}</S.GameNameText>
              )}
              <S.GameCount>{countOf(puzzle.completed_days, 'daily puzzle')} completed</S.GameCount>
            </S.GameTitle>
          </S.GameHead>
          <S.GameFacts>
            <span>{countOf(puzzle.perfect_days, 'eight-star day')}</span>
            <span>
              Earned <strong>{puzzle.earned.toLocaleString()} TNB</strong>
            </span>
            {puzzle.last_played_at ? <span>Best updated {getTimeAgo(puzzle.last_played_at).toLowerCase()}</span> : null}
          </S.GameFacts>
        </S.Game>
      );
    })}
  </S.Games>
);

export default PuzzleGames;
