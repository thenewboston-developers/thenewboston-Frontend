// The public log of the market: its newest page, read again whenever a listing changes (every trade changes one, and
// the game's snapshot is read every few seconds), and older pages when the player asks for them.

import {useEffect, useRef, useState} from 'react';

import {getTribesTrades} from 'api/tribes';
import {TribesState, TribesTrade, TribesTradesPage} from 'types/tribes';
import {isCancellationError} from 'utils/errors';

import {useAlert} from '../notices';

interface Log {
  // Where the next older page starts, or null once the oldest trade is shown
  before: number | null;
  count: number;
  rows: TribesTrade[];
  tournamentId: number;
  volume: number;
}

export interface TradeLog {
  canLoadOlder: boolean;
  count: number | null;
  failed: boolean;
  loadingOlder: boolean;
  onLoadOlder: () => void;
  onRetry: () => void;
  rows: TribesTrade[] | null;
  volume: number;
}

// The newest page laid over what is shown already. A newest page that does not reach back to the trades already shown
// would leave a gap, so the log starts again from it.
export const mergeNewest = (current: Log | null, page: TribesTradesPage, tournamentId: number): Log => {
  const fresh = {before: page.next_before, count: page.count, rows: page.results, tournamentId, volume: page.volume};
  if (!current?.rows.length || current.tournamentId !== tournamentId || !page.results.length) return fresh;
  const pageOldest = page.results[page.results.length - 1].id;
  if (page.next_before !== null && pageOldest > current.rows[0].id) return fresh;
  const ids = new Set(page.results.map((trade) => trade.id));
  const rows = [...page.results, ...current.rows.filter((trade) => !ids.has(trade.id))];
  const currentOldest = current.rows[current.rows.length - 1].id;
  return {
    before: pageOldest <= currentOldest ? page.next_before : current.before,
    count: page.count,
    rows,
    tournamentId,
    volume: page.volume,
  };
};

const useTradeLog = (state: TribesState): TradeLog => {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [log, setLog] = useState<Log | null>(null);
  const alert = useAlert();
  // Every listing that is open and how much it has left: a trade always changes this
  const listings = state.listings.map((listing) => `${listing.id}:${listing.quantity}`).join(',');
  const older = useRef<AbortController | null>(null);
  const tournamentId = state.tournament.id;
  const shown = log?.tournamentId === tournamentId ? log : null;

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const page = await getTribesTrades(tournamentId, undefined, controller.signal);
        if (controller.signal.aborted) return;
        setLog((current) => mergeNewest(current, page, tournamentId));
        setFailed(false);
      } catch (failure) {
        if (!isCancellationError(failure) && !controller.signal.aborted) setFailed(true);
      }
    };
    load();
    return () => controller.abort();
  }, [attempt, listings, tournamentId]);

  // Older pages belong to the tournament they were asked for
  useEffect(
    () => () => {
      older.current?.abort();
      older.current = null;
      setLoadingOlder(false);
    },
    [tournamentId],
  );

  const handleLoadOlder = async () => {
    if (!shown || shown.before === null || older.current) return;
    const controller = new AbortController();
    older.current = controller;
    setLoadingOlder(true);
    try {
      const page = await getTribesTrades(tournamentId, shown.before, controller.signal);
      if (controller.signal.aborted) return;
      setLog((current) => {
        if (!current || current.tournamentId !== tournamentId) return current;
        const ids = new Set(current.rows.map((trade) => trade.id));
        return {
          ...current,
          before: page.next_before,
          count: page.count,
          rows: [...current.rows, ...page.results.filter((trade) => !ids.has(trade.id))],
          volume: page.volume,
        };
      });
    } catch (failure) {
      if (!isCancellationError(failure) && !controller.signal.aborted)
        alert('Older trades could not be loaded. Please try again.');
    } finally {
      if (older.current === controller) {
        older.current = null;
        setLoadingOlder(false);
      }
    }
  };

  return {
    canLoadOlder: !!shown && shown.before !== null,
    count: shown ? shown.count : null,
    failed: failed && !shown,
    loadingOlder,
    onLoadOlder: handleLoadOlder,
    onRetry: () => setAttempt((value) => value + 1),
    rows: shown ? shown.rows : null,
    volume: shown?.volume ?? 0,
  };
};

export default useTradeLog;
