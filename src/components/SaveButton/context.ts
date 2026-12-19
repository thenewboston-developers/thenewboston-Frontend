import {createContext} from 'react';

import {SavedKind} from 'types/savedItems';

export const savedKey = (kind: SavedKind, id: number) => `${kind}:${id}`;

interface SavedItems {
  ensureLoaded(): void;
  failed: boolean;
  keys: Set<string> | null;
  pending: Set<string>;
  refresh(): void;
  revision: number;
  update(kind: SavedKind, id: number, saved: boolean): Promise<void>;
}

// Only the signed-in account has a provider. The individual buttons never need private message content.
export const SavedItemsContext = createContext<SavedItems | null>(null);
