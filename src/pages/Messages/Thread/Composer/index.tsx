import {ChangeEvent, KeyboardEvent, useLayoutEffect, useRef, useState} from 'react';
import {useSelector} from 'react-redux';
import {Coins, Send} from 'lucide-react';

import EmojiPicker from 'components/EmojiPicker';
import {useIsMobile} from 'hooks';
import {getSelf} from 'selectors/state';
import {SFC} from 'types';
import {DirectMessageTransfer} from 'types/directMessages';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';
import {getDraftKey, MESSAGE_MAX_LENGTH, sendTyping} from 'utils/directMessages';

import {loadDraft, saveDraft} from '../../utils';

import SendCoins from './SendCoins';
import * as S from './Styles';

export type ComposerProps = {
  onSend(content: string, transfer?: DirectMessageTransfer): void;
  username: string;
} & ({roomId: number; userId?: never} | {roomId?: never; userId: number});

// The count of what is left to write shows up this close to the limit
const COUNT_FROM = 200;

/**
 * Where a message is written. Enter sends it, Shift+Enter starts a new line. What is written is kept until it is
 * sent, so a reload or a look at another conversation does not lose it.
 */
const Composer: SFC<ComposerProps> = ({className, onSend, roomId, userId, username}) => {
  const self = useSelector(getSelf);
  const storageKey = roomId === undefined ? getDraftKey(self.id, userId) : `roomDraft:${self.id}:${roomId}`;
  const [content, setContent] = useState(() => loadDraft(storageKey));
  const [isSendingCoins, setIsSendingCoins] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const canMessageMember = userId !== undefined && userId !== self.id;
  const field = useRef<HTMLTextAreaElement>(null);
  const isMobile = useIsMobile();
  const left = MESSAGE_MAX_LENGTH - content.length;
  const placeholder = userId === self.id ? 'Write a note to yourself' : `Message ${username}`;
  const text = content.trim();

  // As tall as the text, up to the height the styles allow
  useLayoutEffect(() => {
    const element = field.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${element.scrollHeight}px`;
  }, [content]);

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    update(event.target.value);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    if (!event.repeat) send();
  };

  const send = () => {
    if (!text || isSendingCoins) return;
    onSend(text);
    update('', false);
    field.current?.focus();
  };

  const sendCoins = (note: string, transfer: DirectMessageTransfer) => {
    onSend(note, transfer);
    setIsSendingCoins(false);
    update('', false);
  };

  const update = (value: string, isTyping = true) => {
    const next = value.slice(0, MESSAGE_MAX_LENGTH);
    setContent(next);
    saveDraft(storageKey, next);
    if (canMessageMember && isTyping && next.trim()) sendTyping(userId);
  };

  return (
    <S.Bar {...analyticsArea('message_form')} className={className} ref={bar}>
      <S.Textarea
        aria-label={placeholder}
        autoFocus={!isMobile}
        maxLength={MESSAGE_MAX_LENGTH}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        ref={field}
        rows={1}
        value={content}
      />
      {canMessageMember ? (
        <S.CoinButton
          {...analyticsTarget('open_send_coins')}
          aria-haspopup="dialog"
          aria-label="Send coins"
          onClick={() => setIsSendingCoins(true)}
          title="Send coins"
          type="button"
        >
          <Coins aria-hidden size={20} />
        </S.CoinButton>
      ) : null}
      <EmojiPicker
        anchorRef={bar}
        displayMode="toolbar"
        field="content"
        inputRef={field}
        setFieldValue={(_field, value) => update(value)}
        value={content}
      />
      <S.Send
        {...analyticsTarget('send_message')}
        aria-label="Send message"
        disabled={!text}
        onClick={send}
        title="Send message (Enter). Shift+Enter for a new line."
        type="button"
      >
        <Send aria-hidden size={18} />
      </S.Send>
      {/* Floats over the corner of the field, so nothing moves when it appears */}
      {left <= COUNT_FROM ? <S.Count $isFull={left === 0}>{left} left</S.Count> : null}
      {canMessageMember && isSendingCoins ? (
        <SendCoins close={() => setIsSendingCoins(false)} draft={content} onSend={sendCoins} username={username} />
      ) : null}
    </S.Bar>
  );
};

export default Composer;
