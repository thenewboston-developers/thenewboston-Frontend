import {Link} from 'react-router-dom';
import {ArrowRight} from 'lucide-react';

import {TribesState} from 'types/tribes';

import {count} from '../common';

import LevelCard from './LevelCard';
import * as S from './Styles';

// On a tournament's overview: the reader's level, and what their work here is worth to their career so far
const CareerNow = ({state}: {state: TribesState}) => {
  const {career} = state;
  if (!career) return null;
  const {earned, entry} = career;
  const finished = state.tournament.status === 'finished';

  const renderEarned = () => {
    if (entry)
      return (
        <S.NowEarned>
          <span>This tournament added</span>
          <strong>+{count(Math.round(entry.xp.total ?? 0))} XP</strong>
          <small>With the bonuses for finishing, placing and awards.</small>
        </S.NowEarned>
      );
    if (earned)
      return (
        <S.NowEarned>
          <span>This tournament so far</span>
          <strong>+{count(Math.round(earned.total ?? 0))} XP</strong>
          <small>Added when the tournament ends, with bonuses for finishing, placing and awards.</small>
        </S.NowEarned>
      );
    return (
      <S.NowEarned>
        <span>This tournament</span>
        <small>
          {finished
            ? 'Only citizens earn XP from a tournament.'
            : 'What you gather, craft, build and settle here earns XP for your career.'}
        </small>
      </S.NowEarned>
    );
  };

  return (
    <S.Card aria-label="Your career">
      <S.Eyebrow>Your career</S.Eyebrow>
      <S.Now>
        <LevelCard heading="h3" level={career.level} size={56} />
        {renderEarned()}
        <S.Button $secondary as={Link} to="/tribes/career">
          Career <ArrowRight size={16} />
        </S.Button>
      </S.Now>
    </S.Card>
  );
};

export default CareerNow;
