import {useCallback, useEffect, useRef, useState} from 'react';

import {checkTribesRemoval} from 'api/tribes';
import {Tribe, TribesMember, TribesRemoval, TribesRemovalCheck, TribesState} from 'types/tribes';

import {useAlert} from '../notices';

import {removalSignature} from './removal';

interface OpenRemoval {
  // What the server said the removal changes. Null when it could not be asked: the rules are then given in general.
  check: TribesRemoval | null;
  memberId: number;
  // The member's unfinished work when the server was asked
  signature: string;
}

export interface Removal {
  check: TribesRemoval | null;
  member: TribesMember;
}

// The server's answer, or null when it could not be asked. A server without the check answers with something else.
const ask = async (tournamentId: number, memberId: number): Promise<TribesRemovalCheck | null> => {
  try {
    const answer = await checkTribesRemoval(tournamentId, memberId);
    return typeof answer?.ok === 'boolean' ? answer : null;
  } catch {
    return null;
  }
};

// A leader's removal of a citizen, in two steps: the server is asked what the removal would change, then the answer
// is put to the leader. Nobody is removed here.
export const useRemoval = (state: TribesState, country?: Tribe) => {
  const [checking, setChecking] = useState<number | null>(null);
  const [open, setOpen] = useState<OpenRemoval | null>(null);
  const alert = useAlert();
  // Counts the questions put to the server, so a slow answer to an earlier one is never shown
  const question = useRef(0);
  const tournamentId = state.tournament.id;
  const member = open ? country?.members.find((entry) => entry.id === open.memberId) : undefined;
  const signature = open && country ? removalSignature(state, country, open.memberId) : null;

  const begin = useCallback(
    async (target: TribesMember) => {
      if (!country) return;
      question.current += 1;
      const asked = question.current;
      const current = removalSignature(state, country, target.id);
      setChecking(target.id);
      const answer = await ask(tournamentId, target.id);
      if (asked !== question.current) return;
      setChecking(null);
      if (answer && !answer.ok) alert(answer.detail);
      else setOpen({check: answer, memberId: target.id, signature: current});
    },
    [alert, country, state, tournamentId],
  );

  const close = useCallback(() => {
    question.current += 1;
    setChecking(null);
    setOpen(null);
  }, []);

  // The citizen left or was removed while the question was open
  useEffect(() => {
    if (open && !member) close();
  }, [close, member, open]);

  // The work moved on while the leader was reading, so the amounts are asked for again
  useEffect(() => {
    if (!open || signature === null || signature === open.signature) return;
    question.current += 1;
    const asked = question.current;
    (async () => {
      const answer = await ask(tournamentId, open.memberId);
      if (asked !== question.current) return;
      if (answer && !answer.ok) {
        alert(answer.detail);
        setOpen(null);
        return;
      }
      // An answer that could not be fetched keeps the earlier amounts on screen
      setOpen((value) => value && {...value, check: answer ?? value.check, signature});
    })();
  }, [alert, open, signature, tournamentId]);

  // An answer that arrives after the page is left is dropped
  useEffect(
    () => () => {
      question.current += 1;
    },
    [],
  );

  const removal: Removal | null = open && member ? {check: open.check, member} : null;
  return {begin, checking, close, removal};
};
