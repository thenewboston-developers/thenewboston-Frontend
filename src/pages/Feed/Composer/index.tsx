import {ClipboardEvent, DragEvent, KeyboardEvent, useRef, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {Form, Formik, FormikHelpers} from 'formik';
import {ImagePlus, Send} from 'lucide-react';

import EmojiPicker from 'components/EmojiPicker';
import Loader from 'components/Loader';
import {MAX_POST_IMAGES} from 'constants/general';
import {createPost, sendPost} from 'dispatchers/posts';
import usePostImages from 'hooks/usePostImages';
import {getSelf} from 'selectors/state';
import {AppDispatch} from 'types';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';
import {sendFeedTyping} from 'utils/directMessages';
import {handleFormikAPIError} from 'utils/forms';
import {getPostImagesErrorMessage} from 'utils/postImages';
import {displayErrorToast} from 'utils/toasts';

import * as S from './Styles';

interface ComposerProps {
  onSent(): void;
}

interface FormValues {
  content: string;
}

interface DraftProps {
  autoFocus: boolean;
  // Where the text is kept until it is sent, so a reload or a look at another page does not lose it
  storageKey: string;
  onSent(restoreFocus: boolean): void;
}

const loadText = (storageKey: string): string => {
  try {
    return sessionStorage.getItem(storageKey) ?? '';
  } catch {
    return '';
  }
};

const saveText = (storageKey: string, text: string) => {
  try {
    if (text) sessionStorage.setItem(storageKey, text);
    else sessionStorage.removeItem(storageKey);
  } catch {
    // The text is only kept while the page is open then
  }
};

const Draft = ({autoFocus, onSent, storageKey}: DraftProps) => {
  const {addImages, failedImageKey, images, moveImage, removeImage, uploadImages, uploadedImageKeys, uploadProgress} =
    usePostImages();
  const [initialValues] = useState<FormValues>(() => ({content: loadText(storageKey)}));
  const [isDropTarget, setIsDropTarget] = useState(false);
  const dispatch = useDispatch<AppDispatch>();
  const field = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);

  const addFiles = (files: FileList | null) => {
    if (!files?.length || field.current?.readOnly) return;
    const selected = Array.from(files);
    if (!selected.some((file) => file.type.startsWith('image/'))) {
      displayErrorToast('Only images can be added to a post');
      return;
    }
    addImages(selected);
    field.current?.focus();
  };

  const handleDragLeave = (event: DragEvent<HTMLFormElement>) => {
    // Going from one part of the form to another leaves the first part, not the form
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDropTarget(false);
  };

  const handleDragOver = (event: DragEvent<HTMLFormElement>) => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    setIsDropTarget(true);
  };

  const handleDrop = (event: DragEvent<HTMLFormElement>) => {
    setIsDropTarget(false);
    if (!event.dataTransfer.files.length) return;
    event.preventDefault();
    addFiles(event.dataTransfer.files);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>, submit: () => void) => {
    // The mention picker gets first use of Enter to complete a username.
    if (event.target !== field.current || event.defaultPrevented || event.key !== 'Enter') return;
    if (event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    if (!event.repeat) submit();
  };

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(event.clipboardData.files);
    if (!files.some((file) => file.type.startsWith('image/'))) return;
    event.preventDefault();
    if (!event.currentTarget.readOnly) addImages(files);
  };

  const handleSent = () => {
    saveText(storageKey, '');
    onSent(document.activeElement === field.current || document.activeElement === document.body);
  };

  const handleSubmit = async ({content}: FormValues, helpers: FormikHelpers<FormValues>) => {
    if (!content.trim() && !images.length) return;

    // Text is on its way right after Enter, the conversation shows it and what becomes of it
    if (!images.length) {
      dispatch(sendPost(content));
      handleSent();
      return;
    }

    try {
      const imageIds = await uploadImages();
      if (!imageIds) return;
      // Let the API resolve mentions from the submitted text, even when a lookup is still in flight.
      await dispatch(createPost({content, image_ids: imageIds}));
    } catch (error) {
      const message = getPostImagesErrorMessage(error);
      if (message) displayErrorToast(message);
      else handleFormikAPIError(error, helpers, 'Error creating post');
      return;
    }
    if (field.current) handleSent();
    // The page was left in the meantime, where it can have been opened again to write something else
    else if (loadText(storageKey) === content) saveText(storageKey, '');
  };

  const openPicker = () => picker.current?.click();

  return (
    <Formik initialValues={initialValues} onSubmit={handleSubmit}>
      {({errors, isSubmitting, setFieldValue, submitForm, touched, values}) => {
        const canSend = !isSubmitting && (!!values.content.trim() || !!images.length);

        const setContent = (_field: string, content: string) => {
          saveText(storageKey, content);
          setFieldValue('content', content);
          // Clearing the field is not writing a post
          if (content.trim()) sendFeedTyping();
        };

        return (
          <Form
            {...analyticsArea('post_form')}
            aria-label="New post"
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onKeyDown={(event) => handleKeyDown(event, () => canSend && submitForm())}
          >
            <S.Previews
              disabled={isSubmitting}
              failedImageKey={failedImageKey}
              images={images}
              onAddClick={openPicker}
              onMove={moveImage}
              onRemove={removeImage}
              uploadedImageKeys={uploadedImageKeys}
              uploadProgress={uploadProgress}
            />
            <S.Bar $isDropTarget={isDropTarget}>
              {isDropTarget && (
                <S.DropHint>
                  <ImagePlus aria-hidden size={18} /> Drop images to add them to your post
                </S.DropHint>
              )}
              <input
                accept="image/*"
                disabled={isSubmitting}
                hidden
                multiple
                onChange={(event) => {
                  addFiles(event.target.files);
                  event.target.value = '';
                }}
                ref={picker}
                type="file"
              />
              <S.Attach
                {...analyticsTarget('add_images')}
                aria-label="Add images"
                disabled={isSubmitting || images.length >= MAX_POST_IMAGES}
                onClick={openPicker}
                title="Add images"
                type="button"
              >
                <ImagePlus aria-hidden size={21} />
              </S.Attach>
              <S.Textarea
                ariaLabel="Write a post"
                autoFocus={autoFocus}
                autoGrow
                errors={errors}
                name="content"
                onChange={(event) => setContent('content', event.target.value)}
                onPaste={handlePaste}
                placeholder="Post in #general"
                readOnly={isSubmitting}
                textareaRef={field}
                touched={touched}
                value={values.content}
              />
              <EmojiPicker
                anchorRef={field}
                disabled={isSubmitting}
                displayMode="toolbar"
                field="content"
                inputRef={field}
                setFieldValue={setContent}
                value={values.content}
              />
              <S.Send
                {...analyticsTarget('publish_post')}
                aria-label={isSubmitting ? 'Sending post' : 'Send post'}
                disabled={!canSend}
                title="Send post (Enter). Shift+Enter for a new line."
                type="submit"
              >
                {isSubmitting ? <Loader size={18} /> : <Send aria-hidden size={18} />}
              </S.Send>
              {!!values.content.trim() && (
                <S.KeyHint aria-hidden>
                  <kbd>Enter</kbd> to send · <kbd>Shift</kbd> + <kbd>Enter</kbd> for a new line
                </S.KeyHint>
              )}
            </S.Bar>
          </Form>
        );
      }}
    </Formik>
  );
};

// Each successful post starts a fresh draft, releasing previews, upload state and mention suggestions together.
const Composer = ({onSent}: ComposerProps) => {
  const [draft, setDraft] = useState({autoFocus: false, id: 0});
  const self = useSelector(getSelf);

  const handleSent = (autoFocus: boolean) => {
    setDraft(({id}) => ({autoFocus, id: id + 1}));
    onSent();
  };

  return <Draft autoFocus={draft.autoFocus} key={draft.id} onSent={handleSent} storageKey={`feedDraft:${self.id}`} />;
};

export default Composer;
