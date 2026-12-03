import {useEffect, useState} from 'react';

import {checkTribesTransfer} from 'api/tribes';
import {TribesActionData, TribesTransferCheck} from 'types/tribes';

// How long the move form waits after the player stops changing a move before it asks the server
export const CHECK_DELAY = 350;

export type TransferCheck =
  | {answer: TribesTransferCheck; state: 'answered'}
  | {state: 'checking'}
  // The server could not be asked, so the move is sent unchecked and the server still refuses what does not fit
  | {state: 'failed'};

// Asks the server whether a move would go through, a moment after the player stops changing it. Only an answer about
// the move as it stands is returned, so a slow answer about an earlier amount never shows. Null while there is nothing
// to ask.
export const useTransferCheck = (payload: TribesActionData | null): TransferCheck | null => {
  const [answer, setAnswer] = useState<{key: string; result: TribesTransferCheck | null} | null>(null);
  const key = payload ? JSON.stringify(payload) : null;

  useEffect(() => {
    if (!key) return undefined;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      const result = await checkTribesTransfer(JSON.parse(key), controller.signal).catch(() => null);
      if (controller.signal.aborted) return;
      // A server without the check answers with something else, which counts as not being able to ask
      setAnswer({key, result: typeof result?.ok === 'boolean' ? result : null});
    }, CHECK_DELAY);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
      // The same move asked for again later gets a fresh answer, never one from before
      setAnswer(null);
    };
  }, [key]);

  if (!key) return null;
  if (answer?.key !== key) return {state: 'checking'};
  return answer.result ? {answer: answer.result, state: 'answered'} : {state: 'failed'};
};
