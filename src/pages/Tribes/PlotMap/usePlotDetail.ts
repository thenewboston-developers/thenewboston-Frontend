// Reads one plot for the plot map, and reads it again when something there changes. The plot on screen stays while its
// next version loads, so the map neither blinks nor loses what is selected on it.

import {Dispatch, SetStateAction, useCallback, useEffect, useRef, useState} from 'react';

import {getTribesPlot} from 'api/tribes';
import {TribesFlight, TribesJob, TribesPlot, TribesPlotDetail, TribesState, TribesUnit} from 'types/tribes';

import {errorMessage} from '../useTribes';

// How often the open plot is read again when the snapshot shows no change there. Goods pile up in its buildings, and
// other countries' sites finish, without a sign in the snapshot.
const REFRESH = 60000;

// What the snapshot says about one plot: its owner and claim, what stands on it, the country's work there and the
// weapons deployed on it. Between snapshots that agree on all of this, only time changes the plot's detail.
export const plotSignature = (
  plotId: number | null,
  plots: TribesPlot[],
  jobs: TribesJob[],
  units: TribesUnit[],
  attacks: TribesFlight[] = [],
) => {
  const plot = plots.find((entry) => entry.id === plotId);
  return JSON.stringify([
    plot ? [plot.tribe_id, plot.claim?.id ?? null, plot.buildings] : null,
    jobs.filter((job) => job.plot_id === plotId).map((job) => [job.id, job.status, job.end_at]),
    units
      .filter((unit) => unit.plot_id === plotId)
      .map((unit) => [
        unit.id,
        unit.x,
        unit.y,
        unit.health,
        unit.max_health,
        unit.armed,
        unit.targeted,
        unit.recovery_job_id,
        unit.listing_id,
      ]),
    attacks
      .filter((attack) => attack.target_plot_id === plotId)
      .map((attack) => [attack.id, attack.status, attack.forecast, attack.result]),
  ]);
};

export const usePlotDetail = ({
  onRead,
  onStart,
  plotId,
  state,
}: {
  // A reading arrived, before the page draws it
  onRead?: (detail: TribesPlotDetail) => void;
  // A reading is about to be asked for
  onStart?: () => void;
  // The plot to read. Null, or a plot this world does not have, is never asked for.
  plotId: number | null;
  state: TribesState;
}): {
  // The last plot read, which may still be the one that was open before
  detail: TribesPlotDetail | null;
  error: string;
  loading: boolean;
  reload: () => void;
  setDetail: Dispatch<SetStateAction<TribesPlotDetail | null>>;
} => {
  const {viewer} = state;
  const tournamentId = state.tournament.id;
  const scope = `${tournamentId}:${viewer?.id}:${viewer?.tribe_id}:${viewer?.is_participant}:${viewer?.has_asset_access}`;
  const [attempt, setAttempt] = useState(0);
  const [detail, setDetail] = useState<TribesPlotDetail | null>(null);
  const [detailScope, setDetailScope] = useState(scope);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  // The latest callbacks, so that a new one never starts a reading by itself
  const callbacks = useRef({onRead, onStart});
  callbacks.current = {onRead, onStart};
  const known = state.plots.some((entry) => entry.id === plotId);
  // A new minute reads the open plot again
  const minute = Math.floor(Date.parse(state.server_time) / REFRESH);
  const pending = useRef<{controller: AbortController; started: number} | null>(null);
  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  const signature = plotSignature(plotId, state.plots, state.jobs, state.units, state.attacks);

  // A plot can include private supplies and orders. Never keep them on screen across an access change.
  if (detailScope !== scope) {
    setDetailScope(scope);
    setDetail(null);
  }

  // A new selection, permission change, game update or explicit retry supersedes the previous request.
  // A minute tick alone can let it finish.
  useEffect(
    () => () => {
      pending.current?.controller.abort();
      pending.current = null;
    },
    [attempt, known, plotId, scope, signature],
  );

  // Read the plot when it is opened, after an action here changes it, when the snapshot shows a change there, and
  // once a minute
  useEffect(() => {
    if (plotId === null || !known) {
      setLoading(false);
      return;
    }
    // Keep the next regular refresh available for a stalled connection.
    if (pending.current && performance.now() - pending.current.started < REFRESH) return;
    pending.current?.controller.abort();
    const controller = new AbortController();
    pending.current = {controller, started: performance.now()};
    callbacks.current.onStart?.();
    setLoading(true);
    setError('');
    getTribesPlot(tournamentId, plotId, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setDetail(result);
        callbacks.current.onRead?.(result);
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(errorMessage(failure));
      })
      .finally(() => {
        if (controller.signal.aborted) return;
        pending.current = null;
        setLoading(false);
      });
  }, [attempt, known, minute, plotId, scope, signature, tournamentId]);

  return {detail, error, loading, reload, setDetail};
};
