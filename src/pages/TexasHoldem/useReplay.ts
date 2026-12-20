import {useCallback, useEffect, useMemo, useState} from 'react';

import {buildView, openingStep, stepCount, stepDelay} from './replay';
import {prefersReducedMotion} from './theme';
import {Hand} from './types';

interface Options {
  computer: boolean;
  fast: boolean;
  hand: Hand;
  // Changes with every new hand at a table
  handKey: string;
  viewer: number;
}

interface Progress {
  cursor: number;
  // The hand was shown from its first card, so the deal is animated
  dealt: boolean;
  key: string;
}

/**
 * Plays a hand out one step at a time. The server answers a move with everything that followed it, such as three
 * computer players acting and the flop. Showing all of that at once is hard to follow, so each step gets its moment.
 */
const useReplay = ({computer, fast, hand, handKey, viewer}: Options) => {
  const [instant] = useState(prefersReducedMotion);
  const total = stepCount(hand);
  const [progress, setProgress] = useState<Progress>(() => {
    const cursor = instant ? total : openingStep(hand);
    return {cursor, dealt: cursor === 0 && total > 0, key: handKey};
  });

  let current = progress;
  if (progress.key !== handKey) {
    // A new hand always starts from the deal
    current = {cursor: instant ? total : 0, dealt: !instant && total > 0, key: handKey};
    setProgress(current);
  }
  // With motion turned off the table always shows the latest state
  const cursor = instant ? total : Math.min(current.cursor, total);
  const view = useMemo(() => buildView(hand, cursor, viewer), [cursor, hand, viewer]);
  const watching = view.seats[viewer]?.folded ?? false;

  useEffect(() => {
    if (cursor >= total) return undefined;
    const seed = Array.from(handKey).reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
    const timer = setTimeout(
      () => setProgress((old) => (old.key === handKey ? {...old, cursor: cursor + 1} : old)),
      stepDelay(hand, cursor, {computer, fast, seed, viewer, watching}),
    );
    return () => clearTimeout(timer);
    // The delay belongs to the step, not to each new copy of the hand that polling brings
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [computer, cursor, fast, handKey, total, viewer, watching]);

  const skip = useCallback(
    () => setProgress((old) => (old.key === handKey ? {...old, cursor: Number.MAX_SAFE_INTEGER} : old)),
    [handKey],
  );

  return {dealt: current.dealt, remaining: total - cursor, skip, step: cursor, view};
};

export default useReplay;
