import {KeyboardEvent, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {useLocation} from 'react-router-dom';
import {Lock, MessagesSquare, Send} from 'lucide-react';

import {getTribesMessages} from 'api/tribes';
import {TribesActionData, TribesPanelProps, TribesState} from 'types/tribes';
import {isCancellationError} from 'utils/errors';

import {ActionForm, tribeName} from '../common';
import Emblem from '../components/Emblem';
import EmptyState from '../components/EmptyState';
import {useAlert} from '../notices';

import MentionField, {Taggable} from './MentionField';
import Message, {MessageMenu} from './Message';
import * as S from './Styles';

// How long the message a notification led to stays marked
const HIGHLIGHT_TIME = 3000;
// A message that is not being reworded has nobody to offer for tagging
const NO_PEOPLE: Taggable[] = [];
// No emoji to offer until the server names them
const NO_REACTIONS: string[] = [];

const Messages = ({act, busy, markMessagesRead, now, state, tribe}: TribesPanelProps) => {
  const [atBottom, setAtBottom] = useState(true);
  const [editing, setEditing] = useState<number | null>(null);
  // The message a notification led to
  const [highlight, setHighlight] = useState<number | null>(null);
  const [history, setHistory] = useState<{scope: string; rows: TribesState['messages']; before: number | null} | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [menu, setMenu] = useState<{id: number; kind: MessageMenu} | null>(null);
  const [recipient, setRecipient] = useState('tribe');
  const [visible, setVisible] = useState(false);
  const alert = useAlert();
  const composer = useRef<HTMLDivElement>(null);
  const controller = useRef<AbortController | null>(null);
  const location = useLocation();
  // The address a notification opens names the message that tags the viewer
  const wanted = Number(new URLSearchParams(location.search).get('message')) || null;
  const wantedTribe = Number(new URLSearchParams(location.search).get('conversation')) || null;
  const shown = useRef<number | null>(null);
  const shownTribe = useRef('');
  const submitted = useRef<{scope: string; requestId: string; text: string; recipientId: number} | null>(null);
  const thread = useRef<HTMLDivElement>(null);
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
  // The state holds the current version of its messages, so it goes last and wins over an earlier copy
  const records = Array.from(
    new Map([...(older?.rows ?? []), ...state.messages].map((entry) => [entry.id, entry])).values(),
  ).sort((a, b) => Number(!!a.delivery_status) - Number(!!b.delivery_status) || a.id - b.id);
  const confirmedRecords = records.filter((message) => !message.delivery_status);
  const canLoad = older
    ? older.before !== null
    : state.messages.filter((message) => !message.delivery_status).length >= 200;
  const recipientId = recipient === 'tribe' ? tribe?.id : Number(recipient);
  const finished = state.tournament.status === 'finished' || now >= new Date(state.tournament.ends_at).getTime();
  const canMessage = !!tribe && !finished;
  const disabledMessage = finished
    ? 'This tournament has ended. Its correspondence is read-only.'
    : 'The organizer must assign you to a tribe before you can take part in its conversation.';
  const between = (otherId: number | undefined) =>
    records.filter((message) =>
      otherId === tribe?.id
        ? message.from_tribe_id === tribe?.id && message.to_tribe_id === tribe?.id
        : (message.from_tribe_id === otherId && message.to_tribe_id === tribe?.id) ||
          (message.to_tribe_id === otherId && message.from_tribe_id === tribe?.id),
    );
  const messages = between(recipientId);
  const others = state.tribes.filter((team) => team.id !== tribe?.id);
  const other = others.find((team) => team.id === recipientId);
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
  const linked = wanted === null ? undefined : records.find((entry) => entry.id === wanted);
  const linkedConversation =
    linked && String(linked.from_tribe_id === tribe?.id ? linked.to_tribe_id : linked.from_tribe_id);
  const names = useMemo(
    () => new Map(state.tribes.flatMap((team) => team.members).map((member) => [member.id, member.username])),
    [state.tribes],
  );
  // Everything that can make a message taller or shorter after it was sent
  const shape = messages
    .map((entry) => `${entry.id}:${entry.edited_at ?? ''}:${entry.deleted_at ?? ''}:${entry.reactions?.length ?? 0}`)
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

  // A lost POST response can be confirmed by a later poll. Clear only the original submitted draft then.
  useEffect(() => {
    const pendingMessage = state.messages.find((message) => message.delivery_status && message.request_id);
    if (pendingMessage) {
      submitted.current = {
        scope,
        requestId: pendingMessage.request_id!,
        text: pendingMessage.text,
        recipientId: pendingMessage.to_tribe_id,
      };
      return;
    }
    const sent = submitted.current;
    if (!sent || sent.scope !== scope) return;
    if (!state.messages.some((message) => message.request_id === sent.requestId)) return;
    const field = composer.current?.querySelector<HTMLTextAreaElement>('textarea[name="text"]');
    if (sent.recipientId === recipientId && field?.value.trim() === sent.text) field.form?.reset();
    submitted.current = null;
  }, [recipientId, scope, state.messages]);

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

  // A reaction or an edit can make the last messages taller. A reader at the latest line stays there.
  useLayoutEffect(() => {
    const element = thread.current;
    if (element && following.current) element.scrollTop = element.scrollHeight;
  }, [shape]);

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

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  };

  const handleConversation = (next: string) => {
    setEditing(null);
    setMenu(null);
    setRecipient(next);
  };

  const handleLoad = async () => {
    if (controller.current || !confirmedRecords.length) return;
    const request = new AbortController();
    controller.current = request;
    setLoading(true);
    try {
      const page = await getTribesMessages(
        state.tournament.id,
        older?.before ?? confirmedRecords[0].id,
        request.signal,
        ...(hasDiplomacy ? [recipientId] : []),
      );
      if (!request.signal.aborted && activeConversation.current === conversationScope)
        setHistory({scope: conversationScope, rows: [...confirmedRecords, ...page.results], before: page.next_before});
    } catch (failure) {
      if (!isCancellationError(failure) && activeScope.current === scope)
        alert('Earlier messages could not be loaded. Please try again.');
    } finally {
      if (controller.current === request) {
        controller.current = null;
        setLoading(false);
      }
    }
  };

  const handleScroll = () => {
    const element = thread.current;
    if (element) {
      following.current = element.scrollHeight - element.scrollTop - element.clientHeight < 24;
      setAtBottom(following.current);
    }
  };

  const renderPreview = (otherId: number | undefined, fallback: string) => {
    const lines = between(otherId);
    const last = lines[lines.length - 1];
    return last ? (
      <>
        <S.ConversationProfileLink to={`/profile/${last.user_id}`}>{last.username}</S.ConversationProfileLink>
        {last.deleted_at ? ' deleted a message' : `: ${last.text}`}
      </>
    ) : (
      fallback
    );
  };

  return (
    <S.ChatCard $flush id="messages">
      <S.ChatHead>
        <div>
          <S.Eyebrow style={{marginBottom: 2}}>
            <MessagesSquare size={14} /> Messages
          </S.Eyebrow>
          <h2>Talk with your tribe and the world</h2>
        </div>
        <S.Hint>Tribe chat stays with your teammates. Letters are read by every member of both tribes.</S.Hint>
      </S.ChatHead>
      <S.Chat>
        <S.Conversations aria-label="Conversations">
          <p>Your tribe</p>
          <S.Conversation $active={recipient === 'tribe'}>
            <Emblem
              color={tribe?.color ?? '#46634a'}
              emblem={tribe?.emblem ?? '🛡️'}
              image={tribe?.emblem_image}
              size={30}
            />
            <div>
              <S.ConversationButton
                aria-pressed={recipient === 'tribe'}
                onClick={() => handleConversation('tribe')}
                type="button"
              >
                <strong>Around the campfire</strong>
              </S.ConversationButton>
              <small>{renderPreview(tribe?.id, 'Private tribe chat')}</small>
            </div>
          </S.Conversation>
          {!!others.length && <p>Diplomacy</p>}
          {others.map((team) => (
            <S.Conversation $active={recipient === String(team.id)} $unread={!!unread.get(team.id)} key={team.id}>
              <Emblem color={team.color} emblem={team.emblem} image={team.emblem_image} size={30} />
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
        <S.ThreadPane>
          <S.ThreadHead>
            <h3>{recipient === 'tribe' ? 'Around the campfire' : tribeName(state, recipientId)}</h3>
            <S.Badge $tone="neutral">
              <Lock size={11} /> {recipient === 'tribe' ? 'Only your teammates' : 'Private correspondence'}
            </S.Badge>
          </S.ThreadHead>
          <S.Thread onScroll={handleScroll} ref={thread}>
            {canLoad && (
              <S.Button $secondary $size="small" disabled={loading} onClick={handleLoad} style={{alignSelf: 'center'}}>
                {loading ? 'Loading correspondence…' : 'Load earlier correspondence'}
              </S.Button>
            )}
            {!messages.length && (
              <S.ThreadEmpty>
                <EmptyState
                  scene={recipient === 'tribe' ? 'camp' : 'letter'}
                  title={
                    recipient === 'tribe' ? 'The campfire is lit' : `No letters with ${other?.name ?? 'this tribe'} yet`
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
                taggable={editing === message.id ? people : NO_PEOPLE}
                tribe={recipient === 'tribe' ? null : tribeName(state, message.from_tribe_id)}
                viewerId={state.viewer?.id}
              />
            ))}
          </S.Thread>
          <S.Composer ref={composer}>
            <ActionForm
              act={act}
              action="message"
              disabled={busy || !canMessage}
              fixed={{to_tribe_id: recipientId ?? null}}
              icon={<Send size={15} />}
              inline
              key={recipient}
              submit="Send message"
            >
              <S.Field>
                <span className="sr-only">Your message</span>
                <MentionField
                  aria-label="Your message"
                  maxLength={2000}
                  name="text"
                  onKeyDown={handleKeyDown}
                  people={people}
                  placeholder={recipient === 'tribe' ? 'What should we work on next?' : 'Write a letter to this tribe…'}
                  required
                />
              </S.Field>
            </ActionForm>
            <S.Hint style={{marginTop: 8}}>
              {canMessage
                ? `Press Enter to send, Shift and Enter for a new line. Type @ and a name to tag ${
                    recipient === 'tribe' ? 'a teammate' : 'a member of either tribe'
                  }, who is then notified. Point at a message or tap it to react, or to edit or delete your own.${
                    recipient === 'tribe'
                      ? ''
                      : ' Promises and alliances are not enforced by the game, and a letter can be reworded or taken back.'
                  }`
                : disabledMessage}
            </S.Hint>
          </S.Composer>
        </S.ThreadPane>
      </S.Chat>
    </S.ChatCard>
  );
};

export default Messages;
