import * as S from './Styles';

// The emblem of a level. A large one names what the number is; a small one leaves that to its label.
const LevelBadge = ({dark, level, size = 56}: {dark?: boolean; level: number; size?: number}) => (
  <S.Emblem $dark={dark} $size={size} aria-label={`Level ${level}`} role="img">
    {size >= 52 && <small aria-hidden>Level</small>}
    <span aria-hidden>{level}</span>
  </S.Emblem>
);

export default LevelBadge;
