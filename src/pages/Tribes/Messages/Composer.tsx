import {ChangeEvent, ClipboardEvent, FormEvent, KeyboardEvent, useEffect, useRef, useState} from 'react';
import {ImagePlus, Send} from 'lucide-react';

import {TribesAction, TribesMessage} from 'types/tribes';
import {captureGameplayEvent} from 'utils/gameplayAnalytics';

import {forgetWords, useWords} from './drafts';
import MentionField, {Taggable} from './MentionField';
import * as S from './Styles';
import {keysOf, MessageImages, PICTURE_TYPES} from './useMessageImages';

export interface ComposerProps {
  act: TribesAction;
  // The pictures picked for the message. They are shown above the field, at the foot of the conversation.
  attachments: MessageImages;
  busy: boolean;
  // False without a tribe and once the tournament has ended
  canMessage: boolean;
  // The conversation the message is written in. Its draft waits under this name while the player is elsewhere.
  conversation: string;
  // What is said under the field
  hint: string;
  // The most pictures a message can show. Zero when the server takes none.
  maxImages: number;
  // The latest messages of the game, which show when a message on its way has arrived
  messages: TribesMessage[];
  people: Taggable[];
  placeholder: string;
  recipientId: number | undefined;
  // The tournament and the viewer's place in it. A message sent in another one is none of this field's business.
  scope: string;
}

// Where a message is written: its words, its pictures and the emoji put into it. Pictures are picked, pasted or
// dropped on the conversation, and are uploaded when the message is sent. Until then the message is a draft, which
// waits while the player looks elsewhere in the game.
const Composer = ({
  act,
  attachments,
  busy,
  canMessage,
  conversation,
  hint,
  maxImages,
  messages,
  people,
  placeholder,
  recipientId,
  scope,
}: ComposerProps) => {
  const [draft, setDraft] = useWords(conversation);
  const [sending, setSending] = useState(false);
  const block = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const latest = useRef({attachments, draft});
  latest.current = {attachments, draft};
  const mounted = useRef(true);
  const picker = useRef<HTMLInputElement>(null);
  // The words and pictures of the message that was last handed over for sending
  const sent = useRef<{keys: string; text: string} | null>(null);
  const submitted = useRef<{recipientId: number; requestId: string; scope: string; text: string} | null>(null);
  const full = attachments.images.length >= maxImages;
  const working = busy || sending;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // A lost POST response can be confirmed by a later poll. Clear only the original submitted draft then.
  useEffect(() => {
    const pendingMessage = messages.find((message) => message.delivery_status && message.request_id);
    if (pendingMessage) {
      submitted.current = {
        recipientId: pendingMessage.to_tribe_id,
        requestId: pendingMessage.request_id!,
        scope,
        text: pendingMessage.text,
      };
      return;
    }
    const confirmed = submitted.current;
    if (!confirmed || confirmed.scope !== scope) return;
    if (!messages.some((message) => message.request_id === confirmed.requestId)) return;
    const {attachments: pictures, draft: words} = latest.current;
    if (confirmed.recipientId === recipientId && words.trim() === confirmed.text) {
      setDraft('');
      if (sent.current) pictures.clear(sent.current.keys);
    }
    submitted.current = null;
  }, [messages, recipientId, scope, setDraft]);

  const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
    attachments.add(Array.from(event.target.files ?? []));
    // Lets the same file be picked again after its picture was removed
    event.target.value = '';
    field.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  };

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(event.clipboardData?.files ?? []);
    if (!maxImages || !files.some((file) => file.type.startsWith('image/'))) return;
    // A copied picture often comes with its address or description as text, which is not what was pasted
    event.preventDefault();
    attachments.add(files);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canMessage) {
      captureGameplayEvent('game_action_blocked', 'tribes', {action: 'message', reason: 'permission_denied'});
      return;
    }
    if (working) return;
    const form = event.currentTarget;
    // A message has words, pictures or both
    if (!draft.trim() && !attachments.images.length) {
      captureGameplayEvent('game_action_blocked', 'tribes', {action: 'message', reason: 'validation'});
      form.reportValidity?.();
      return;
    }
    const keys = keysOf(attachments.images);
    const text = draft;
    setSending(true);
    try {
      const imageIds = attachments.images.length ? await attachments.send() : [];
      if (!imageIds || !mounted.current) return;
      sent.current = {keys, text: text.trim()};
      const done = await act('message', {
        text,
        to_tribe_id: recipientId ?? null,
        ...(imageIds.length ? {image_ids: imageIds} : {}),
      });
      if (!done) return;
      // The draft goes with the message, also when the player has gone elsewhere in the meantime. Whatever was
      // typed or picked while it was on its way stays.
      forgetWords(conversation, text);
      attachments.clear(keys);
    } finally {
      if (mounted.current) setSending(false);
    }
  };

  return (
    <S.Composer ref={block}>
      <S.Form onSubmit={handleSubmit}>
        <S.Fieldset $inline disabled={!canMessage}>
          <S.Field>
            <span className="sr-only">Your message</span>
            <MentionField
              aria-label="Your message"
              field={field}
              maxLength={2000}
              name="text"
              onChange={(event) => setDraft(event.target.value)}
              onInsert={setDraft}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              people={people}
              placeholder={placeholder}
              required={!attachments.images.length}
              value={draft}
            />
          </S.Field>
          <S.Button disabled={!canMessage || working} type="submit">
            <Send size={15} />
            Send message
          </S.Button>
        </S.Fieldset>
      </S.Form>
      <S.ComposerFoot>
        <S.ComposerTools>
          {maxImages > 0 && (
            <>
              <S.ComposerTool
                aria-label="Add pictures"
                disabled={!canMessage || working || full}
                onClick={() => picker.current?.click()}
                title={full ? `A message can show up to ${maxImages} pictures` : 'Add pictures'}
                type="button"
              >
                <ImagePlus size={18} />
              </S.ComposerTool>
              <input
                accept={PICTURE_TYPES.join(',')}
                aria-hidden
                hidden
                multiple
                onChange={handleFiles}
                ref={picker}
                tabIndex={-1}
                type="file"
              />
            </>
          )}
          <S.EmojiPicker
            anchorRef={block}
            disabled={!canMessage}
            displayMode="toolbar"
            field="text"
            inputRef={field}
            setFieldValue={(_, value) => setDraft(value)}
            value={draft}
          />
        </S.ComposerTools>
        <S.Hint>{hint}</S.Hint>
      </S.ComposerFoot>
    </S.Composer>
  );
};

export default Composer;
