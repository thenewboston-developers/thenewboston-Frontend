import {useCallback, useState} from 'react';

import {ItemKind} from '../common';

// Where the player left the recipe book: the page that was open and the recipe last looked at on each page
export interface Book {
  items: Partial<Record<ItemKind, string>>;
  page: ItemKind | null;
}

const EMPTY: Book = {items: {}, page: null};
// Used only when the browser refuses storage, so the book still survives a visit to another section
const memory = new Map<string, Book>();

const bookKey = (userId: number | undefined, tournamentId: number) =>
  `tribes:tournaments:workshop:${userId ?? 0}:${tournamentId}`;

const load = (name: string): Book => {
  try {
    const value = JSON.parse(localStorage.getItem(name) || 'null');
    if (value && typeof value.items === 'object' && value.items) return {items: value.items, page: value.page ?? null};
    return EMPTY;
  } catch {
    return memory.get(name) ?? EMPTY;
  }
};

// The section is taken off the page whenever another one is opened, so the book is kept outside it. It is kept per
// player and per tournament, and a later visit or a reload opens the book where it was left.
export const useBook = (userId: number | undefined, tournamentId: number) => {
  const name = bookKey(userId, tournamentId);
  const [book, setBook] = useState(() => load(name));

  const handleChange = useCallback(
    (next: Book) => {
      memory.set(name, next);
      try {
        localStorage.setItem(name, JSON.stringify(next));
      } catch {
        // Storage can be full or switched off; the book then lasts until the page is closed
      }
      setBook(next);
    },
    [name],
  );

  return [book, handleChange] as const;
};
