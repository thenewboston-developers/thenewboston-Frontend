import {TribesPanelProps} from 'types/tribes';

import Research from '../Research';
import useBlockerTracking from '../useBlockerTracking';

import Buildings from './Buildings';
import Construction from './Construction';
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
  if (now >= Date.parse(state.tournament.ends_at)) return 'The tournament has ended. Work can no longer be queued.';
  if (!tribe) return 'Join a country to gather, craft and build.';
  return 'Work cannot be queued right now.';
};

// The Work tab: the viewer's own work queue, the two forms that fill it by hand, and what the country's buildings
// make without anyone working them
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
      {tribe && <Construction go={go} now={now} state={state} />}
      {tribe && <Research {...props} canPlay={canPlay && state.viewer?.has_asset_access !== false} />}
      {canPlay && (
        <S.Composer>
          <Gather {...props} />
          <Craft {...props} />
        </S.Composer>
      )}
      {tribe && <Buildings go={go} state={state} tribe={tribe} />}
    </S.Stack>
  );
};

export default Workers;
