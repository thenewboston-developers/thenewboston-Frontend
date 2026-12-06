import {useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore} from 'react';

import {TribesMessageImageUpload} from 'types/tribes';
import {isCancellationError} from 'utils/errors';

import {useAlert} from '../notices';

import {PictureDraft, readPictures, release, subscribe, writePictures} from './drafts';

export interface PictureProgress {
  current: number;
  // The picture that is being uploaded
  key: string;
  total: number;
}

export interface MessageImages {
  add: (files: File[]) => void;
  // Takes every picture off the message. Given the pictures that were sent, only if the message still has just those.
  clear: (sent?: string) => void;
  // The picture whose upload failed when the message was last sent
  failedKey: string | null;
  images: PictureDraft[];
  progress: PictureProgress | null;
  remove: (key: string) => void;
  // Uploads the pictures the server does not have yet and answers the ids of all of them in their order, or null
  // when the message must not be sent: an upload failed, which the player was told, or the pictures were cleared
  // in the meantime.
  send: () => Promise<number[] | null>;
}

// The kinds of picture the server takes. Any other is turned away before it is uploaded.
export const PICTURE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MOST_BYTES = 10 * 1024 * 1024;

const NO_PICTURES: PictureDraft[] = [];

let count = 0;

export const keysOf = (images: PictureDraft[]) => images.map((image) => image.key).join();

// The pictures of the message being written in a conversation. They wait in its draft while the player looks
// elsewhere, and are uploaded one request at a time when it is sent. An upload that went through is not repeated
// when the message is sent again after a failure.
const useMessageImages = (
  upload: TribesMessageImageUpload | undefined,
  most: number,
  conversation: string,
): MessageImages => {
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [progress, setProgress] = useState<PictureProgress | null>(null);
  const alert = useAlert();
  const controller = useRef<AbortController | null>(null);
  const images = useSyncExternalStore(subscribe, () => readPictures(conversation)?.images ?? NO_PICTURES);

  const keep = useCallback(
    (next: PictureDraft[]) =>
      writePictures(conversation, {images: next, uploaded: readPictures(conversation)?.uploaded ?? new Map()}),
    [conversation],
  );

  const add = useCallback(
    (files: File[]) => {
      if (!files.length) return;
      const current = readPictures(conversation)?.images ?? NO_PICTURES;
      const pictures = files.filter((file) => PICTURE_TYPES.includes(file.type));
      const fitting = pictures.filter((file) => file.size <= MOST_BYTES);
      const room = Math.max(0, most - current.length);
      if (pictures.length < files.length) alert('Pictures can be JPEG, PNG or WebP files.');
      else if (fitting.length < pictures.length) alert('A picture can be up to 10 MB.');
      else if (fitting.length > room) alert(`A message can show up to ${most} pictures.`);
      const added = fitting.slice(0, room).map((file) => {
        count += 1;
        return {file, key: `picture-${count}`, url: URL.createObjectURL(file)};
      });
      if (added.length) keep([...current, ...added]);
    },
    [alert, conversation, keep, most],
  );

  const clear = useCallback(
    (sent?: string) => {
      const current = readPictures(conversation)?.images ?? NO_PICTURES;
      if (sent !== undefined && keysOf(current) !== sent) return;
      controller.current?.abort();
      controller.current = null;
      current.forEach(release);
      if (current.length) keep([]);
      setFailedKey(null);
      setProgress(null);
    },
    [conversation, keep],
  );

  const remove = useCallback(
    (key: string) => {
      const draft = readPictures(conversation);
      if (!draft) return;
      draft.images.filter((picture) => picture.key === key).forEach(release);
      draft.uploaded.delete(key);
      keep(draft.images.filter((picture) => picture.key !== key));
      setFailedKey((failed) => (failed === key ? null : failed));
    },
    [conversation, keep],
  );

  const send = useCallback(async (): Promise<number[] | null> => {
    if (!upload) return null;
    const request = new AbortController();
    controller.current?.abort();
    controller.current = request;
    setFailedKey(null);
    const draft = readPictures(conversation);
    const drafts = draft?.images ?? NO_PICTURES;
    const uploaded = draft?.uploaded ?? new Map<string, number>();
    // A picture that was stored when the message was last sent is not uploaded again
    const waiting = drafts.filter((picture) => !uploaded.has(picture.key));
    try {
      for (const [index, picture] of waiting.entries()) {
        setProgress({current: index + 1, key: picture.key, total: waiting.length});
        try {
          // One request at a time, so the size of a request does not grow with the number of pictures
          // eslint-disable-next-line no-await-in-loop
          const {id} = await upload(picture.file, request.signal);
          if (request.signal.aborted) return null;
          uploaded.set(picture.key, id);
        } catch (failure) {
          if (!isCancellationError(failure) && !request.signal.aborted) {
            setFailedKey(picture.key);
            // The number is the one the picture has in the row above the message, so it is known which to replace
            alert(
              `Picture ${drafts.indexOf(picture) + 1} was not sent. ${
                failure instanceof Error ? failure.message : 'Please try again.'
              }`,
            );
          }
          return null;
        }
      }
      return drafts.map((picture) => uploaded.get(picture.key)!);
    } finally {
      if (controller.current === request) {
        controller.current = null;
        setProgress(null);
      }
    }
  }, [alert, conversation, upload]);

  // Leaving the conversation, or the page, stops an upload under way. The message stays unsent and its pictures wait
  // in its draft.
  useEffect(
    () => () => {
      controller.current?.abort();
      controller.current = null;
      setFailedKey(null);
      setProgress(null);
    },
    [conversation],
  );

  return useMemo(
    () => ({add, clear, failedKey, images, progress, remove, send}),
    [add, clear, failedKey, images, progress, remove, send],
  );
};

export default useMessageImages;
