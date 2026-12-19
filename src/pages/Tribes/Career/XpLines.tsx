import {TribesCareerSource} from 'types/tribes';

import {xp, xpLines} from './model';
import * as S from './Styles';

// What a tournament's XP was earned for, one source a line, with the sum below
const XpLines = ({
  dark,
  sources,
  totalLabel = 'Total',
}: {
  dark?: boolean;
  sources: Partial<Record<TribesCareerSource | 'total', number>>;
  totalLabel?: string;
}) => {
  const lines = xpLines(sources);
  return (
    <S.Lines $dark={dark}>
      {lines.map((line) => (
        <div key={line.key}>
          <dt>{line.label}</dt>
          <dd>{xp(line.value)}</dd>
        </div>
      ))}
      <S.LinesTotal $dark={dark}>
        <dt>{totalLabel}</dt>
        <dd>{xp(sources.total)}</dd>
      </S.LinesTotal>
    </S.Lines>
  );
};

export default XpLines;
