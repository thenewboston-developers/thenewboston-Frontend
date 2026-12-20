import {useEffect, useState} from 'react';

import * as S from './MatchStyles';
import {formatClock} from './utils';

// Below this a clock turns red
const LOW_MS = 30000;
// Below this it shows tenths of a second
const PRECISE_MS = 11000;

/** The time left until a moment that is known to this device's own clock. */
export const useTimeLeft = (deadline: number | null, fallback = 0): number => {
  const [now, setNow] = useState(Date.now);
  const left = deadline === null ? fallback : Math.max(0, deadline - now);
  const precise = deadline !== null && left < PRECISE_MS;

  useEffect(() => {
    if (deadline === null) return undefined;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), precise ? 100 : 250);
    return () => clearInterval(timer);
  }, [deadline, precise]);

  return left;
};

export const Countdown = ({deadline}: {deadline: number}) => <>{formatClock(useTimeLeft(deadline))}</>;

interface Props {
  // When the running clock reaches zero, or null while it is stopped
  deadline: number | null;
  label: string;
  // What the clock shows while it is stopped
  remaining: number;
}

// Only the running clock repaints between server updates
const Clock = ({deadline, label, remaining}: Props) => {
  const left = useTimeLeft(deadline, remaining);
  const running = deadline !== null;
  return (
    <S.Clock
      $active={running}
      $low={left < LOW_MS}
      aria-label={label}
      data-flagging={running && left < PRECISE_MS - 1000}
      role="timer"
    >
      {formatClock(left)}
    </S.Clock>
  );
};

export default Clock;
