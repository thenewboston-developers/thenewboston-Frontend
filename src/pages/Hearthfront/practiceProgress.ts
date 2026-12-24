export type PracticeStatus = 'new' | 'skipped' | 'completed';
type ProgressStorage = Pick<Storage, 'getItem' | 'setItem'>;
const progressKey = (username: string) => `hearthfront.practice.v1.${encodeURIComponent(username)}`;

export function readPracticeStatus(username: string, storage: ProgressStorage): PracticeStatus {
  try {
    const value = storage.getItem(progressKey(username));
    return value === 'completed' || value === 'skipped' ? value : 'new';
  } catch {
    return 'new';
  }
}

export function savePracticeStatus(
  username: string,
  status: Exclude<PracticeStatus, 'new'>,
  storage: ProgressStorage,
): PracticeStatus {
  const next = readPracticeStatus(username, storage) === 'completed' ? 'completed' : status;
  try {
    storage.setItem(progressKey(username), next);
  } catch {
    // The current session remains usable when browser storage is unavailable.
  }
  return next;
}
