import {Link} from 'react-router-dom';
import {ArrowRight, ChevronsUp} from 'lucide-react';

import {TribesStateCareer} from 'types/tribes';

import {count} from '../common';
import {palette} from '../theme';

import LevelBadge from './LevelBadge';
import LevelCard from './LevelCard';
import * as S from './Styles';
import XpLines from './XpLines';

// On a finished tournament's results: what the tournament added to the reader's career, and where that leaves them
const CareerResult = ({career}: {career: TribesStateCareer | null | undefined}) => {
  const entry = career?.entry;
  if (!career || !entry) return null;
  const earned = Math.round(entry.xp.total ?? 0);
  const rose = entry.level > entry.level_before;
  return (
    <S.Card $accent={palette.leaf} aria-label="Your career">
      <S.Eyebrow>Your career</S.Eyebrow>
      <S.Result>
        <S.ResultSide>
          <S.Gain>
            <strong>+{count(earned)}</strong>
            <span>XP earned in this tournament</span>
          </S.Gain>
          {rose && (
            <S.Step aria-label={`You rose from level ${entry.level_before} to level ${entry.level}`}>
              <LevelBadge level={entry.level_before} size={36} />
              <ChevronsUp aria-hidden size={18} style={{rotate: '90deg'}} />
              <LevelBadge level={entry.level} size={44} />
              <S.Hint as="span" style={{color: palette.text, fontSize: 13.5, fontWeight: 650}}>
                {entry.new_title ? `You are now ${entry.title}` : `You reached level ${entry.level}`}
              </S.Hint>
            </S.Step>
          )}
          {!earned && (
            <S.Muted style={{margin: 0}}>
              This tournament added no XP. XP comes from the work you do: gathering, crafting, building and settling
              land.
            </S.Muted>
          )}
          <LevelCard heading="h3" level={career.level} size={60} />
        </S.ResultSide>
        <S.ResultSide>
          {earned > 0 && (
            <S.EntryXp>
              <XpLines sources={entry.xp} totalLabel="Earned" />
            </S.EntryXp>
          )}
          <S.Actions>
            <S.Button as={Link} to="/tribes">
              Find your next tournament <ArrowRight size={16} />
            </S.Button>
            <S.Button $secondary as={Link} to="/tribes/career">
              Your career
            </S.Button>
          </S.Actions>
        </S.ResultSide>
      </S.Result>
    </S.Card>
  );
};

export default CareerResult;
