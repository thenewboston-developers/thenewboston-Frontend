import {useEffect, useRef, useState} from 'react';

import {getGameInvite, getInviteError, respondToGameInvite} from 'api/gameInvites';
import {GameInvite} from 'types/gameInvites';
import {isNotFoundError} from 'utils/errors';

// Only the host waiting for a friend needs to check whether the game has started.
const POLL_MS = 5000;

const useGameInvite = (token: string) => {
  const [actionError, setActionError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [invite, setInvite] = useState<GameInvite | null>(null);
  const [missing, setMissing] = useState(false);
  const action = useRef<AbortController | null>(null);
  const closed = !!invite && invite.status !== 'pending';

  useEffect(() => () => action.current?.abort(), []);

  useEffect(() => {
    if (busy || closed || missing) return;
    const controller = new AbortController();
    const {signal} = controller;
    let timer: number;
    let reading = false;
    const read = async () => {
      if (reading || document.hidden) return;
      reading = true;
      window.clearTimeout(timer);
      try {
        const data = await getGameInvite(token, signal);
        if (signal.aborted) return;
        setFailed(false);
        setInvite(data);
        if (data.status === 'pending') {
          const remaining = Date.parse(data.expires_at) - Date.now();
          timer = window.setTimeout(read, data.is_host ? POLL_MS : Math.max(POLL_MS, remaining + 100));
        }
      } catch (error) {
        if (signal.aborted) return;
        if (isNotFoundError(error)) {
          setMissing(true);
        } else {
          setFailed(true);
          timer = window.setTimeout(read, POLL_MS * 2);
        }
      } finally {
        reading = false;
      }
    };

    read();
    document.addEventListener('visibilitychange', read);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', read);
    };
  }, [attempt, busy, closed, missing, token]);

  const respond = async () => {
    if (!invite || action.current || closed) return;
    const controller = new AbortController();
    action.current = controller;
    setBusy(true);
    setActionError('');
    try {
      const data = await respondToGameInvite(token, invite.is_host ? 'cancel' : 'accept', controller.signal);
      if (!controller.signal.aborted) setInvite(data);
    } catch (error) {
      if (!controller.signal.aborted) setActionError(getInviteError(error));
    } finally {
      action.current = null;
      // Restart the read after a failed action. A friend may have taken the seat while this page was open.
      if (!controller.signal.aborted) setBusy(false);
    }
  };

  return {actionError, busy, failed, invite, missing, respond, retry: () => setAttempt((current) => current + 1)};
};

export default useGameInvite;
