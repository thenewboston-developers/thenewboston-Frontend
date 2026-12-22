import {ChangeEvent, ClipboardEvent, KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {Formik, FormikHelpers, FormikProps} from 'formik';
import {AtSign, ChevronDown, ImagePlus, ImageUp} from 'lucide-react';

import Button, {ButtonType} from 'components/Button';
import EmojiPicker from 'components/EmojiPicker';
import PostImagesInput from 'components/PostImagesInput';
import {MAX_POST_IMAGES} from 'constants/general';
import {createPost, updatePost} from 'dispatchers/posts';
import {ToastType} from 'enums';
import {usePostImages} from 'hooks';
import {getSelf} from 'selectors/state';
import {AppDispatch, Post, SFC, UserReadSerializer} from 'types';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';
import {getDirectMessageError, MESSAGE_MAX_LENGTH} from 'utils/directMessages';
import {handleFormikAPIError} from 'utils/forms';
import {getPostImagesErrorMessage} from 'utils/postImages';
import {insertText, moveCaret} from 'utils/textFields';
import {displayErrorToast, displayToast} from 'utils/toasts';
import {extractYouTubeVideoId} from 'utils/youtube';

import * as S from './Styles';
import usePostChannel from './usePostChannel';

export interface PostModalProps {
  close(): void;
  feedDraft?: string;
  post?: Post;
}

interface FormValues {
  content: string;
}

const hasFiles = (event: DragEvent): boolean => Array.from(event.dataTransfer?.types || []).includes('Files');

/**
 * The form a post is written and edited in. It is laid out like the post it makes: the author, the text, the images.
 * Images are picked, pasted or dropped anywhere on the page, and put in order by dragging them.
 */
const PostModal: SFC<PostModalProps> = ({className, close, feedDraft, post}) => {
  const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [mentionedUsers, setMentionedUsers] = useState<UserReadSerializer[]>(post?.mentioned_users || []);
  const destination = usePostChannel(!!post, feedDraft !== undefined);
  const {channel} = destination;
  // A post of a channel is a message of it, so its images are uploaded to the channel
  const {
    addImages,
    failedImageKey,
    hasImageChanges,
    images,
    moveImage,
    removeImage,
    uploadImages,
    uploadedImageKeys,
    uploadProgress,
  } = usePostImages(post?.images, {roomId: channel?.id});
  const addFilesRef = useRef<(files: File[]) => void>(() => undefined);
  const dispatch = useDispatch<AppDispatch>();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formikRef = useRef<FormikProps<FormValues>>(null);
  const hasClosedRef = useRef(false);
  const keepEditingRef = useRef<HTMLButtonElement>(null);
  const self = useSelector(getSelf);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const wasConfirmingDiscardRef = useRef(false);

  const initialValues = useMemo(
    (): FormValues => ({content: post?.content ?? feedDraft ?? ''}),
    [feedDraft, post?.content],
  );

  const canAddImages = images.length < MAX_POST_IMAGES;
  const imageRestriction = `A post can have up to ${MAX_POST_IMAGES} images`;

  const channelError = ({content}: FormValues) => {
    if (!channel) return null;
    if (content.length <= MESSAGE_MAX_LENGTH) return null;
    const excess = Array.from(content.trim()).length - MESSAGE_MAX_LENGTH;
    return excess > 0 ? `Shorten your post by ${excess} ${excess === 1 ? 'character' : 'characters'}.` : null;
  };

  // A post has text, images or both
  const hasContent = (values: FormValues): boolean => !!values.content.trim() || images.length > 0;

  // Whether closing the form would lose something
  const hasChanges = (values: FormValues): boolean => {
    return post || feedDraft !== undefined
      ? values.content !== initialValues.content || hasImageChanges
      : hasContent(values);
  };

  const addFiles = (files: File[]) => {
    const imageFiles = files.filter((file) => file.type.startsWith('image/'));

    if (!imageFiles.length) {
      if (files.length) displayErrorToast('Only images can be added to a post');
      return;
    }

    if (formikRef.current?.isSubmitting) return;
    addImages(imageFiles);
  };

  useEffect(() => {
    addFilesRef.current = addFiles;
  });

  useEffect(() => {
    setMentionedUsers(post?.mentioned_users || []);
  }, [post]);

  // The question takes the focus, and gives it back to the text when the answer is to keep editing
  useEffect(() => {
    if (isConfirmingDiscard) keepEditingRef.current?.focus();
    else if (wasConfirmingDiscardRef.current) textareaRef.current?.focus();
    wasConfirmingDiscardRef.current = isConfirmingDiscard;
  }, [isConfirmingDiscard]);

  // Files can be dropped anywhere on the page while the form is open. A drop next to the form would otherwise make
  // the browser open the file and throw the post away.
  useEffect(() => {
    let depth = 0;

    const handleDragEnter = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth += 1;
      setIsDraggingFiles(true);
    };

    const handleDragLeave = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth = Math.max(0, depth - 1);
      if (!depth) setIsDraggingFiles(false);
    };

    const handleDragOver = (event: DragEvent) => {
      if (hasFiles(event)) event.preventDefault();
    };

    const handleDrop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth = 0;
      setIsDraggingFiles(false);
      addFilesRef.current(Array.from(event.dataTransfer?.files || []));
    };

    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('drop', handleDrop);

    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('drop', handleDrop);
    };
  }, []);

  // On a phone the form fills the screen. It follows the part of the screen the keyboard leaves free, so the tools
  // and the button to post stay in view while typing.
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;

    const root = document.documentElement;

    const updateViewport = () => {
      root.style.setProperty('--post-form-height', `${viewport.height}px`);
      root.style.setProperty('--post-form-top', `${viewport.offsetTop}px`);
    };

    updateViewport();
    viewport.addEventListener('resize', updateViewport);
    viewport.addEventListener('scroll', updateViewport);

    return () => {
      viewport.removeEventListener('resize', updateViewport);
      viewport.removeEventListener('scroll', updateViewport);
      root.style.removeProperty('--post-form-height');
      root.style.removeProperty('--post-form-top');
    };
  }, []);

  // The form is closed once. A post that is discarded while it is being sent would otherwise close the form a second
  // time when the request ends, and closing is a toggle for the buttons that open the form.
  const closeForm = () => {
    if (hasClosedRef.current) return;
    hasClosedRef.current = true;
    close();
  };

  // Closing asks first when there is something to lose. Asking again (Escape, a click next to the form) keeps it.
  const handleClose = () => {
    if (isConfirmingDiscard) {
      setIsConfirmingDiscard(false);
      return;
    }

    const formik = formikRef.current;

    if (formik && (formik.isSubmitting || hasChanges(formik.values))) {
      setIsConfirmingDiscard(true);
      return;
    }

    closeForm();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(event.target.files || []));
    // Lets the same file be picked again after its image was removed
    event.target.value = '';
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>, formik: FormikProps<FormValues>) => {
    if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey) || event.defaultPrevented) return;
    event.preventDefault();
    if (canSubmit(formik)) formik.submitForm();
  };

  const handleMentionClick = (formik: FormikProps<FormValues>) => {
    const textarea = textareaRef.current;
    const {content} = formik.values;
    const start = textarea && textarea.value === content ? textarea.selectionStart : content.length;
    const needsSpace = start > 0 && !/\s/.test(content[start - 1]);
    const insertion = insertText(textarea, content, `${needsSpace ? ' ' : ''}@`);

    formik.setFieldValue('content', insertion.value);
    moveCaret(() => textareaRef.current, insertion.caret);
  };

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(event.clipboardData?.files || []);
    if (!files.some((file) => file.type.startsWith('image/'))) return;

    // A copied image often comes with its address or description as text, which is not what was pasted
    event.preventDefault();
    addFiles(files);
  };

  const handleSubmit = async (values: FormValues, helpers: FormikHelpers<FormValues>): Promise<void> => {
    if (!destination.ready || channelError(values) || !hasContent(values)) return;
    if (channel) {
      // An image that failed is marked on its preview, and nothing is posted
      const imageIds = await uploadImages();
      if (!imageIds) return;

      try {
        await destination.sendToChannel(channel.id, values.content.trim(), imageIds);
        displayToast(`Posted in #${channel.name}`, ToastType.SUCCESS);
        closeForm();
      } catch (error) {
        displayErrorToast(getDirectMessageError(error, `Couldn’t post in #${channel.name}. Please try again.`));
      }
      return;
    }

    const verb = post ? 'updating' : 'creating';

    try {
      const imageIds = await uploadImages();
      if (!imageIds) return;

      const requestData = {
        content: values.content,
        // An edit that leaves the images alone does not list them, so it cannot undo a change made to them elsewhere
        ...(post && !hasImageChanges ? {} : {image_ids: imageIds}),
        // Without the list the API derives the mentions from the content
        ...(mentionedUsers.length ? {mentioned_user_ids: mentionedUsers.map((user) => user.id)} : {}),
      };

      if (post) {
        await dispatch(updatePost(post.id, requestData));
        displayToast('Post updated!', ToastType.SUCCESS);
      } else {
        await dispatch(createPost(requestData));
        displayToast('Posted in #general', ToastType.SUCCESS);
      }

      closeForm();
    } catch (error) {
      const imagesErrorMessage = getPostImagesErrorMessage(error);

      if (imagesErrorMessage) {
        displayErrorToast(imagesErrorMessage);
        return;
      }

      handleFormikAPIError(error, helpers, `Error ${verb} post`);
    }
  };

  const canSubmit = ({isSubmitting, values}: FormikProps<FormValues>): boolean => {
    return (
      !isSubmitting && destination.ready && !channelError(values) && hasContent(values) && (!post || hasChanges(values))
    );
  };

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const renderChannelPicker = (isSubmitting: boolean) => {
    if (post) return null;
    return (
      <S.ChannelPicker>
        <S.ChannelSelect
          aria-label="Post in"
          disabled={destination.loading || isSubmitting}
          onChange={(event) => destination.setSelection(event.target.value)}
          title={destination.ready ? `Post in #${channel?.name ?? 'general'}` : 'Post in'}
          value={destination.selection}
        >
          {!destination.selection && (
            <option disabled value="">
              {destination.loading ? 'Loading…' : 'Choose channel'}
            </option>
          )}
          <option value="general">#general</option>
          {destination.channels.map(({id, name}) => (
            <option key={id} value={id}>
              #{name}
            </option>
          ))}
        </S.ChannelSelect>
        <ChevronDown aria-hidden size={16} />
      </S.ChannelPicker>
    );
  };

  const renderDiscardConfirmation = () => {
    if (!isConfirmingDiscard) return null;

    return (
      <S.Discard aria-describedby="post-form-discard-text" aria-labelledby="post-form-discard-title" role="alertdialog">
        <S.DiscardCard>
          <S.DiscardTitle id="post-form-discard-title">
            {post ? 'Discard your changes?' : 'Discard this post?'}
          </S.DiscardTitle>
          <S.DiscardText id="post-form-discard-text">
            {post ? 'The post will stay as it was.' : 'What you wrote and the images you added will be lost.'}
          </S.DiscardText>
          <S.DiscardButtons>
            <S.DiscardButton
              {...analyticsTarget('keep_editing')}
              $tone="neutral"
              onClick={() => setIsConfirmingDiscard(false)}
              ref={keepEditingRef}
              type="button"
            >
              Keep editing
            </S.DiscardButton>
            <S.DiscardButton {...analyticsTarget('discard')} $tone="danger" onClick={closeForm} type="button">
              Discard
            </S.DiscardButton>
          </S.DiscardButtons>
        </S.DiscardCard>
      </S.Discard>
    );
  };

  const renderStatus = () => {
    if (uploadProgress) return `Uploading image ${uploadProgress.current} of ${uploadProgress.total}...`;
    if (images.length) return `${images.length} of ${MAX_POST_IMAGES} images`;
    return null;
  };

  const renderVideoNote = (content: string) => {
    const videoId = extractYouTubeVideoId(content);
    if (!videoId) return null;

    return (
      <S.VideoNote>
        <S.VideoThumbnail alt="" src={`https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/mqdefault.jpg`} />
        <S.VideoText>
          <S.VideoTitle>YouTube video</S.VideoTitle>
          <span>The video will play in your post.</span>
        </S.VideoText>
      </S.VideoNote>
    );
  };

  return (
    <S.Modal className={className} close={handleClose} header={post ? 'Edit post' : 'New Post'}>
      <Formik initialValues={initialValues} innerRef={formikRef} onSubmit={handleSubmit}>
        {(formik) => {
          const {errors, isSubmitting, setFieldValue, touched, values} = formik;
          const warning = channelError(values);

          return (
            <S.Form {...analyticsArea('post_form')} onKeyDown={(event) => handleKeyDown(event, formik)}>
              <S.Main inert={isConfirmingDiscard}>
                <S.Body>
                  <S.PostHeader>
                    <S.Author>
                      <S.Avatar size="40px" src={self.avatar} />
                      <S.AuthorText>
                        <S.AuthorName>{self.username}</S.AuthorName>
                        <S.AuthorNote>
                          {destination.ready && (channel ? 'Visible to signed-in users' : 'Visible to everyone')}
                        </S.AuthorNote>
                      </S.AuthorText>
                    </S.Author>
                    {renderChannelPicker(isSubmitting)}
                  </S.PostHeader>
                  {destination.failed && (
                    <S.ChannelNotice role="alert">
                      Couldn’t load your channels.{' '}
                      <S.RetryButton disabled={isSubmitting} onClick={destination.retry} type="button">
                        Try again
                      </S.RetryButton>
                    </S.ChannelNotice>
                  )}
                  <S.Textarea
                    ariaLabel="What's on your mind?"
                    autoFocus
                    autoGrow
                    errors={errors as {[field: string]: string}}
                    initialMentionedUsers={post?.mentioned_users || []}
                    mentionsEnabled={destination.ready && !channel}
                    name="content"
                    onChange={(e) => setFieldValue('content', e.target.value)}
                    onMentionedUsersChange={setMentionedUsers}
                    onPaste={handlePaste}
                    placeholder="What's on your mind?"
                    readOnly={isSubmitting}
                    textareaRef={textareaRef}
                    touched={touched as {[field: string]: boolean}}
                    value={values.content}
                  />
                  {renderVideoNote(values.content)}
                  <PostImagesInput
                    disabled={isSubmitting}
                    failedImageKey={failedImageKey}
                    images={images}
                    onAddClick={openFilePicker}
                    onMove={moveImage}
                    onRemove={removeImage}
                    uploadedImageKeys={uploadedImageKeys}
                    uploadProgress={uploadProgress}
                  />
                </S.Body>

                {warning && <S.ChannelNotice role="status">{warning}</S.ChannelNotice>}
                <S.Footer>
                  <S.Tools>
                    <S.ToolButton
                      {...analyticsTarget('add_images')}
                      aria-label="Add images"
                      disabled={!canAddImages || isSubmitting}
                      onClick={openFilePicker}
                      title={canAddImages ? 'Add images' : imageRestriction}
                      type="button"
                    >
                      <ImagePlus aria-hidden size={20} strokeWidth={2} />
                    </S.ToolButton>
                    <EmojiPicker
                      disabled={isSubmitting}
                      displayMode="toolbar"
                      field="content"
                      inputRef={textareaRef}
                      setFieldValue={setFieldValue}
                      value={values.content}
                    />
                    {!channel && (
                      <S.ToolButton
                        {...analyticsTarget('mention')}
                        aria-label="Mention someone"
                        disabled={isSubmitting}
                        onClick={() => handleMentionClick(formik)}
                        title="Mention someone"
                        type="button"
                      >
                        <AtSign aria-hidden size={20} strokeWidth={2} />
                      </S.ToolButton>
                    )}
                  </S.Tools>
                  <S.Status aria-live="polite">{renderStatus()}</S.Status>
                  <Button
                    analyticsName={post ? 'save_post' : 'publish_post'}
                    dirty={canSubmit(formik) || isSubmitting}
                    disabled={isSubmitting}
                    isSubmitting={isSubmitting}
                    isValid
                    text={post ? 'Save' : 'Post'}
                    type={ButtonType.submit}
                  />
                </S.Footer>
              </S.Main>

              <S.FileInput
                accept="image/*"
                aria-hidden
                multiple
                onChange={handleFileChange}
                ref={fileInputRef}
                tabIndex={-1}
                type="file"
              />

              {isDraggingFiles && !isConfirmingDiscard ? (
                <S.DropZone>
                  <ImageUp aria-hidden size={32} strokeWidth={1.75} />
                  <span>{canAddImages ? 'Drop images to add them' : imageRestriction}</span>
                </S.DropZone>
              ) : null}

              {renderDiscardConfirmation()}
            </S.Form>
          );
        }}
      </Formik>
    </S.Modal>
  );
};

export default PostModal;
