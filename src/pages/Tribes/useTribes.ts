import {startTransition, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import axios from 'axios';

import {
  getTribesState,
  markTribesMessagesRead,
  performTribesAction,
  uploadTribeEmblem,
  uploadTribesMessageImage,
} from 'api/tribes';
import {TribesActionData, TribesMessage, TribesMessageImage, TribesState} from 'types/tribes';
import {isCancellationError} from 'utils/errors';
import {extractErrorMessage} from 'utils/forms';
import {captureGameplayEvent, createGameplayStateTracker, getGameplayFailureReason} from 'utils/gameplayAnalytics';

// How often the game state is read while a tournament is open
const POLL = 15000;

type Mutation = {generation: number; refreshRequested: boolean; requestId: string};

// A new namespace deliberately excludes receipts saved by the retired game model.
const pendingKey = (userId: number, tournamentId: number) => `tribes:tournaments:pending:${userId}:${tournamentId}`;
// Structured receipts are limited to market orders, uploaded image IDs, selected attack weapon IDs, and the tiles,
// moves, jobs and buildings of an order for several things.
const isOrder = (field: unknown) =>
  Array.isArray(field) &&
  field.every(
    (line) =>
      line &&
      typeof line === 'object' &&
      !Array.isArray(line) &&
      Object.values(line).every((value) => Number.isSafeInteger(value)),
  );
// A message lists the pictures uploaded for it by their ids, and other actions list what they name the same way
const isIdList = (field: unknown) =>
  Array.isArray(field) && field.length > 0 && field.every((id) => Number.isSafeInteger(id) && id > 0);

// The one list of different ids each of these actions names what it is about by
const ID_LISTS: Record<string, string> = {
  cancel_builds: 'job_ids',
  demolish_buildings: 'building_ids',
  launch_attack: 'unit_ids',
};
// The one list of lines of numbers each of these actions carries
const LINES: Record<string, string> = {move_units: 'moves', queue_builds: 'tiles'};

const readPending = (userId: number | null, tournamentId: number): TribesActionData | null => {
  if (!userId) return null;
  try {
    const value = JSON.parse(localStorage.getItem(pendingKey(userId, tournamentId)) || 'null');
    if (
      value &&
      !Array.isArray(value) &&
      typeof value === 'object' &&
      typeof value.action === 'string' &&
      value.action.length > 0 &&
      Number.isSafeInteger(value.tournament_id) &&
      value.tournament_id === tournamentId &&
      typeof value.request_id === 'string' &&
      /^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(value.request_id) &&
      Object.entries(value).every(
        ([key, field]) =>
          field === null ||
          typeof field === 'string' ||
          typeof field === 'number' ||
          (key === 'orders' && isOrder(field)) ||
          (key === 'image_ids' && isIdList(field)) ||
          (LINES[value.action] === key && isOrder(field) && (field as unknown[]).length > 0) ||
          (ID_LISTS[value.action] === key &&
            isIdList(field) &&
            new Set(field as number[]).size === (field as number[]).length),
      )
    )
      return value;
  } catch {
    // A malformed entry cannot be submitted as a payment request. New requests
    // still require a successful durable write before being sent to the API.
  }
  return null;
};

const removePending = (userId: number, tournamentId: number, payload: TribesActionData) => {
  try {
    if (readPending(userId, tournamentId)?.request_id === payload.request_id)
      localStorage.removeItem(pendingKey(userId, tournamentId));
  } catch {
    // Keeping a settled receipt is safe: replay returns the original action.
  }
};

export const errorMessage = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    if (data && typeof data === 'object') {
      const message =
        extractErrorMessage(data) ||
        extractErrorMessage(data.detail) ||
        Object.entries(data)
          .filter(([key]) => key !== 'code')
          .map(([, value]) => extractErrorMessage(value))
          .find(Boolean);
      if (message) return message;
    }
    if (error.response?.status === 401) return 'Your session expired. Sign in again to continue.';
    if (!error.response) return 'The connection was interrupted. Check your connection and try again.';
  }
  return 'We could not complete this request. Please try again.';
};

export const useTribes = (userId: number | null, tournamentId: number) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(Date.now());
  const [pending, setPending] = useState<TribesActionData | null>(() => readPending(userId, tournamentId));
  const [readError, setReadError] = useState('');
  const [readMessages, setReadMessages] = useState<{scope: string; cursors: Record<number, number>}>({
    scope: '',
    cursors: {},
  });
  const [state, setState] = useState<TribesState | null>(null);
  // True once an attempt at the pending action has ended without an answer (or it was left over from an earlier
  // visit). While the first attempt is still on its way there is nothing to warn about yet.
  const [unconfirmed, setUnconfirmed] = useState(() => !!readPending(userId, tournamentId));
  const scope = `${userId ?? 'anonymous'}:${tournamentId}`;
  const account = useRef(scope);
  const accountMatches = account.current === scope;
  const generation = useRef(0);
  const inflight = useRef<Mutation | null>(null);
  const notice = useRef<string | null>(null);
  const offset = useRef(0);
  const optimistic = useRef<{key: string; message: TribesMessage} | null>(null);
  const readSequence = useRef(0);
  const skipPollForRead = useRef<number | null>(null);
  const telemetry = useRef(createGameplayStateTracker('tribes'));
  // The pictures uploaded on this visit, by id: a message on its way is drawn with them before its receipt arrives
  const uploads = useRef(new Map<number, TribesMessageImage>());
  const messageScope = `${scope}:${state?.viewer?.tribe_id}:${state?.tournament.starts_at}`;
  const activeMessageScope = useRef(messageScope);
  activeMessageScope.current = messageScope;

  // GET, action receipts and emblem uploads all carry the full server snapshot, including the clock.
  const applySnapshot = useCallback(
    (snapshot: TribesState) => {
      if (snapshot.tournament.id !== tournamentId) return false;
      const serverTime = Date.parse(snapshot.server_time);
      offset.current = serverTime - Date.now();
      setNow(serverTime);
      setState(snapshot);
      setReadError('');
      setLoading(false);
      return true;
    },
    [tournamentId],
  );

  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      if (inflight.current?.generation === generation.current) {
        // A message or election result may have arrived after the server took the snapshot.
        inflight.current.refreshRequested = true;
        return;
      }
      const version = generation.current;
      readSequence.current += 1;
      const sequence = readSequence.current;
      skipPollForRead.current = sequence;
      try {
        const snapshot = await getTribesState(tournamentId, signal);
        if (version !== generation.current || sequence !== readSequence.current || signal?.aborted) return;
        if (!applySnapshot(snapshot)) return;
        // Seeing the exact send receipt in a poll proves delivery even if the POST response was lost.
        const saved = readPending(userId, tournamentId);
        if (
          userId &&
          saved?.action === 'message' &&
          snapshot.messages?.some((message) => message.user_id === userId && message.request_id === saved.request_id)
        ) {
          removePending(userId, tournamentId, saved);
          setPending(null);
          setUnconfirmed(false);
          setError('');
        }
      } catch (failure) {
        if (version === generation.current && sequence === readSequence.current && !isCancellationError(failure)) {
          setReadError(errorMessage(failure));
          setLoading(false);
        }
      } finally {
        if (skipPollForRead.current === sequence) skipPollForRead.current = null;
      }
    },
    [applySnapshot, tournamentId, userId],
  );

  const finishMutation = useCallback(
    (request: Mutation, receivedSnapshot: boolean) => {
      if (inflight.current === request) inflight.current = null;
      if (request.generation !== generation.current) return;
      setBusy(false);
      if (!receivedSnapshot || request.refreshRequested) refresh();
    },
    [refresh],
  );

  const markMessagesRead = useCallback(
    async (tribeId: number, messageId: number): Promise<void> => {
      if (!userId || account.current !== scope) return;
      const version = generation.current;
      const readingScope = activeMessageScope.current;
      readSequence.current += 1;
      const result = await markTribesMessagesRead(tournamentId, tribeId, messageId);
      if (version !== generation.current || account.current !== scope || activeMessageScope.current !== readingScope)
        return;
      // A poll begun before this acknowledgment must not put its old unread count back.
      readSequence.current += 1;
      setReadMessages((current) => {
        const cursors = current.scope === readingScope ? current.cursors : {};
        return {scope: readingScope, cursors: {...cursors, [tribeId]: Math.max(cursors[tribeId] ?? 0, messageId)}};
      });
      setState((current) => {
        if (!current) return current;
        // The country's own chat: its count is the one the answer carries for it
        if (tribeId === current.viewer?.tribe_id) {
          const chat = result.chat_unread;
          if (!chat || (current.chat_unread && current.chat_unread.latest_message_id > chat.latest_message_id))
            return current;
          return {...current, chat_unread: chat};
        }
        const updated = result.diplomacy_unread.find((entry) => entry.tribe_id === tribeId);
        if (!updated) return current;
        const previous = current.diplomacy_unread?.find((entry) => entry.tribe_id === tribeId);
        // Keep arrivals from a newer snapshot; the cursor below still suppresses acknowledged counts.
        if (previous && previous.latest_message_id > updated.latest_message_id) return current;
        return {
          ...current,
          diplomacy_unread: [
            ...(current.diplomacy_unread ?? []).filter((entry) => entry.tribe_id !== tribeId),
            updated,
          ],
        };
      });
    },
    [scope, tournamentId, userId],
  );

  const send = useCallback(
    async (payload: TribesActionData, retry = false): Promise<boolean> => {
      if (
        !userId ||
        account.current !== scope ||
        payload.tournament_id !== tournamentId ||
        inflight.current?.generation === generation.current
      ) {
        let reason = inflight.current ? 'request_in_flight' : 'state_unavailable';
        if (!userId) reason = 'authentication_required';
        captureGameplayEvent('game_action_blocked', 'tribes', {action: String(payload.action), reason});
        return false;
      }
      const version = generation.current;
      let receivedSnapshot = false;
      const request = {generation: version, refreshRequested: false, requestId: String(payload.request_id)};
      inflight.current = request;
      readSequence.current += 1; // Reads begun before a mutation must never overwrite its result.
      setBusy(true);
      setError('');
      setReadError('');
      setPending(payload);
      try {
        const saved = readPending(userId, tournamentId);
        if (saved && saved.request_id !== payload.request_id) {
          setPending(saved);
          setUnconfirmed(true);
          setError('An earlier action still needs a receipt. Retry it before starting another action.');
          captureGameplayEvent('game_action_blocked', 'tribes', {
            action: String(payload.action),
            reason: 'pending_receipt',
          });
          setBusy(false);
          inflight.current = null;
          return false;
        }
        localStorage.setItem(pendingKey(userId, tournamentId), JSON.stringify(payload));
      } catch {
        captureGameplayEvent('game_action_blocked', 'tribes', {
          action: String(payload.action),
          reason: 'storage_unavailable',
        });
        setError('Your browser cannot save a transaction receipt. Enable local storage before continuing.');
        setPending(null);
        setUnconfirmed(false);
        setBusy(false);
        inflight.current = null;
        return false;
      }
      captureGameplayEvent(retry ? 'game_action_retried' : 'game_action_requested', 'tribes', {
        action: String(payload.action),
        tournament_id: tournamentId,
        screen: window.location.pathname.split('/')[4] || 'home',
      });
      try {
        const snapshot = await performTribesAction(payload);
        removePending(userId, tournamentId, payload);
        if (version !== generation.current || account.current !== scope) return false;
        setPending(null);
        setUnconfirmed(false);
        if (retry) telemetry.current('game_recovery_state_changed', {recovery_state: 'recovered'});
        receivedSnapshot = applySnapshot(snapshot);
        notice.current = snapshot.notice ?? null;
        return true;
      } catch (failure) {
        // Authentication, throttling, and network/server failures cannot prove that
        // an earlier attempt failed. The Tribes-specific 403 marker confirms the
        // authenticated actor's receipt was checked before gameplay was rejected.
        const definitive =
          axios.isAxiosError(failure) &&
          ([400, 404, 409, 422].includes(failure.response?.status ?? 0) ||
            (failure.response?.status === 403 && failure.response?.data?.code === 'tribes_action_forbidden'));
        if (definitive) removePending(userId, tournamentId, payload);
        if (version === generation.current && account.current === scope) {
          captureGameplayEvent('game_action_failed', 'tribes', {
            action: String(payload.action),
            reason: getGameplayFailureReason(failure),
          });
          setError(errorMessage(failure));
          if (definitive) {
            setPending(null);
            if (retry) telemetry.current('game_recovery_state_changed', {recovery_state: 'rejected'});
          }
          setUnconfirmed(!definitive);
        }
        return false;
      } finally {
        finishMutation(request, receivedSnapshot);
      }
    },
    [applySnapshot, finishMutation, scope, tournamentId, userId],
  );

  // What the server said the last action did, handed over once to whoever confirms the action to the player
  const takeNotice = useCallback(() => {
    const text = notice.current;
    notice.current = null;
    return text;
  }, []);

  const act = useCallback(
    async (action: string, data: TribesActionData = {}): Promise<boolean> => {
      if (!state || state.tournament.id !== tournamentId || pending || !userId) {
        let reason = pending ? 'pending_receipt' : 'state_unavailable';
        if (!userId) reason = 'authentication_required';
        captureGameplayEvent('game_action_blocked', 'tribes', {action, reason});
        return false;
      }
      return send({...data, action, request_id: crypto.randomUUID(), tournament_id: state.tournament.id});
    },
    [pending, send, state, tournamentId, userId],
  );

  // An emblem is a file, so it travels on its own request instead of through the receipted actions. Sending the
  // same picture twice is harmless, which is why it needs no saved receipt.
  const uploadEmblem = useCallback(
    async (image: File): Promise<boolean> => {
      if (
        !state ||
        state.tournament.id !== tournamentId ||
        !userId ||
        account.current !== scope ||
        inflight.current?.generation === generation.current
      )
        return false;
      const version = generation.current;
      let receivedSnapshot = false;
      const request = {generation: version, refreshRequested: false, requestId: `emblem:${crypto.randomUUID()}`};
      inflight.current = request;
      readSequence.current += 1; // Reads begun before the upload must never overwrite its result.
      setBusy(true);
      setError('');
      setReadError('');
      captureGameplayEvent('game_action_requested', 'tribes', {action: 'upload_emblem'});
      try {
        const snapshot = await uploadTribeEmblem(state.tournament.id, image);
        if (version !== generation.current || account.current !== scope) return false;
        receivedSnapshot = applySnapshot(snapshot);
        return true;
      } catch (failure) {
        if (version !== generation.current || account.current !== scope) return false;
        captureGameplayEvent('game_action_failed', 'tribes', {
          action: 'upload_emblem',
          reason: getGameplayFailureReason(failure),
        });
        setError(errorMessage(failure));
        return false;
      } finally {
        finishMutation(request, receivedSnapshot);
      }
    },
    [applySnapshot, finishMutation, scope, tournamentId, state, userId],
  );

  // A picture is a file, so it travels on its own request before the message that lists it. Nothing in the game
  // changes until that message is sent, which is why an upload neither waits for nor blocks an action.
  const uploadMessageImage = useCallback(
    async (image: File, signal?: AbortSignal): Promise<TribesMessageImage> => {
      try {
        const uploaded = await uploadTribesMessageImage(tournamentId, image, signal);
        uploads.current.set(uploaded.id, uploaded);
        return uploaded;
      } catch (failure) {
        // A cancelled upload stays one. Any other failure is handed on in words the player can be shown.
        if (isCancellationError(failure)) throw failure;
        throw new Error(errorMessage(failure));
      }
    },
    [tournamentId],
  );

  useEffect(() => {
    account.current = scope;
    telemetry.current = createGameplayStateTracker('tribes');
    uploads.current = new Map();
    generation.current += 1;
    const controller = new AbortController();
    setState(null);
    setLoading(true);
    setError('');
    setReadError('');
    setBusy(false);
    setPending(readPending(userId, tournamentId));
    setUnconfirmed(!!readPending(userId, tournamentId));
    refresh(controller.signal);
    const timer = window.setInterval(() => {
      // Don't supersede a valid read just because a poll came due. Skip at most one tick per read
      // so a stalled connection still gets a retry. Event-driven refreshes always go through.
      if (skipPollForRead.current === readSequence.current) {
        skipPollForRead.current = null;
        return;
      }
      refresh(controller.signal);
    }, POLL);
    return () => {
      generation.current += 1;
      controller.abort();
      window.clearInterval(timer);
    };
  }, [refresh, scope, tournamentId, userId]);

  useEffect(() => {
    if (!accountMatches || !state || state.tournament.id !== tournamentId) return;
    const phase =
      state.tournament.status === 'active' && Date.parse(state.tournament.ends_at) <= now
        ? 'cutoff_passed'
        : state.tournament.status;
    let viewerRole = 'member';
    if (!state.viewer) viewerRole = 'guest';
    else if (!state.viewer.is_participant) viewerRole = 'spectator';
    else if (state.viewer.tribe_id === null) viewerRole = 'unassigned';
    telemetry.current('game_context_loaded', {phase, viewer_role: viewerRole});
    const jobs = (state.jobs || []).filter((job) => job.user_id === userId);
    const queued = jobs.filter((job) => job.status === 'queued').length;
    const working = jobs.filter((job) => job.status === 'working').length;
    const full =
      !!state.catalog?.queue_seconds &&
      Math.max(
        0,
        ...jobs.filter((job) => ['queued', 'working'].includes(job.status)).map((job) => Date.parse(job.end_at) - now),
      ) >=
        state.catalog.queue_seconds * 1000;
    let queueState = 'empty';
    if (full) queueState = 'full';
    else if (working) queueState = 'working';
    else if (queued) queueState = 'queued';
    telemetry.current('game_queue_state_changed', {
      queue_state: queueState,
      queued_count: queued,
      working_count: working,
      completed_count: jobs.filter((job) => job.status === 'completed').length,
    });
  }, [accountMatches, now, state, tournamentId, userId]);

  useEffect(() => {
    if (accountMatches && pending && unconfirmed)
      telemetry.current('game_recovery_state_changed', {recovery_state: 'pending'});
  }, [accountMatches, pending, unconfirmed]);

  useEffect(() => {
    // A one-second countdown should yield to a tap, drag or keystroke on a busy map.
    const tick = () => {
      if (!document.hidden) startTransition(() => setNow(Date.now() + offset.current));
    };
    const timer = window.setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  // The server counts an election on its first read after voting closes, and ends a vote on the leader on its first
  // read after that vote's time runs out. Reading a second after the close, rather than at the next regular read,
  // shows the result and the new leader straight away. Attack arrivals use the same prompt refresh.
  useEffect(() => {
    if (!state) return undefined;
    const current = Date.now() + offset.current;
    const next = Math.min(
      ...(state.attacks ?? [])
        .filter((attack) => attack.status === 'in_flight')
        .map((attack) => Date.parse(attack.lands_at))
        .filter((lands) => lands > current),
      ...(state.tribes ?? [])
        .flatMap((tribe) => [
          ...(tribe.elections ?? []).filter((election) => !election.closed),
          ...(tribe.overthrows ?? []).filter((vote) => vote.status === 'open'),
        ])
        .map((vote) => Date.parse(vote.closes_at))
        .filter((closes) => closes > current),
    );
    if (!(next - current < POLL)) return undefined;
    const timer = window.setTimeout(() => refresh(), next - current + 1000);
    return () => window.clearTimeout(timer);
  }, [refresh, state]);

  // The server state stays authoritative. One local bubble is layered over it until its receipt is settled.
  const visibleState = useMemo<TribesState | null>(() => {
    if (!accountMatches || !state) return null;
    let {messages} = state;
    const {viewer} = state;
    if (pending?.action === 'message' && viewer?.tribe_id && typeof pending.text === 'string') {
      const key = `${scope}:${pending.request_id}`;
      if (optimistic.current?.key !== key) {
        optimistic.current = {
          key,
          message: {
            id: -1,
            request_id: String(pending.request_id),
            from_tribe_id: viewer.tribe_id,
            to_tribe_id: Number(pending.to_tribe_id),
            user_id: viewer.id,
            username: viewer.username,
            avatar: viewer.avatar,
            text: pending.text.trim(),
            created_at: state.server_time,
            // A picture uploaded on an earlier visit has no address here; its place is kept until the receipt
            images: (Array.isArray(pending.image_ids) ? pending.image_ids : []).map(
              (id) => uploads.current.get(Number(id)) ?? {height: 0, id: Number(id), image: '', width: 0},
            ),
          },
        };
      }
      const local = optimistic.current.message;
      if (
        local.from_tribe_id === viewer.tribe_id &&
        !(messages ?? []).some((message) => message.user_id === viewer.id && message.request_id === pending.request_id)
      ) {
        messages = [...(messages ?? []), {...local, delivery_status: unconfirmed && !busy ? 'unconfirmed' : 'sending'}];
      }
    } else {
      optimistic.current = null;
    }
    // A conversation read up to its latest message has nothing unread, whatever an earlier reading of the game said
    const isRead = (tribeId: number | null | undefined, latestId: number) =>
      tribeId != null && readMessages.scope === messageScope && latestId <= (readMessages.cursors[tribeId] ?? 0);
    const diplomacy = state.diplomacy_unread?.map((entry) =>
      isRead(entry.tribe_id, entry.latest_message_id) ? {...entry, first_unread_id: null, unread_count: 0} : entry,
    );
    const chat =
      state.chat_unread && isRead(viewer?.tribe_id, state.chat_unread.latest_message_id)
        ? {...state.chat_unread, first_unread_id: null, unread_count: 0}
        : state.chat_unread;
    return {...state, chat_unread: chat, diplomacy_unread: diplomacy, messages};
  }, [accountMatches, busy, messageScope, pending, readMessages, scope, state, unconfirmed]);

  return {
    act,
    busy: accountMatches && (busy || !!pending),
    error: accountMatches ? error || readError : '',
    loading: !accountMatches || loading,
    markMessagesRead,
    now,
    pending: accountMatches ? pending : null,
    // The error comes from reading the game, so reading it again may clear it. A refused action stays refused.
    readFailed: accountMatches && !error && !!readError,
    refresh,
    retry: () => (accountMatches && pending ? send(pending, true) : Promise.resolve(false)),
    retrying: accountMatches && busy,
    state: visibleState,
    takeNotice,
    unconfirmed: accountMatches && unconfirmed && !!pending,
    uploadEmblem,
    uploadMessageImage,
  };
};
