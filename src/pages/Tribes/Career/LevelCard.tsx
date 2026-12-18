import {ReactNode} from 'react';

import {TribesCareerLevel} from 'types/tribes';

import {count} from '../common';
import Progress from '../components/Progress';

import LevelBadge from './LevelBadge';
import {levelProgress, xp} from './model';
import * as S from './Styles';

// Where a career stands: the level's emblem, its title, and the bar to the next level
const LevelCard = ({
  children,
  dark,
  heading = 'h2',
  level,
  size = 72,
}: {
  children?: ReactNode;
  dark?: boolean;
  heading?: 'h2' | 'h3';
  level: TribesCareerLevel;
  size?: number;
}) => {
  const progress = levelProgress(level);
  const next = level.next_title;
  const Heading = heading;
  return (
    <S.Level $dark={dark}>
      <LevelBadge dark={dark} level={level.level} size={size} />
      <S.LevelBody $dark={dark}>
        <Heading>{level.title}</Heading>
        <Progress
          color={dark ? '#7fcf9a' : undefined}
          dark={dark}
          label={`Progress to level ${level.level + 1}`}
          max={progress.span}
          thick
          value={progress.into}
        />
        <S.LevelLine $dark={dark}>
          <span>
            <strong>{xp(level.xp)}</strong> in all
          </span>
          <span>
            {count(progress.left)} XP to level {level.level + 1}
          </span>
        </S.LevelLine>
        {next && next.level > level.level + 1 && (
          <S.LevelNote $dark={dark}>
            Next title: {next.title} at level {next.level}
          </S.LevelNote>
        )}
        {next && next.level === level.level + 1 && (
          <S.LevelNote $dark={dark}>
            Level {next.level} brings the title {next.title}
          </S.LevelNote>
        )}
        {children}
      </S.LevelBody>
    </S.Level>
  );
};

export default LevelCard;
