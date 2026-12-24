import type {Match} from './api';

interface RefreshSnapshot {
  account: number;
  match: number;
  request: number;
}

/** A refresh may update account data without replacing a newer battle. */
export function createAccountRefreshGuard() {
  let account = 0;
  let match = 0;
  let request = 0;
  const isCurrent = (snapshot: RefreshSnapshot) => snapshot.account === account && snapshot.request === request;
  return {
    accountVersion: () => account,
    changeAccount() {
      match += 1;
      return ++account;
    },
    changeMatch() {
      match += 1;
    },
    begin(): RefreshSnapshot {
      return {account, match, request: ++request};
    },
    isCurrent,
    refreshedMatch(snapshot: RefreshSnapshot, previous: Match | null, incoming: Match | null): Match | null {
      if (!isCurrent(snapshot) || snapshot.match !== match) return previous;
      // Keep the completed battle available for its result and replay when
      // the server correctly reports that there is no active match.
      return incoming ?? (previous?.status === 'active' ? null : previous);
    },
  };
}
