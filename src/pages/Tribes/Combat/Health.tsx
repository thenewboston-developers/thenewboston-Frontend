import {TribesHealth} from 'types/tribes';

import {count} from '../common';
import * as S from '../Styles';

const Health = ({
  compact = false,
  down = 'Knocked out',
  entity,
  name,
}: {
  compact?: boolean;
  // What the target is once its health is gone. A capital has fallen, and anything else is knocked out.
  down?: string;
  entity: TribesHealth;
  name: string;
}) => {
  const {health, max_health: maximum} = entity;
  if (health == null || maximum == null || maximum <= 0) return null;
  return (
    <div style={{minWidth: compact ? 64 : undefined, width: compact ? 94 : '100%'}}>
      <S.ProgressTrack
        aria-label={`${name} health`}
        aria-valuemax={maximum}
        aria-valuemin={0}
        aria-valuenow={health}
        role="progressbar"
      >
        <S.ProgressFill
          $active={health > 0}
          style={{animation: 'none', width: `${Math.max(0, Math.min(1, health / maximum)) * 100}%`}}
        />
      </S.ProgressTrack>
      <small>
        {count(health)} / {count(maximum)} health{health === 0 ? ` · ${down}` : ''}
      </small>
    </div>
  );
};

export default Health;
