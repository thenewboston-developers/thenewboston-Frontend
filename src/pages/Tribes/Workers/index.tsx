import {Hammer, Map} from 'lucide-react';

import autonomousProduction from 'assets/tribes-guide/autonomous-production.webp';
import {TribesPanelProps} from 'types/tribes';

import useBlockerTracking from '../useBlockerTracking';

import Craft from './Craft';
import Gather from './Gather';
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

// The Work tab: the viewer's own work queue, the two forms that fill it by hand, and a pointer to the buildings
// that produce without anyone working them
const Workers = (props: TribesPanelProps) => {
  const {canPlay, go, now, state, tribe} = props;
  const closed = closedReason(props);
  const remedy = useBlockerTracking({
    action: 'queue_job',
    conditions: {permission_denied: !canPlay && (!state.viewer || !tribe)},
    screen: 'work',
    scope: state.viewer?.id,
    tournamentId: state.tournament.id,
    visible: state.tournament.status !== 'finished' && now < Date.parse(state.tournament.ends_at),
  });

  const handleCountries = () => {
    remedy('permission_denied', 'join_country');
    go?.('rosters');
  };

  return (
    <S.Stack>
      {closed && (
        <S.Banner $tone="neutral" role="status">
          <div>{closed}</div>
          {!tribe && state.viewer && (
            <S.Button $size="small" onClick={handleCountries} type="button">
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
              <h2>Work that runs on its own</h2>
              <S.Muted>
                Farms, docks, mines and camps keep producing without you. Each holds what it makes and stops when it is
                full, until someone collects it into the warehouse or the food store. Collect on the world map, or from
                the warehouse and the food store. Buildings are placed and upgraded on the world map.
              </S.Muted>
              <S.BuildingsAction>
                <S.Button onClick={() => go?.('world')} type="button">
                  <Map size={16} />
                  Open world map
                </S.Button>
              </S.BuildingsAction>
            </div>
            <S.BuildingsVisual>
              <img
                alt="Harvested wheat and full grain sacks wait beside a timber farm and golden wheat field."
                decoding="async"
                height={600}
                loading="lazy"
                src={autonomousProduction}
                width={900}
              />
              <figcaption>
                <S.BuildingsSteps>
                  <li>Build once</li>
                  <li>Produce while away</li>
                  <li>Collect goods</li>
                </S.BuildingsSteps>
                <p>Your queue stays free. Production pauses when full.</p>
              </figcaption>
            </S.BuildingsVisual>
          </S.BuildingsCard>
        </S.Card>
      )}
    </S.Stack>
  );
};

export default Workers;
