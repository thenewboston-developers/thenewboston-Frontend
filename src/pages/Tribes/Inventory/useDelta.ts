import {useEffect, useRef, useState} from 'react';

// Notes every change in a count for a moment, whether the player moved the goods or their work just delivered them
export const useDelta = (value: number) => {
  const [delta, setDelta] = useState<{amount: number; id: number} | null>(null);
  const previous = useRef(value);
  const sequence = useRef(0);

  useEffect(() => {
    const amount = value - previous.current;
    previous.current = value;
    if (!amount) return undefined;
    sequence.current += 1;
    setDelta({amount, id: sequence.current});
    const timer = window.setTimeout(() => setDelta(null), 1800);
    return () => window.clearTimeout(timer);
  }, [value]);

  return delta;
};
