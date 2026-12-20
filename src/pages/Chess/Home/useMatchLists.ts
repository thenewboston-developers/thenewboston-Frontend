import {useEffect, useState} from 'react';

import {getChessMatches} from 'api/chess';
import {ChessMatch} from 'types/chess';

import {getErrorMessage} from '../utils';

// A player can receive more invitations than fit on a single page.
const loadUnfinished = async (signal: AbortSignal) => {
  const matches = new Map<number, ChessMatch>();
  let page = 1;
  while (!signal.aborted) {
    // eslint-disable-next-line no-await-in-loop
    const response = await getChessMatches({mine: 'true', page, page_size: 50, status: 'pending,active'}, signal);
    response.results.forEach((match) => matches.set(match.id, match));
    if (!response.next) break;
    page += 1;
  }
  return Array.from(matches.values());
};

const useMatchLists = (includeMine: boolean) => {
  const [error, setError] = useState('');
  const [history, setHistory] = useState<ChessMatch[]>([]);
  const [live, setLive] = useState<ChessMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [mine, setMine] = useState<ChessMatch[]>([]);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const {signal} = controller;
    let timer: ReturnType<typeof setTimeout>;
    const load = async () => {
      try {
        const [watch, unfinished, recent] = await Promise.all([
          getChessMatches({mine: 'exclude', page_size: 10, status: 'active'}, signal),
          includeMine ? loadUnfinished(signal) : [],
          includeMine ? getChessMatches({mine: 'true', page_size: 10, status: 'finished'}, signal) : null,
        ]);
        if (signal.aborted) return;
        setLive(watch.results);
        setMine(unfinished);
        setHistory(recent?.results ?? []);
        setError('');
      } catch (loadError) {
        if (!signal.aborted) setError(getErrorMessage(loadError));
      } finally {
        if (!signal.aborted) {
          setLoading(false);
          timer = setTimeout(load, document.hidden ? 30000 : 10000);
        }
      }
    };
    load();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [includeMine, retryKey]);

  return {
    active: includeMine ? mine.filter((match) => match.status === 'active') : [],
    challenges: includeMine ? mine.filter((match) => match.status === 'pending') : [],
    error,
    history: includeMine ? history : [],
    live,
    loading,
    retry: () => setRetryKey((key) => key + 1),
  };
};

export default useMatchLists;
