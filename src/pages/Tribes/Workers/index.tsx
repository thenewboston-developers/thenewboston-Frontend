import {Hammer, Map} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, label} from '../common';

import Craft from './Craft';
import Gather from './Gather';
import {buildingCounts} from './model';
import Queue from './Queue';
import * as S from './Styles';

export {default as WorkerQueue} from './Queue';

// Why work cannot be queued, for someone who can see the page but not play on it
const closedReason = ({canPlay, now, state, tribe}: TribesPanelProps) => {
  if (canPlay) return null;
  if (!state.viewer) return 'Sign in to queue work.';
  if (state.tournament.status === 'finished') return 'This tournament is over. Work can no longer be queued.';
  if (now >= Date.parse(state.tournament.ends_at))
    return 'The final battle cutoff has passed. Work can no longer be queued.';
  if (!tribe) return 'Join a country to gather, craft and build.';
  return 'Work cannot be queued right now.';
};

// The Production tab: the viewer's own work queue, the two forms that fill it by hand, and a pointer to the buildings
// that produce without anyone working them
const Workers = (props: TribesPanelProps) => {
  const {canPlay, go, state, tribe} = props;
  const buildings = buildingCounts(state, tribe);
  const closed = closedReason(props);

  return (
    <S.Stack>
      {closed && (
        <S.Banner $tone="neutral" role="status">
          <div>{closed}</div>
          {!tribe && state.viewer && (
            <S.Button $size="small" onClick={() => go?.('rosters')} type="button">
              View countries
            </S.Button>
          )}
        </S.Banner>
      )}
      {tribe && <Queue {...props} />}
      {canPlay && (
        <S.Composer>
          <Gather {...props} />
          <Craft {...props} />
        </S.Composer>
      )}
      {tribe && (
        <S.Card>
          <S.BuildingsCard>
            <div>
              <S.Eyebrow>
                <Hammer size={14} /> Buildings
              </S.Eyebrow>
              <h2>Production that runs on its own</h2>
              <S.Muted>
                Farms, docks, mines and camps keep producing without you. Each holds what it makes and stops when it is
                full, until someone collects it into the warehouse or the food store. Collect on the world map, or from
                the warehouse and the food store. Buildings are placed and upgraded on the world map.
              </S.Muted>
            </div>
            <S.Button onClick={() => go?.('world')} type="button">
              <Map size={16} />
              Open world map
            </S.Button>
          </S.BuildingsCard>
          {buildings.length > 0 && (
            <S.Buildings aria-label="Buildings your country has">
              {buildings.map((entry) => (
                <S.Building key={entry.item}>
                  <ItemIcon item={entry.item} size={26} />
                  {label(entry.item)}
                  <span>×{count(entry.count)}</span>
                </S.Building>
              ))}
            </S.Buildings>
          )}
        </S.Card>
      )}
    </S.Stack>
  );
};

export default Workers;
