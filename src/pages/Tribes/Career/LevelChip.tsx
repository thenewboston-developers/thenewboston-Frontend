import * as S from './Styles';

// A player's career level beside their name. Nothing is shown for a server that sends no level.
const LevelChip = ({level, title}: {level?: number | null; title?: string}) =>
  level ? (
    <S.Chip title={title ?? `Career level ${level}`}>
      <span aria-hidden>Lv {level}</span>
      <span className="sr-only">Level {level}</span>
    </S.Chip>
  ) : null;

export default LevelChip;
