import {ChangeEvent, ClipboardEvent, DragEvent, KeyboardEvent, useLayoutEffect, useRef, useState} from 'react';
import {useSelector} from 'react-redux';
import {Coins, ImagePlus, Send} from 'lucide-react';

import EmojiPicker from 'components/EmojiPicker';
import Loader from 'components/Loader';
import {MAX_POST_IMAGES} from 'constants/general';
import {useIsMobile} from 'hooks';
import usePostImages from 'hooks/usePostImages';
import {getSelf} from 'selectors/state';
import {PostImage, SFC} from 'types';
import {DirectMessageTransfer} from 'types/directMessages';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';
import {getDraftKey, MESSAGE_MAX_LENGTH, sendTyping} from 'utils/directMessages';
import {isSendKey} from 'utils/textFields';
import {displayErrorToast} from 'utils/toasts';

import {loadDraft, saveDraft} from '../../utils';

import SendCoins from './SendCoins';
import * as S from './Styles';

export type ComposerProps = {
  // The images have been uploaded by then. Only a message of a channel or a group has any.
  onSend(content: string, transfer?: DirectMessageTransfer, images?: PostImage[]): void;
  username: string;
} & ({roomId: number; userId?: never} | {roomId?: never; userId: number});

// The count of what is left to write shows up this close to the limit
const COUNT_FROM = 200;

/**
 * Where a message is written. Enter sends it, Shift+Enter starts a new line. On a phone, whose keyboard has no
 * Shift+Enter, Enter starts a new line and the button sends. What is written is kept until it is sent, so a reload
 * or a look at another conversation does not lose it.
 *
 * A message of a channel or a group can carry images, which are picked, pasted or dropped onto the form.
 */
const Composer: SFC<ComposerProps> = ({className, onSend, roomId, userId, username}) => {
  const self = useSelector(getSelf);
  const storageKey = roomId === undefined ? getDraftKey(self.id, userId) : `roomDraft:${self.id}:${roomId}`;
  const [content, setContent] = useState(() => loadDraft(storageKey));
  const [isDropTarget, setIsDropTarget] = useState(false);
  const [isSendingCoins, setIsSendingCoins] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const {
    addImages,
    clearImages,
    failedImageKey,
    getUploadedImage,
    images,
    moveImage,
    removeImage,
    uploadImages,
    uploadedImageKeys,
    uploadProgress,
  } = usePostImages([], {noun: 'message', roomId});
  const bar = useRef<HTMLDivElement>(null);
  const canAddImages = roomId !== undefined;
  const canMessageMember = userId !== undefined && userId !== self.id;
  const field = useRef<HTMLTextAreaElement>(null);
  const isMobile = useIsMobile();
  const left = MESSAGE_MAX_LENGTH - content.length;
  const picker = useRef<HTMLInputElement>(null);
  const placeholder = userId === self.id ? 'Write a note to yourself' : `Message ${username}`;
  const text = content.trim();

  // As tall as the text, up to the height the styles allow
  useLayoutEffect(() => {
    const element = field.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${element.scrollHeight}px`;
  }, [content]);

  const addFiles = (files: File[]) => {
    if (!canAddImages || isUploading || !files.length) return;
    if (!files.some((file) => file.type.startsWith('image/'))) {
      displayErrorToast('Only images can be added to a message');
      return;
    }
    addImages(files);
    field.current?.focus();
  };

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    update(event.target.value);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    // Going from one part of the form to another leaves the first part, not the form
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDropTarget(false);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!canAddImages || !event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    setIsDropTarget(true);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    setIsDropTarget(false);
    if (!canAddImages || !event.dataTransfer.files.length) return;
    event.preventDefault();
    addFiles(Array.from(event.dataTransfer.files));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!isSendKey(event)) return;
    event.preventDefault();
    if (!event.repeat) send();
  };

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(event.clipboardData.files);
    if (!canAddImages || !files.some((file) => file.type.startsWith('image/'))) return;
    // A copied image often comes with its address or description as text, which is not what was pasted
    event.preventDefault();
    addFiles(files);
  };

  const openPicker = () => picker.current?.click();

  const send = async () => {
    if ((!text && !images.length) || isSendingCoins || isUploading) return;

    if (images.length) {
      // The images go first, one request each. What fails is marked on its preview, and nothing is sent.
      setIsUploading(true);
      const imageIds = await uploadImages();
      setIsUploading(false);
      if (!imageIds) return;
      onSend(
        text,
        undefined,
        imageIds.map(getUploadedImage).filter((image): image is PostImage => !!image),
      );
      clearImages();
    } else {
      onSend(text);
    }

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
    <S.Form
      {...analyticsArea('message_form')}
      className={className}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {images.length ? (
        <S.Previews
          disabled={isUploading}
          failedImageKey={failedImageKey}
          images={images}
          onAddClick={openPicker}
          onMove={moveImage}
          onRemove={removeImage}
          uploadedImageKeys={uploadedImageKeys}
          uploadProgress={uploadProgress}
        />
      ) : null}
      <S.Bar $isDropTarget={isDropTarget} ref={bar}>
        {isDropTarget ? (
          <S.DropHint>
            <ImagePlus aria-hidden size={18} /> Drop images to add them to your message
          </S.DropHint>
        ) : null}
        <S.Textarea
          aria-label={placeholder}
          autoFocus={!isMobile}
          maxLength={MESSAGE_MAX_LENGTH}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder={placeholder}
          readOnly={isUploading}
          ref={field}
          rows={1}
          value={content}
        />
        {canAddImages ? (
          <>
            <input
              accept="image/jpeg,image/png,image/webp"
              disabled={isUploading}
              hidden
              multiple
              onChange={(event) => {
                addFiles(Array.from(event.target.files ?? []));
                // Lets the same file be picked again after its preview was removed
                event.target.value = '';
              }}
              ref={picker}
              type="file"
            />
            <S.CoinButton
              {...analyticsTarget('add_images')}
              aria-label="Add images"
              disabled={isUploading || images.length >= MAX_POST_IMAGES}
              onClick={openPicker}
              title="Add images"
              type="button"
            >
              <ImagePlus aria-hidden size={20} />
            </S.CoinButton>
          </>
        ) : null}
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
          aria-label={isUploading ? 'Sending message' : 'Send message'}
          disabled={(!text && !images.length) || isUploading}
          onClick={send}
          title="Send message (Enter). Shift+Enter for a new line."
          type="button"
        >
          {isUploading ? <Loader size={18} /> : <Send aria-hidden size={18} />}
        </S.Send>
        {/* Floats over the corner of the field, so nothing moves when it appears */}
        {left <= COUNT_FROM ? <S.Count $isFull={left === 0}>{left} left</S.Count> : null}
        {canMessageMember && isSendingCoins ? (
          <SendCoins close={() => setIsSendingCoins(false)} draft={content} onSend={sendCoins} username={username} />
        ) : null}
      </S.Bar>
    </S.Form>
  );
};

export default Composer;
