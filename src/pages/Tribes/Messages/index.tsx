import {
  DragEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {useLocation} from 'react-router-dom';
import {ChevronDown, ImagePlus, Lock, MessagesSquare, Pin} from 'lucide-react';

import {getTribesMessages} from 'api/tribes';
import FullScreenImageModal from 'modals/FullScreenImageModal';
import {TribesActionData, TribesMessage, TribesMessageImage, TribesPanelProps, TribesState} from 'types/tribes';
import {isCancellationError} from 'utils/errors';

import {tribeName} from '../common';
import EmptyState from '../components/EmptyState';
import Flag from '../components/Flag';
import {useAlert} from '../notices';

import Attachments from './Attachments';
import Composer from './Composer';
import {hasDraft, readPictures, readWords, subscribe} from './drafts';
import {Taggable} from './MentionField';
import Message, {MessageMenu} from './Message';
import PinnedList, {messagePreview} from './PinnedList';
import * as S from './Styles';
import useMessageImages from './useMessageImages';

// How long the message a notification led to stays marked
const HIGHLIGHT_TIME = 3000;
// A pinned message is looked for this many pages back. Further than that, the reader pages there by hand.
const MOST_PAGES = 20;
// A message that is not being reworded has nobody to offer for tagging
const NO_PEOPLE: Taggable[] = [];
// No emoji to offer until the server names them
const NO_REACTIONS: string[] = [];

const dragsFiles = (event: DragEvent) => Array.from(event.dataTransfer?.types ?? []).includes('Files');

const Messages = ({act, busy, markMessagesRead, now, state, tribe, uploadMessageImage}: TribesPanelProps) => {
  const [atBottom, setAtBottom] = useState(true);
  // True while pictures are dragged over the conversation
  const [dropping, setDropping] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  // The message a notification led to
  const [highlight, setHighlight] = useState<number | null>(null);
  const [history, setHistory] = useState<{scope: string; rows: TribesState['messages']; before: number | null} | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [menu, setMenu] = useState<{id: number; kind: MessageMenu} | null>(null);
  const [pinsOpen, setPinsOpen] = useState(false);
  const [recipient, setRecipient] = useState('tribe');
  // The pictures of a message that are open at full size
  const [viewer, setViewer] = useState<{images: string[]; index: number} | null>(null);
  const [visible, setVisible] = useState(false);
  const alert = useAlert();
  const controller = useRef<AbortController | null>(null);
  // How many elements of the conversation the dragged pictures are over, since each one reports its own
  const dragDepth = useRef(0);
  const location = useLocation();
  const pinsBar = useRef<HTMLButtonElement>(null);
  const pinsId = useId();
  // The address a notification opens names the message that tags the viewer
  const wanted = Number(new URLSearchParams(location.search).get('message')) || null;
  const wantedTribe = Number(new URLSearchParams(location.search).get('conversation')) || null;
  const shown = useRef<number | null>(null);
  const shownTribe = useRef('');
  const thread = useRef<HTMLDivElement>(null);
  const threadPane = useRef<HTMLDivElement>(null);
  // Whether the thread is showing its latest line, so that it keeps doing so when a message grows
  const following = useRef(true);
  const scope = `${state.tournament.id}:${state.tournament.starts_at}:${state.viewer?.id}:${state.viewer?.tribe_id}`;
  const conversationScope = `${scope}:${recipient}`;
  const activeScope = useRef(scope);
  activeScope.current = scope;
  const activeConversation = useRef(conversationScope);
  activeConversation.current = conversationScope;
  const acknowledged = useRef<Record<string, number>>({});
  const acknowledging = useRef<string | null>(null);
  const older = history?.scope === conversationScope ? history : null;
  // A page read earlier does not hear of a pin that was set or taken off since. The state names every pin there
  // is, so it is the one to go by.
  const earlier = useMemo(() => {
    const rows = older?.rows ?? [];
    if (!state.pinned_messages) return rows;
    const pinned = new Map(state.pinned_messages.map((entry) => [entry.id, entry]));
    return rows.map((row) => pinned.get(row.id) ?? (row.pinned ? {...row, pinned: null} : row));
  }, [older, state.pinned_messages]);
  // The state holds the current version of its messages, so it goes last and wins over an earlier copy
  const records = Array.from(new Map([...earlier, ...state.messages].map((entry) => [entry.id, entry])).values()).sort(
    (a, b) => Number(!!a.delivery_status) - Number(!!b.delivery_status) || a.id - b.id,
  );
  const confirmedRecords = records.filter((message) => !message.delivery_status);
  const canLoad = older
    ? older.before !== null
    : state.messages.filter((message) => !message.delivery_status).length >= 200;
  const recipientId = recipient === 'tribe' ? tribe?.id : Number(recipient);
  const finished = state.tournament.status === 'finished' || now >= new Date(state.tournament.ends_at).getTime();
  const canMessage = !!tribe && !finished;
  const disabledMessage = finished
    ? 'This tournament has ended. Its correspondence is read-only.'
    : 'Join a country to take part in its conversation.';
  const isBetween = (message: TribesMessage, otherId: number | undefined) =>
    otherId === tribe?.id
      ? message.from_tribe_id === tribe?.id && message.to_tribe_id === tribe?.id
      : (message.from_tribe_id === otherId && message.to_tribe_id === tribe?.id) ||
        (message.to_tribe_id === otherId && message.from_tribe_id === tribe?.id);
  const between = (otherId: number | undefined) => records.filter((message) => isBetween(message, otherId));
  const messages = between(recipientId);
  // The server names how many pictures a message takes and how many pins a conversation keeps. One that names
  // neither has neither, and the page then offers neither.
  const maxImages = canMessage && uploadMessageImage ? (state.catalog.message_images ?? 0) : 0;
  const canPin = (state.catalog.pinned_messages ?? 0) > 0;
  const attachments = useMessageImages(uploadMessageImage, maxImages, conversationScope);
  // The pins of the open conversation, the latest pin first
  const pins = (state.pinned_messages ?? [])
    .filter((message) => !!message.pinned && isBetween(message, recipientId))
    .sort((a, b) => (b.pinned?.at ?? '').localeCompare(a.pinned?.at ?? '') || b.id - a.id);
  const hasPins = pins.length > 0;
  const others = state.tribes.filter((team) => team.id !== tribe?.id);
  // The other conversations with a message being written in them. Their place in the list says so, since the page
  // opens on the country's own conversation.
  const drafted = useSyncExternalStore(subscribe, () =>
    ['tribe', ...others.map((team) => String(team.id))]
      .filter((key) => key !== recipient && hasDraft(`${scope}:${key}`))
      .join(),
  ).split(',');
  const other = others.find((team) => team.id === recipientId);
  // The viewer's own conversation carries their country's name, like every conversation under Diplomacy
  const ownName = tribe?.name ?? 'Your country';
  const unread = new Map(state.diplomacy_unread?.map((entry) => [entry.tribe_id, entry.unread_count]));
  const incomingId = messages.reduce(
    (latestId, message) =>
      message.from_tribe_id === recipientId && message.to_tribe_id === tribe?.id && !message.delivery_status
        ? Math.max(latestId, message.id)
        : latestId,
    0,
  );
  const latestIncoming = state.diplomacy_unread?.find((entry) => entry.tribe_id === recipientId)?.latest_message_id;
  const hasDiplomacy = state.diplomacy_unread !== undefined;
  const latest = messages[messages.length - 1]?.id;
  // Whoever takes part in the open conversation can be tagged in it: teammates, and in a letter the other tribe
  // too. A letter is written to the other tribe, so its members are offered first.
  const people: Taggable[] = [
    ...(other?.members ?? []).map((member) => ({...member, tribe: other?.name})),
    ...(tribe?.members ?? []).map((member) => (other ? {...member, tribe: tribe?.name} : member)),
  ].filter((member) => member.id !== state.viewer?.id);
  const hint = canMessage
    ? `Press Enter to send, Shift and Enter for a new line. Type @ and a name to tag ${
        recipient === 'tribe' ? 'a fellow citizen' : 'a citizen of either country'
      }, who is then notified.${
        maxImages ? ' Pictures can also be pasted, or dropped on the conversation.' : ''
      } Point at a message or tap it to react${canPin ? ' or pin it' : ''}, or to edit or delete your own.${
        recipient === 'tribe'
          ? ''
          : ' Promises and alliances are not enforced by the game, and a letter can be reworded or taken back.'
      }`
    : disabledMessage;
  const linked = wanted === null ? undefined : records.find((entry) => entry.id === wanted);
  const linkedConversation =
    linked && String(linked.from_tribe_id === tribe?.id ? linked.to_tribe_id : linked.from_tribe_id);
  const names = useMemo(
    () => new Map(state.tribes.flatMap((team) => team.members).map((member) => [member.id, member.username])),
    [state.tribes],
  );
  // Everything that can make a message taller or shorter after it was sent
  const shape = messages
    .map(
      (entry) =>
        `${entry.id}:${entry.edited_at ?? ''}:${entry.deleted_at ?? ''}:${entry.reactions?.length ?? 0}:${
          entry.pinned ? 1 : 0
        }`,
    )
    .join(',');

  // An action answers with the latest 200 messages only. After a change to an earlier one, the page that holds it
  // is read again so that the copy kept here shows the change.
  const refreshEarlier = async (messageId: number) => {
    if (!older) return;
    try {
      const page = hasDiplomacy
        ? await getTribesMessages(state.tournament.id, messageId + 1, undefined, recipientId)
        : await getTribesMessages(state.tournament.id, messageId + 1);
      if (activeConversation.current !== conversationScope) return;
      const fresh = new Map(page.results.map((entry) => [entry.id, entry]));
      setHistory((current) =>
        current?.scope === conversationScope
          ? {...current, rows: current.rows.map((row) => fresh.get(row.id) ?? row)}
          : current,
      );
    } catch {
      // The earlier copy stays until the conversation is opened again
    }
  };
  const latestAct = useRef(act);
  latestAct.current = act;
  const latestRefresh = useRef(refreshEarlier);
  latestRefresh.current = refreshEarlier;

  const change = useCallback(async (action: string, data: TribesActionData) => {
    const done = await latestAct.current(action, data);
    if (done) latestRefresh.current(Number(data.message_id));
    return done;
  }, []);

  const handleEdit = useCallback((id: number | null) => setEditing(id), []);

  const handleMenu = useCallback((id: number, kind: MessageMenu | null) => setMenu(kind ? {id, kind} : null), []);

  const handleView = useCallback((images: TribesMessageImage[], index: number) => {
    const viewable = images.filter((image) => image.image);
    if (!viewable.length) return;
    setViewer({images: viewable.map((image) => image.image), index: Math.max(0, viewable.indexOf(images[index]))});
  }, []);

  const handleViewerClose = useCallback(() => setViewer(null), []);

  useEffect(() => {
    controller.current?.abort();
    controller.current = null;
    setEditing(null);
    setHistory(null);
    setLoading(false);
    setMenu(null);
    setRecipient('tribe');
    return () => {
      controller.current?.abort();
      controller.current = null;
    };
  }, [scope]);

  // What is open over one conversation closes when another is opened. Its draft waits for it.
  useEffect(
    () => () => {
      dragDepth.current = 0;
      setDropping(false);
      setPinsOpen(false);
      setViewer(null);
    },
    [conversationScope],
  );

  // A busy campfire can push every diplomatic letter out of the latest game snapshot.
  useEffect(() => {
    if (!hasDiplomacy || recipient === 'tribe' || !recipientId) return undefined;
    const request = new AbortController();
    getTribesMessages(state.tournament.id, undefined, request.signal, recipientId)
      .then((page) => {
        if (request.signal.aborted || activeConversation.current !== conversationScope) return;
        setHistory((current) => {
          const previous = current?.scope === conversationScope ? current : null;
          return {
            scope: conversationScope,
            rows: Array.from(
              new Map([...(previous?.rows ?? []), ...page.results].map((entry) => [entry.id, entry])).values(),
            ),
            before: previous ? previous.before : page.next_before,
          };
        });
      })
      .catch((failure) => {
        if (!isCancellationError(failure) && !request.signal.aborted)
          alert('This conversation could not be loaded. Reopen it to try again.');
      });
    return () => request.abort();
  }, [alert, conversationScope, hasDiplomacy, latestIncoming, recipient, recipientId, state.tournament.id]);

  // Opening the overview below the fold, or leaving a hidden tab open, does not read a letter.
  useEffect(() => {
    const element = thread.current;
    if (!element) return undefined;
    let intersects = false;
    const update = () => setVisible(intersects && document.visibilityState === 'visible');
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(
            ([entry]) => {
              intersects = entry.isIntersecting && entry.intersectionRatio >= 0.5;
              update();
            },
            {threshold: 0.5},
          );
    observer?.observe(element);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  useEffect(() => {
    if (
      !markMessagesRead ||
      recipient === 'tribe' ||
      !recipientId ||
      !incomingId ||
      !visible ||
      !atBottom ||
      highlight !== null
    )
      return;
    if ((acknowledged.current[conversationScope] ?? 0) >= incomingId || acknowledging.current === conversationScope)
      return;
    acknowledging.current = conversationScope;
    markMessagesRead(recipientId, incomingId)
      .then(() => {
        acknowledged.current[conversationScope] = incomingId;
      })
      .catch(() => {
        // Keep the badge; the next game refresh or visit retries the acknowledgement.
      })
      .finally(() => {
        if (acknowledging.current === conversationScope) acknowledging.current = null;
      });
  }, [
    atBottom,
    conversationScope,
    highlight,
    incomingId,
    markMessagesRead,
    recipient,
    recipientId,
    state.diplomacy_unread,
    visible,
  ]);

  // New messages and a newly opened conversation start at the latest line
  useEffect(() => {
    const element = thread.current;
    if (element) element.scrollTop = element.scrollHeight;
    following.current = true;
    setAtBottom(true);
  }, [latest, recipient]);

  useEffect(() => {
    const target = `${scope}:${location.key}:${wantedTribe}`;
    if (!wantedTribe || shownTribe.current === target || wantedTribe === tribe?.id) return;
    if (!state.tribes.some((team) => team.id === wantedTribe)) return;
    shownTribe.current = target;
    setRecipient(String(wantedTribe));
  }, [location.key, scope, state.tribes, tribe?.id, wantedTribe]);

  // A notification about a tag opens the conversation the message is in. This runs after the conversation was
  // set back to the tribe's own for a newly opened tournament, so it has the last word.
  useEffect(() => {
    if (wanted === null || shown.current === wanted || !linkedConversation) return;
    shown.current = wanted;
    setEditing(null);
    setMenu(null);
    setRecipient(linkedConversation === String(tribe?.id) ? 'tribe' : linkedConversation);
    setHighlight(wanted);
  }, [linkedConversation, tribe?.id, wanted]);

  // Once that conversation is drawn, the page is brought to the messages and the conversation to the message
  useEffect(() => {
    if (highlight === null) return undefined;
    const pane = thread.current;
    const element = pane?.querySelector<HTMLElement>(`[data-message="${highlight}"]`);
    if (!pane || !element) return undefined;
    pane.closest('#messages')?.scrollIntoView?.({block: 'start'});
    const offset = element.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop;
    pane.scrollTop = offset - (pane.clientHeight - element.offsetHeight) / 2;
    following.current = pane.scrollHeight - pane.scrollTop - pane.clientHeight < 24;
    setAtBottom(following.current);
    // The mark is for finding the message once. It is taken off so it does not flash again when the conversation
    // is opened another time.
    const timer = window.setTimeout(() => setHighlight(null), HIGHLIGHT_TIME);
    return () => window.clearTimeout(timer);
  }, [highlight, recipient]);

  // A reaction or an edit can make the last messages taller, and the pictures picked for a message take room at the
  // foot of the conversation. A reader at the latest line stays there.
  useLayoutEffect(() => {
    const element = thread.current;
    if (element && following.current) element.scrollTop = element.scrollHeight;
  }, [attachments.images.length, hasPins, shape]);

  // Whatever a message has open closes with a click or tap anywhere else
  useEffect(() => {
    if (!menu) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target?.closest?.(`[data-message="${menu.id}"]`)) setMenu(null);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [menu]);

  // A list that lost its last pin is closed, so that it does not open by itself with the next pin
  useEffect(() => {
    if (!hasPins) setPinsOpen(false);
  }, [hasPins]);

  // The list of pins closes with a click or tap anywhere else
  useEffect(() => {
    if (!pinsOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target?.closest?.('[data-pins]')) setPinsOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [pinsOpen]);

  const handleConversation = (next: string) => {
    setEditing(null);
    setMenu(null);
    setRecipient(next);
  };

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (!maxImages || !dragsFiles(event)) return;
    event.preventDefault();
    dragDepth.current += 1;
    setDropping(true);
  };

  const handleDragLeave = () => {
    if (!dragDepth.current) return;
    dragDepth.current -= 1;
    if (!dragDepth.current) setDropping(false);
  };

  // Without this the browser would open a dropped picture in place of the page
  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!maxImages || !dragsFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!maxImages || !dragsFiles(event)) return;
    event.preventDefault();
    dragDepth.current = 0;
    setDropping(false);
    attachments.add(Array.from(event.dataTransfer.files));
    threadPane.current?.querySelector<HTMLTextAreaElement>('textarea[name="text"]')?.focus();
  };

  // A pinned message from before the pages read so far is paged to first
  const handleJump = async (id: number) => {
    setPinsOpen(false);
    if (records.some((entry) => entry.id === id) || (await loadEarlier(id))) setHighlight(id);
  };

  const handlePinsClose = () => {
    setPinsOpen(false);
    pinsBar.current?.focus();
  };

  const handleScroll = () => {
    const element = thread.current;
    if (element) {
      following.current = element.scrollHeight - element.scrollTop - element.clientHeight < 24;
      setAtBottom(following.current);
    }
  };

  const handleUnpin = (id: number) => change('unpin_message', {message_id: id});

  // Reads the page before the earliest message shown. With a message to find, it keeps paging until that message
  // is among the ones shown, and answers whether it got there.
  const loadEarlier = async (wantedId?: number) => {
    if (controller.current || !confirmedRecords.length) return false;
    const request = new AbortController();
    controller.current = request;
    setLoading(true);
    try {
      let before: number | null = older?.before ?? confirmedRecords[0].id;
      let found = false;
      let rows = confirmedRecords;
      for (let pages = wantedId === undefined ? 1 : MOST_PAGES; pages > 0 && before !== null && !found; pages -= 1) {
        // Each page starts where the one before it ended
        // eslint-disable-next-line no-await-in-loop
        const page = await getTribesMessages(
          state.tournament.id,
          before,
          request.signal,
          ...(hasDiplomacy ? [recipientId] : []),
        );
        if (request.signal.aborted || activeConversation.current !== conversationScope) return false;
        before = page.next_before;
        found = page.results.some((entry) => entry.id === wantedId);
        rows = [...rows, ...page.results];
      }
      setHistory({scope: conversationScope, rows, before});
      if (wantedId !== undefined && !found)
        alert('That message is a long way back. Load earlier correspondence to reach it.');
      return found;
    } catch (failure) {
      if (!isCancellationError(failure) && activeScope.current === scope)
        alert('Earlier messages could not be loaded. Please try again.');
      return false;
    } finally {
      if (controller.current === request) {
        controller.current = null;
        setLoading(false);
      }
    }
  };

  const renderPreview = (otherId: number | undefined, fallback: string) => {
    const key = otherId === tribe?.id ? 'tribe' : String(otherId);
    if (drafted.includes(key)) {
      const words = readWords(`${scope}:${key}`).trim();
      const count = readPictures(`${scope}:${key}`)?.images.length ?? 0;
      return (
        <>
          <S.DraftMark>Draft:</S.DraftMark> {words || (count === 1 ? 'a picture' : `${count} pictures`)}
        </>
      );
    }
    const lines = between(otherId);
    const last = lines[lines.length - 1];
    const pictures = last?.images?.length ?? 0;
    if (!last) return fallback;
    const said =
      last.text || !pictures ? `: ${last.text}` : ` sent ${pictures === 1 ? 'a picture' : `${pictures} pictures`}`;
    return (
      <>
        <S.ConversationProfileLink to={`/profile/${last.user_id}`}>{last.username}</S.ConversationProfileLink>
        {last.deleted_at ? ' deleted a message' : said}
      </>
    );
  };

  return (
    <S.ChatCard $flush id="messages">
      <S.ChatHead>
        <div>
          <S.Eyebrow style={{marginBottom: 2}}>
            <MessagesSquare size={14} /> Messages
          </S.Eyebrow>
          <h2>Talk with your country and the world</h2>
        </div>
        <S.Hint>
          Your country’s chat stays with your fellow citizens. Letters are read by every citizen of both countries.
        </S.Hint>
      </S.ChatHead>
      <S.Chat>
        <S.Conversations aria-label="Conversations">
          <p>Your country</p>
          <S.Conversation $active={recipient === 'tribe'}>
            <Flag code={tribe?.country_code} name={tribe?.name} size={32} />
            <div>
              <S.ConversationButton
                aria-pressed={recipient === 'tribe'}
                onClick={() => handleConversation('tribe')}
                type="button"
              >
                <strong>{ownName}</strong>
              </S.ConversationButton>
              <small>{renderPreview(tribe?.id, 'Private country chat')}</small>
            </div>
          </S.Conversation>
          {!!others.length && <p>Diplomacy</p>}
          {others.map((team) => (
            <S.Conversation $active={recipient === String(team.id)} $unread={!!unread.get(team.id)} key={team.id}>
              <Flag code={team.country_code} name={team.name} size={32} />
              <div>
                <S.ConversationButton
                  aria-pressed={recipient === String(team.id)}
                  onClick={() => handleConversation(String(team.id))}
                  type="button"
                >
                  <strong>{team.name}</strong>
                  {!!unread.get(team.id) && (
                    <S.UnreadBadge aria-label={`${unread.get(team.id)} unread messages from ${team.name}`}>
                      {unread.get(team.id)}
                    </S.UnreadBadge>
                  )}
                </S.ConversationButton>
                <small>{renderPreview(team.id, 'No letters yet')}</small>
              </div>
            </S.Conversation>
          ))}
        </S.Conversations>
        <S.ThreadPane
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          ref={threadPane}
        >
          <S.ThreadHead>
            <h3>{recipient === 'tribe' ? ownName : tribeName(state, recipientId)}</h3>
            <S.Badge $tone="neutral">
              <Lock size={11} /> {recipient === 'tribe' ? 'Only your fellow citizens' : 'Private correspondence'}
            </S.Badge>
          </S.ThreadHead>
          <S.ThreadFrame>
            <S.Thread onScroll={handleScroll} ref={thread}>
              {hasPins && (
                <S.PinnedBar
                  $open={pinsOpen}
                  aria-controls={pinsOpen ? pinsId : undefined}
                  aria-expanded={pinsOpen}
                  data-pins
                  onClick={() => setPinsOpen((open) => !open)}
                  ref={pinsBar}
                  type="button"
                >
                  <Pin size={14} />
                  <strong>{pins.length === 1 ? 'Pinned' : `${pins.length} pinned`}</strong>
                  <span>
                    {pins[0].username}: {messagePreview(pins[0])}
                  </span>
                  <ChevronDown size={15} />
                </S.PinnedBar>
              )}
              <S.ThreadLines>
                {canLoad && (
                  <S.Button
                    $secondary
                    $size="small"
                    disabled={loading}
                    onClick={() => loadEarlier()}
                    style={{alignSelf: 'center'}}
                  >
                    {loading ? 'Loading correspondence…' : 'Load earlier correspondence'}
                  </S.Button>
                )}
                {!messages.length && (
                  <S.ThreadEmpty>
                    <EmptyState
                      scene={recipient === 'tribe' ? 'camp' : 'letter'}
                      title={
                        recipient === 'tribe'
                          ? 'The campfire is lit'
                          : `No letters with ${other?.name ?? 'this country'} yet`
                      }
                    >
                      {recipient === 'tribe'
                        ? 'Say hello. Share a plan. Build something together.'
                        : 'Open a conversation. An ally may be one message away.'}
                    </EmptyState>
                  </S.ThreadEmpty>
                )}
                {messages.map((message) => (
                  <Message
                    busy={busy}
                    canChange={canMessage}
                    canPin={canPin}
                    change={change}
                    editing={editing === message.id}
                    emoji={state.catalog.reactions ?? NO_REACTIONS}
                    highlighted={highlight === message.id}
                    key={message.id}
                    menu={menu?.id === message.id ? menu.kind : null}
                    message={message}
                    names={names}
                    onEdit={handleEdit}
                    onMenu={handleMenu}
                    onView={handleView}
                    taggable={editing === message.id ? people : NO_PEOPLE}
                    tribe={recipient === 'tribe' ? null : tribeName(state, message.from_tribe_id)}
                    viewerId={state.viewer?.id}
                  />
                ))}
              </S.ThreadLines>
              <Attachments attachments={attachments} busy={busy} maxImages={maxImages} />
            </S.Thread>
            {hasPins && pinsOpen && (
              <PinnedList
                busy={busy}
                canUnpin={canMessage && canPin}
                id={pinsId}
                onClose={handlePinsClose}
                onJump={handleJump}
                onUnpin={handleUnpin}
                pins={pins}
              />
            )}
            {dropping && (
              <S.DropZone>
                <ImagePlus size={18} /> Drop pictures to add them to your message
              </S.DropZone>
            )}
          </S.ThreadFrame>
          <Composer
            act={act}
            attachments={attachments}
            busy={busy}
            canMessage={canMessage}
            conversation={conversationScope}
            hint={hint}
            key={conversationScope}
            maxImages={maxImages}
            messages={state.messages}
            people={people}
            placeholder={recipient === 'tribe' ? 'What should we work on next?' : 'Write a letter to this country…'}
            recipientId={recipientId}
            scope={scope}
          />
        </S.ThreadPane>
      </S.Chat>
      {viewer && <FullScreenImageModal close={handleViewerClose} images={viewer.images} initialIndex={viewer.index} />}
    </S.ChatCard>
  );
};

export default Messages;
