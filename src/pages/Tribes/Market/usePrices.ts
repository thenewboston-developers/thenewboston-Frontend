// The market's price board, read again whenever a listing changes: every trade changes one, and the game's snapshot is
// read every few seconds. The board that was read last stays up while a newer one is on its way.

import {useEffect, useState} from 'react';

import {getTribesPrices} from 'api/tribes';
import {TribesPriceBoard, TribesState} from 'types/tribes';
import {isCancellationError} from 'utils/errors';

export interface Prices {
  // Null until the first board arrives
  board: TribesPriceBoard | null;
  failed: boolean;
  onRetry: () => void;
}

const usePrices = (state: TribesState): Prices => {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [read, setRead] = useState<{board: TribesPriceBoard; tournamentId: number} | null>(null);
  // Every listing that is open and how much it has left: a trade always changes this
  const listings = state.listings.map((listing) => `${listing.id}:${listing.quantity}`).join(',');
  const tournamentId = state.tournament.id;
  const board = read?.tournamentId === tournamentId ? read.board : null;

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const next = await getTribesPrices(tournamentId, controller.signal);
        if (controller.signal.aborted) return;
        setRead({board: next, tournamentId});
        setFailed(false);
      } catch (failure) {
        if (!isCancellationError(failure) && !controller.signal.aborted) setFailed(true);
      }
    };
    load();
    return () => controller.abort();
  }, [attempt, listings, tournamentId]);

  return {board, failed: failed && !board, onRetry: () => setAttempt((value) => value + 1)};
};

export default usePrices;
