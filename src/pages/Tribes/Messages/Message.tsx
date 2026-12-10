import {FormEvent, KeyboardEvent, memo, MouseEvent, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {Pencil, Pin, PinOff, SmilePlus, Trash2} from 'lucide-react';

import {TribesActionData, TribesMessage, TribesMessageImage} from 'types/tribes';
import {splitMentions} from 'utils/strings';
import {extractYouTubeVideoId} from 'utils/youtube';

import {date} from '../common';
import PlayerAvatar from '../components/PlayerAvatar';

import MentionField, {Taggable} from './MentionField';
import Pictures from './Pictures';
import * as S from './Styles';

// What a message has open on top of it: its row of buttons (kept open after a tap), the emoji to choose from, or
// the question asked before it is deleted
export type MessageMenu = 'actions' | 'delete' | 'emoji';

export interface MessageProps {
  busy: boolean;
  // False once the tournament has ended: the conversation is then a record that can only be read
  canChange: boolean;
  // False where the server keeps no pins
  canPin: boolean;
  change: (action: string, data: TribesActionData) => Promise<boolean>;
  editing: boolean;
  emoji: string[];
  // True for the message a notification led to: it is marked for a moment so it is found at a glance
  highlighted?: boolean;
  menu: MessageMenu | null;
  message: TribesMessage;
  names: Map<number, string>;
  onEdit: (id: number | null) => void;
  onMenu: (id: number, menu: MessageMenu | null) => void;
  // Opens the pictures of a message at full size
  onView: (images: TribesMessageImage[], index: number) => void;
  // Who can be tagged while this message is reworded
  taggable: Taggable[];
  // The sender's tribe, named on letters between tribes
  tribe: string | null;
  viewerId: number | undefined;
}

const listed = (names: string[]) =>
  names.length < 3 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

const Editor = ({
  busy,
  canBeEmpty,
  onCancel,
  onSave,
  people,
  text,
}: {
  busy: boolean;
  // True for a message with pictures, which can do without words
  canBeEmpty: boolean;
  onCancel: () => void;
  onSave: (text: string) => void;
  people: Taggable[];
  text: string;
}) => {
  const [draft, setDraft] = useState(text);
  const field = useRef<HTMLTextAreaElement>(null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const element = field.current;
    if (!element) return;
    element.focus();
    element.setSelectionRange(element.value.length, element.value.length);
    element.scrollIntoView?.({block: 'nearest'});
  }, []);

  // The field is as tall as its text, so a long message can be read while it is reworded
  useLayoutEffect(() => {
    const element = field.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${element.scrollHeight + 2}px`;
  }, [draft]);

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onCancel();
    } else if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!busy && (canBeEmpty || draft.trim())) onSave(draft.trim());
  };

  return (
    <S.Editor onSubmit={handleSubmit} ref={form}>
      <S.Field>
        <span className="sr-only">Edit your message</span>
        <MentionField
          aria-label="Edit your message"
          field={field}
          maxLength={2000}
          onChange={(event) => setDraft(event.target.value)}
          onInsert={setDraft}
          onKeyDown={handleKeyDown}
          people={people}
          required={!canBeEmpty}
          rows={1}
          value={draft}
        />
      </S.Field>
      <S.EditorActions>
        <S.EmojiPicker
          $dark
          anchorRef={form}
          displayMode="toolbar"
          field="text"
          inputRef={field}
          setFieldValue={(_, value) => setDraft(value)}
          value={draft}
        />
        <span>Enter to save, Esc to cancel</span>
        <S.Button $secondary $size="small" onClick={onCancel} type="button">
          Cancel
        </S.Button>
        <S.Button $size="small" $variant="accent" disabled={busy || (!canBeEmpty && !draft.trim())} type="submit">
          Save
        </S.Button>
      </S.EditorActions>
    </S.Editor>
  );
};

const Message = ({
  busy,
  canChange,
  canPin,
  change,
  editing,
  emoji,
  highlighted,
  menu,
  message,
  names,
  onEdit,
  onMenu,
  onView,
  taggable,
  tribe,
  viewerId,
}: MessageProps) => {
  const body = useRef<HTMLDivElement>(null);
  const previousMenu = useRef(menu);
  const deleted = !!message.deleted_at;
  const images = deleted ? [] : (message.images ?? []);
  const own = message.user_id === viewerId;
  const pinned = !deleted && !!message.pinned;
  const reactions = message.reactions ?? [];
  const tagged = message.mentions ?? [];
  // The first YouTube video the words link to is shown as a player under them, as a post shows it
  const videoId = deleted ? null : extractYouTubeVideoId(message.text);
  // Whether the message tags the viewer
  const forViewer = !deleted && viewerId !== undefined && tagged.some((mention) => mention.id === viewerId);
  const canEdit = canChange && own && !deleted && !message.delivery_status;
  const canReact = canChange && !deleted && !message.delivery_status && emoji.length > 0;
  // Anyone in the conversation can pin a message and take a pin off again
  const canTogglePin = canChange && canPin && !deleted && !message.delivery_status;
  const hasActions = (canEdit || canReact || canTogglePin) && !editing;

  // A picker or question that opens takes the keyboard focus, and hands it back to the buttons when it is dismissed.
  // The question about deleting starts on the answer that keeps the message, so a stray Enter deletes nothing.
  useEffect(() => {
    const before = previousMenu.current;
    previousMenu.current = menu;
    if (menu === before) return;
    const buttons = Array.from(body.current?.querySelectorAll<HTMLElement>('[data-floating] button') ?? []);
    if (menu === 'emoji') buttons[0]?.focus();
    else if (menu === 'delete') buttons[buttons.length - 1]?.focus();
    else if (menu === 'actions' && before && before !== 'actions')
      body.current?.querySelector<HTMLElement>('[role="toolbar"] button')?.focus();
  }, [menu]);

  const handleBodyClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!hasActions || menu === 'emoji' || menu === 'delete') return;
    // A tap on the message itself opens its buttons. Links, buttons and a text selection keep their own meaning.
    if ((event.target as HTMLElement).closest('a, button, textarea') || window.getSelection()?.toString()) return;
    onMenu(message.id, menu ? null : 'actions');
  };

  const handleBodyKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || !menu) return;
    event.stopPropagation();
    onMenu(message.id, menu === 'actions' ? null : 'actions');
  };

  const handleDelete = async () => {
    if (await change('delete_message', {message_id: message.id})) onMenu(message.id, null);
  };

  const handlePin = async () => {
    if (await change(pinned ? 'unpin_message' : 'pin_message', {message_id: message.id})) onMenu(message.id, null);
  };

  const handleReact = async (symbol: string) => {
    if (await change('react_message', {emoji: symbol, message_id: message.id})) onMenu(message.id, null);
  };

  const handleSave = async (text: string) => {
    if (text === message.text || (await change('edit_message', {message_id: message.id, text}))) onEdit(null);
  };

  // One stop in the tab order for the whole row of buttons; the arrow keys move between them
  const handleToolbarKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled'));
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    event.preventDefault();
    buttons[(index + (event.key === 'ArrowRight' ? 1 : buttons.length - 1)) % buttons.length].focus();
  };

  const reacted = (symbol: string) =>
    viewerId !== undefined && !!reactions.find((reaction) => reaction.emoji === symbol)?.user_ids.includes(viewerId);

  const renderActions = () => {
    if (menu === 'emoji')
      return (
        <S.Palette $own={own} aria-label="Choose a reaction" data-floating role="group">
          {emoji.map((symbol) => (
            <S.EmojiButton
              $mine={reacted(symbol)}
              aria-label={reacted(symbol) ? `Take back ${symbol}` : `React with ${symbol}`}
              aria-pressed={reacted(symbol)}
              disabled={busy}
              key={symbol}
              onClick={() => handleReact(symbol)}
              type="button"
            >
              {symbol}
            </S.EmojiButton>
          ))}
        </S.Palette>
      );
    if (menu === 'delete')
      return (
        <S.Confirm $own={own} aria-label="Delete this message?" data-floating role="group">
          <strong>Delete this message?</strong>
          <span>Its words are gone for good. Everyone in the conversation will see that a message was deleted.</span>
          <div>
            <S.Button $size="small" $variant="danger" disabled={busy} onClick={handleDelete} type="button">
              <Trash2 size={13} /> Delete
            </S.Button>
            <S.Button $secondary $size="small" onClick={() => onMenu(message.id, 'actions')} type="button">
              Keep it
            </S.Button>
          </div>
        </S.Confirm>
      );
    return (
      <S.Toolbar
        $kept={menu === 'actions'}
        aria-label="Message actions"
        onKeyDown={handleToolbarKeyDown}
        role="toolbar"
      >
        {canReact && (
          <S.ToolButton
            aria-label="Add a reaction"
            disabled={busy}
            onClick={() => onMenu(message.id, 'emoji')}
            title="Add a reaction"
            type="button"
          >
            <SmilePlus size={15} />
          </S.ToolButton>
        )}
        {canTogglePin && (
          <S.ToolButton
            aria-label={pinned ? 'Unpin message' : 'Pin message'}
            disabled={busy}
            onClick={handlePin}
            tabIndex={canReact ? -1 : 0}
            title={pinned ? 'Unpin' : 'Pin to the top of the conversation'}
            type="button"
          >
            {pinned ? <PinOff size={14} /> : <Pin size={14} />}
          </S.ToolButton>
        )}
        {canEdit && (
          <S.ToolButton
            aria-label="Edit message"
            disabled={busy}
            onClick={() => {
              onMenu(message.id, null);
              onEdit(message.id);
            }}
            tabIndex={canReact || canTogglePin ? -1 : 0}
            title="Edit"
            type="button"
          >
            <Pencil size={14} />
          </S.ToolButton>
        )}
        {canEdit && (
          <S.ToolButton
            $danger
            aria-label="Delete message"
            disabled={busy}
            onClick={() => onMenu(message.id, 'delete')}
            tabIndex={-1}
            title="Delete"
            type="button"
          >
            <Trash2 size={14} />
          </S.ToolButton>
        )}
      </S.Toolbar>
    );
  };

  const renderText = () => {
    if (deleted) return <p>{own ? 'You deleted this message.' : 'This message was deleted.'}</p>;
    if (editing)
      return (
        <Editor
          busy={busy}
          canBeEmpty={!!images.length}
          onCancel={() => onEdit(null)}
          onSave={handleSave}
          people={taggable}
          text={message.text}
        />
      );
    // A message of pictures alone has no line of words to leave room for
    return message.text ? <p>{renderWords()}</p> : null;
  };

  // The names the server recorded as tagged stand out and lead to that player; any other @ is plain text
  const renderMentions = () => {
    if (!tagged.length) return message.text;
    const ids = new Map(tagged.map((mention) => [mention.username.toLowerCase(), mention.id]));
    return splitMentions(
      message.text,
      tagged.map((mention) => mention.username),
    ).map((part, index) => {
      const id = part.isMention ? ids.get(part.text.slice(1).toLowerCase()) : undefined;
      return id === undefined ? (
        part.text
      ) : (
        <S.Mention $me={id === viewerId} $own={own} key={index} to={`/profile/${id}`}>
          {part.text}
        </S.Mention>
      );
    });
  };

  const renderVideo = () =>
    videoId ? (
      <S.Video>
        <iframe
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
          src={`https://www.youtube.com/embed/${encodeURIComponent(videoId)}`}
          title="YouTube video player"
        />
      </S.Video>
    ) : null;

  // A web address in the words is a link that opens in a new tab, as in a post
  const renderWords = () => <S.Links $own={own}>{renderMentions()}</S.Links>;

  return (
    <S.Bubble
      $open={!!menu}
      $own={own}
      data-highlighted={highlighted || undefined}
      data-message={message.id}
      data-tagged={forViewer || undefined}
    >
      <S.AvatarLink aria-hidden="true" tabIndex={-1} to={`/profile/${message.user_id}`}>
        <PlayerAvatar avatar={message.avatar} name={message.username} size={28} />
      </S.AvatarLink>
      <S.BubbleBody
        $deleted={deleted}
        $editing={editing}
        $flash={highlighted}
        $own={own}
        $tagged={forViewer}
        onClick={handleBodyClick}
        onKeyDown={handleBodyKeyDown}
        ref={body}
      >
        <header>
          <S.ProfileLink to={`/profile/${message.user_id}`}>{message.username}</S.ProfileLink>
          {tribe && (
            <S.Badge $tone={own && !deleted ? 'dark' : 'neutral'} style={{fontSize: 10, padding: '3px 7px'}}>
              {tribe}
            </S.Badge>
          )}
          {pinned && (
            <S.PinMark $own={own} title={`Pinned by ${message.pinned?.username}`}>
              <Pin size={10} /> Pinned
            </S.PinMark>
          )}
        </header>
        {renderText()}
        {renderVideo()}
        {!!images.length && <Pictures images={images} onView={onView} username={message.username} />}
        <small>
          {message.delivery_status ? (
            <span role="status">
              {message.delivery_status === 'sending' ? 'Sending…' : 'Not confirmed · retry above'}
            </span>
          ) : (
            date(message.created_at)
          )}
          {message.edited_at && !deleted && <span title={`Edited ${date(message.edited_at)}`}> · edited</span>}
        </small>
        {hasActions && renderActions()}
      </S.BubbleBody>
      {!!reactions.length && (
        <S.Reactions $own={own} aria-label="Reactions">
          {reactions.map((reaction) => {
            const mine = reacted(reaction.emoji);
            const people = listed(
              reaction.user_ids.map((id) => (id === viewerId ? 'You' : (names.get(id) ?? 'Someone'))),
            );
            return (
              <S.Reaction
                $mine={mine}
                aria-label={`${people} reacted with ${reaction.emoji}`}
                aria-pressed={mine}
                disabled={busy || !canReact}
                key={reaction.emoji}
                onClick={() => handleReact(reaction.emoji)}
                title={`${people} reacted with ${reaction.emoji}`}
                type="button"
              >
                <span>{reaction.emoji}</span>
                {reaction.user_ids.length}
              </S.Reaction>
            );
          })}
        </S.Reactions>
      )}
    </S.Bubble>
  );
};

// The page redraws every second for its countdowns. A message only needs to when something about it changed.
export default memo(Message);
