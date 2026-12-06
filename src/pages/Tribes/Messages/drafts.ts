import {useCallback, useSyncExternalStore} from 'react';

// A message being written waits while its writer looks elsewhere in the game, and each conversation keeps its own.
// The words are also kept in this tab's session storage, so that they outlast a reload. The pictures are kept in
// memory only, since a picked file cannot be stored, and go with the page.

// A picture picked for the message being written. It is uploaded when the message is sent.
export interface PictureDraft {
  file: File;
  key: string;
  url: string;
}

export interface PicturesDraft {
  images: PictureDraft[];
  // The ids of the pictures the server already has, by picture, so that sending again does not upload them twice
  uploaded: Map<string, number>;
}

const WORDS = 'tribes:tournaments:draft:';

const listeners = new Set<() => void>();
const pictures = new Map<string, PicturesDraft>();
// The words of each conversation as last written. Session storage is read once, for a draft from before a reload.
const words = new Map<string, string>();

const changed = () => listeners.forEach((listener) => listener());

export const release = (draft: PictureDraft) => URL.revokeObjectURL(draft.url);

export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const readWords = (conversation: string) => {
  let text = words.get(conversation);
  if (text === undefined) {
    try {
      text = sessionStorage.getItem(WORDS + conversation) ?? '';
    } catch {
      text = '';
    }
    words.set(conversation, text);
  }
  return text;
};

export const writeWords = (conversation: string, text: string) => {
  if (readWords(conversation) === text) return;
  words.set(conversation, text);
  try {
    if (text) sessionStorage.setItem(WORDS + conversation, text);
    else sessionStorage.removeItem(WORDS + conversation);
  } catch {
    // Without storage the words still wait while the page stays open
  }
  changed();
};

// The words of a message that was sent go, unless others were written in the meantime
export const forgetWords = (conversation: string, text: string) => {
  if (readWords(conversation) === text) writeWords(conversation, '');
};

export const readPictures = (conversation: string) => pictures.get(conversation);

// Whether a message is being written in a conversation: words, pictures or both
export const hasDraft = (conversation: string) => !!readWords(conversation).trim() || pictures.has(conversation);

export const writePictures = (conversation: string, draft: PicturesDraft) => {
  if (draft.images.length) pictures.set(conversation, draft);
  else pictures.delete(conversation);
  changed();
};

// The words being written in a conversation, and what writes them
export const useWords = (conversation: string) => {
  const text = useSyncExternalStore(subscribe, () => readWords(conversation));
  const write = useCallback((next: string) => writeWords(conversation, next), [conversation]);
  return [text, write] as const;
};

// Every draft of this tab, words and pictures
export const forgetDrafts = () => {
  pictures.forEach((draft) => draft.images.forEach(release));
  pictures.clear();
  words.clear();
  try {
    Object.keys(sessionStorage)
      .filter((key) => key.startsWith(WORDS))
      .forEach((key) => sessionStorage.removeItem(key));
  } catch {
    // Nothing was stored then
  }
  changed();
};
