import {useCallback, useEffect, useState} from 'react';

import {TribesState} from 'types/tribes';

import {firstSteps, isNewcomer} from './model';

// What this browser remembers of a player's welcome to a tournament
interface Mark {
  // The player opened the guide from their first steps
  guide: boolean;
  // The player arrived here as a newcomer and has not skipped the welcome
  welcome: boolean;
}

const markKey = (userId: number, tournamentId: number) => `tribes:tournaments:welcome:${userId}:${tournamentId}`;

const readMark = (userId: number | undefined, tournamentId: number): Mark | null => {
  if (!userId) return null;
  try {
    const value = JSON.parse(localStorage.getItem(markKey(userId, tournamentId)) || 'null');
    return value && typeof value === 'object' ? {guide: !!value.guide, welcome: !!value.welcome} : null;
  } catch {
    return null;
  }
};

const writeMark = (userId: number, tournamentId: number, mark: Mark) => {
  try {
    localStorage.setItem(markKey(userId, tournamentId), JSON.stringify(mark));
  } catch {
    // Without storage the welcome simply shows again on the next visit, until the first work is queued.
  }
};

// The welcome a citizen gets on their first visit: three first steps in place of the briefing. It lasts until they
// queue their first work or skip it, so it never hides what needs them once they are playing. The steps still open
// then carry on as next moves in the briefing. A player who has already worked or spoken here is never welcomed, so
// changing browsers does not greet an old hand.
const useWelcome = (state: TribesState, canPlay: boolean) => {
  const tournamentId = state.tournament.id;
  const userId = state.viewer?.id;
  const [mark, setMark] = useState(() => readMark(userId, tournamentId));
  const newcomer = isNewcomer(state);

  // The first sight of this player here settles whether they are welcomed at all
  useEffect(() => {
    if (!userId || !canPlay || mark) return;
    const first = {guide: false, welcome: newcomer};
    writeMark(userId, tournamentId, first);
    setMark(first);
  }, [canPlay, mark, newcomer, tournamentId, userId]);

  const update = useCallback(
    (changes: Partial<Mark>) => {
      if (!userId) return;
      const next = {guide: false, welcome: newcomer, ...mark, ...changes};
      writeMark(userId, tournamentId, next);
      setMark(next);
    },
    [mark, newcomer, tournamentId, userId],
  );

  const steps = firstSteps(state, !!mark?.guide);
  const welcomed = canPlay && !!userId && (mark ? mark.welcome : newcomer);
  const started = steps.some((step) => step.key === 'work' && step.done);
  return {
    // First steps still open once the player is at work
    leftover: welcomed && started ? steps.filter((step) => !step.done) : [],
    onGuide: useCallback(() => update({guide: true}), [update]),
    onSkip: useCallback(() => update({welcome: false}), [update]),
    showing: welcomed && !started,
    steps,
  };
};

export default useWelcome;
