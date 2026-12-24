import {useCallback, useEffect, useRef, useState} from 'react';
import {useSelector} from 'react-redux';

import {getCometlineToday, recordFlight} from 'api/cometline';
import {ToastType} from 'enums';
import {useIsAuthenticated} from 'hooks';
import {getSelf} from 'selectors/state';
import {CometlineHangar, CometlineToday} from 'types/cometline';
import {createClientId} from 'utils/directMessages';
import {isCancellationError} from 'utils/errors';
import {displayToast} from 'utils/toasts';

import {Landing} from './game/Game';
import {dropFlight, getGuestBest, getPendingFlights, keepFlight, PendingFlight} from './storage';

export interface Outcome {
  message?: string;
  paid?: number;
  state: 'failed' | 'guest' | 'refused' | 'saved' | 'saving';
}

const RETRY_MS = 15000;

// The server looked at the flight and said no, so sending it again would not help
const getRefusal = (error: any): string | null => {
  const {data, status} = error?.response ?? {};
  if (status !== 400 && status !== 409) return null;
  const detail = Array.isArray(data) ? data[0] : data?.detail;
  return typeof detail === 'string' ? detail : 'This flight could not be added.';
};

/** Today's sky and everything around it, and the way finished flights reach the server. */
const useCometline = () => {
  const [failed, setFailed] = useState(false);
  const [guestBest, setGuestBest] = useState<PendingFlight | null>(null);
  const [today, setToday] = useState<CometlineToday | null>(null);
  const isAuthenticated = useIsAuthenticated();
  const isSending = useRef(false);
  const selfId = useSelector(getSelf).id;
  const member = isAuthenticated && selfId ? selfId : null;

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const next = await getCometlineToday(signal);
      setFailed(false);
      setGuestBest(getGuestBest(next.sky.date));
      setToday(next);
    } catch (error) {
      if (!isCancellationError(error)) setFailed(true);
    }
  }, []);

  /** Send the flights the server still has to hear about, one after another. */
  const sendPending = useCallback(async () => {
    if (member === null || isSending.current) return;
    isSending.current = true;
    const [flight, ...rest] = getPendingFlights().filter(({user}) => user === null || user === member);
    let isDone = !flight;
    if (flight) {
      try {
        const {request_id: requestId, sky, taps} = flight;
        const landing = await recordFlight({request_id: requestId, sky, taps});
        setToday(landing.today);
        const paid = landing.coins_paid ? ` and ${landing.coins_paid} TNB is in your wallet` : '';
        displayToast(`Your flight of ${landing.score.toLocaleString()} points is saved${paid}.`, ToastType.SUCCESS);
        isDone = true;
      } catch (error) {
        isDone = !!getRefusal(error);
      }
      if (isDone) {
        dropFlight(flight.request_id);
        setGuestBest(null);
      }
    }
    isSending.current = false;
    if (isDone && rest.length) await sendPending();
  }, [member]);

  // Signing in or out changes whose day this is
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(sendPending);
    return () => controller.abort();
  }, [load, sendPending]);

  useEffect(() => {
    const retry = window.setInterval(() => {
      if (!document.hidden && getPendingFlights().length) sendPending();
    }, RETRY_MS);
    return () => window.clearInterval(retry);
  }, [sendPending]);

  const land = useCallback(
    async (landing: Landing, sky: string): Promise<Outcome> => {
      const flight: PendingFlight = {
        coins: landing.coins,
        request_id: createClientId(),
        score: landing.score,
        sky,
        stars: landing.stars,
        taps: landing.taps,
        user: member,
      };
      if (member === null) {
        keepFlight(flight);
        setGuestBest(getGuestBest(sky));
        return {state: 'guest'};
      }
      try {
        const answer = await recordFlight({request_id: flight.request_id, sky, taps: flight.taps});
        setToday(answer.today);
        return {paid: answer.coins_paid, state: 'saved'};
      } catch (error) {
        const message = getRefusal(error);
        if (message) {
          load();
          return {message, state: 'refused'};
        }
        keepFlight(flight);
        return {message: 'We could not save this flight yet. It will be sent again.', state: 'failed'};
      }
    },
    [load, member],
  );

  const setHangar = useCallback((hangar: CometlineHangar) => {
    setToday((current) => current && {...current, hangar});
  }, []);

  return {failed, guestBest, isAuthenticated: member !== null, land, load, setHangar, today};
};

export default useCometline;
