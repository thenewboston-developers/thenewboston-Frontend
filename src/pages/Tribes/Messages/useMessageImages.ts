import {useCallback, useEffect, useMemo, useRef, useState} from 'react';

import {TribesMessageImageUpload} from 'types/tribes';
import {isCancellationError} from 'utils/errors';

import {useAlert} from '../notices';

// A picture picked for the message being written. It is uploaded when the message is sent.
export interface PictureDraft {
  file: File;
  key: string;
  url: string;
}

export interface PictureProgress {
  current: number;
  // The picture that is being uploaded
  key: string;
  total: number;
}

export interface MessageImages {
  add: (files: File[]) => void;
  clear: () => void;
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

let count = 0;

const release = (draft: PictureDraft) => URL.revokeObjectURL(draft.url);

// The pictures of the message being written. They are uploaded one request at a time when it is sent, and an
// upload that went through is not repeated when the message is sent again after a failure.
const useMessageImages = (upload: TribesMessageImageUpload | undefined, most: number): MessageImages => {
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [images, setImages] = useState<PictureDraft[]>([]);
  const [progress, setProgress] = useState<PictureProgress | null>(null);
  const alert = useAlert();
  const controller = useRef<AbortController | null>(null);
  const current = useRef(images);
  current.current = images;
  const uploaded = useRef(new Map<string, number>());

  const add = useCallback(
    (files: File[]) => {
      if (!files.length) return;
      const pictures = files.filter((file) => PICTURE_TYPES.includes(file.type));
      const fitting = pictures.filter((file) => file.size <= MOST_BYTES);
      const room = Math.max(0, most - current.current.length);
      if (pictures.length < files.length) alert('Pictures can be JPEG, PNG or WebP files.');
      else if (fitting.length < pictures.length) alert('A picture can be up to 10 MB.');
      else if (fitting.length > room) alert(`A message can show up to ${most} pictures.`);
      const added = fitting.slice(0, room).map((file) => {
        count += 1;
        return {file, key: `picture-${count}`, url: URL.createObjectURL(file)};
      });
      if (added.length) setImages([...current.current, ...added]);
    },
    [alert, most],
  );

  const clear = useCallback(() => {
    controller.current?.abort();
    controller.current = null;
    current.current.forEach(release);
    uploaded.current.clear();
    if (current.current.length) setImages([]);
    setFailedKey(null);
    setProgress(null);
  }, []);

  const remove = useCallback((key: string) => {
    current.current.filter((draft) => draft.key === key).forEach(release);
    uploaded.current.delete(key);
    setImages(current.current.filter((draft) => draft.key !== key));
    setFailedKey((failed) => (failed === key ? null : failed));
  }, []);

  const send = useCallback(async (): Promise<number[] | null> => {
    if (!upload) return null;
    const request = new AbortController();
    controller.current?.abort();
    controller.current = request;
    setFailedKey(null);
    const drafts = current.current;
    // A picture that was stored when the message was last sent is not uploaded again
    const waiting = drafts.filter((draft) => !uploaded.current.has(draft.key));
    try {
      for (const [index, draft] of waiting.entries()) {
        setProgress({current: index + 1, key: draft.key, total: waiting.length});
        try {
          // One request at a time, so the size of a request does not grow with the number of pictures
          // eslint-disable-next-line no-await-in-loop
          const {id} = await upload(draft.file, request.signal);
          if (request.signal.aborted) return null;
          uploaded.current.set(draft.key, id);
        } catch (failure) {
          if (!isCancellationError(failure) && !request.signal.aborted) {
            setFailedKey(draft.key);
            // The number is the one the picture has in the row above the message, so it is known which to replace
            alert(
              `Picture ${drafts.indexOf(draft) + 1} was not sent. ${
                failure instanceof Error ? failure.message : 'Please try again.'
              }`,
            );
          }
          return null;
        }
      }
      return drafts.map((draft) => uploaded.current.get(draft.key)!);
    } finally {
      if (controller.current === request) {
        controller.current = null;
        setProgress(null);
      }
    }
  }, [alert, upload]);

  useEffect(
    () => () => {
      controller.current?.abort();
      current.current.forEach(release);
    },
    [],
  );

  return useMemo(
    () => ({add, clear, failedKey, images, progress, remove, send}),
    [add, clear, failedKey, images, progress, remove, send],
  );
};

export default useMessageImages;
