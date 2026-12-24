export interface LiveSnapshot<T> {
  data: T | null;
  error: string;
  updatedAt: number;
}

type Entry = {
  snapshot: LiveSnapshot<unknown>;
  freshUntil: number;
  pending?: Promise<unknown>;
  revision: number;
};

/** Short-lived, memory-only page data. Mutations and account changes invalidate it. */
export function createLiveDataStore(now = Date.now, lifetime = 5000) {
  const entries = new Map<string, Entry>();
  const listeners = new Map<string, Set<() => void>>();
  const entryFor = (path: string) => {
    let entry = entries.get(path);
    if (!entry) {
      entry = {
        snapshot: {data: null, error: '', updatedAt: 0},
        freshUntil: 0,
        revision: 0,
      };
      entries.set(path, entry);
    }
    return entry;
  };
  const emit = (path: string) => listeners.get(path)?.forEach((notify) => notify());
  return {
    snapshot<T>(path: string): LiveSnapshot<T> {
      return entryFor(path).snapshot as LiveSnapshot<T>;
    },
    subscribe(path: string, listener: () => void) {
      let group = listeners.get(path);
      if (!group) listeners.set(path, (group = new Set()));
      group.add(listener);
      return () => {
        group.delete(listener);
        if (!group.size) listeners.delete(path);
      };
    },
    load<T>(path: string, request: () => Promise<T>, force = false): Promise<T> {
      const entry = entryFor(path);
      if (entry.pending) return entry.pending as Promise<T>;
      if (!force && entry.snapshot.data !== null && now() < entry.freshUntil)
        return Promise.resolve(entry.snapshot.data as T);
      const {revision} = entry;
      const current = () => entries.get(path) === entry && revision === entry.revision;
      const pending = Promise.resolve()
        .then(request)
        .then((data) => {
          if (current()) {
            const updatedAt = now();
            entry.snapshot = {data, error: '', updatedAt};
            entry.freshUntil = updatedAt + lifetime;
            emit(path);
          }
          return data;
        })
        .catch((cause: unknown) => {
          if (current()) {
            entry.snapshot = {
              ...entry.snapshot,
              error: cause instanceof Error ? cause.message : 'Unable to refresh this page.',
            };
            entry.freshUntil = 0;
            emit(path);
          }
          throw cause;
        })
        .finally(() => {
          if (current()) entry.pending = undefined;
        });
      entry.pending = pending;
      return pending;
    },
    invalidate() {
      for (const entry of entries.values()) {
        entry.freshUntil = 0;
        entry.revision++;
        entry.pending = undefined;
      }
    },
    clear() {
      entries.clear();
      for (const path of listeners.keys()) emit(path);
    },
  };
}

export const liveDataStore = createLiveDataStore();
