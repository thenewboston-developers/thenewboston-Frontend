import {Link} from 'react-router-dom';
import {ArrowRight, Trophy} from 'lucide-react';

import {count} from '../common';

import LevelCard from './LevelCard';
import {headline} from './model';
import * as S from './Styles';
import {useCareer} from './useCareer';

// The strip under the lobby's hero. A signed-in player sees the level they hold and how far the next one is; a guest
// is told that tournaments add up. It keeps its place while the career loads, so the tournaments below never jump.
const CareerBar = ({userId}: {userId?: number | null}) => {
  const {data: career, error} = useCareer(undefined, !!userId);

  if (!userId)
    return (
      <S.Bar aria-label="Careers">
        <div>
          <S.Eyebrow>Careers</S.Eyebrow>
          <S.Muted style={{margin: 0}}>
            Every tournament counts. The work you do earns XP, and your level, titles and totals stay with you from one
            tournament to the next.
          </S.Muted>
        </div>
        <span />
        <S.Actions>
          <S.Button $secondary as={Link} to="/tribes/leaderboard">
            <Trophy size={16} /> Leaderboard
          </S.Button>
        </S.Actions>
      </S.Bar>
    );

  return (
    <S.Bar aria-label="Your career">
      {career ? (
        <LevelCard level={career.level} size={60} />
      ) : (
        <S.BarPlaceholder aria-hidden={!error}>
          {error && <S.Hint style={{padding: '22px 14px'}}>Your career could not be loaded.</S.Hint>}
        </S.BarPlaceholder>
      )}
      {career ? (
        <S.BarFigures>
          {headline(career.totals).map((item) => (
            <div key={item.label}>
              <dt>{item.label}</dt>
              <dd>{count(item.value)}</dd>
            </div>
          ))}
        </S.BarFigures>
      ) : (
        <span />
      )}
      <S.Actions>
        <S.Button as={Link} to="/tribes/career">
          Your career <ArrowRight size={16} />
        </S.Button>
        <S.Button $secondary as={Link} to="/tribes/leaderboard">
          <Trophy size={16} /> Leaderboard
        </S.Button>
      </S.Actions>
    </S.Bar>
  );
};

export default CareerBar;
