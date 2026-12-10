// A country's votes to replace its leader between elections, as its own citizens are sent them

import {Tribe, TribesClosedOverthrow, TribesOpenOverthrow, TribesOverthrow, TribesState} from 'types/tribes';

import {duration, memberName, plural} from '../common';

import {electionPhase, electionSchedule} from './elections';

// The vote that is open, and the latest that ended
export const overthrowVotes = (country: Tribe | undefined) => {
  const votes = country?.overthrows ?? [];
  return {
    latest: [...votes].reverse().find((vote): vote is TribesClosedOverthrow => vote.status !== 'open'),
    open: votes.find((vote): vote is TribesOpenOverthrow => vote.status === 'open'),
  };
};

// The server ends a vote on its first read after its time runs out. For the moment between the two nobody can vote.
export const overthrowCounting = (vote: TribesOpenOverthrow, now: number) => now >= Date.parse(vote.closes_at);

// The viewer's country is voting on its leader and the viewer has not said for or against
export const overthrowVoteNeeded = (country: Tribe | undefined, now: number) => {
  const {open} = overthrowVotes(country);
  return !!open && !overthrowCounting(open, now) && open.my_vote == null;
};

// How many citizens against it end a vote: with half or more against, it can no longer pass
export const overthrowStops = (members: number) => Math.ceil(members / 2);

// What a vote still needs: more citizens for it to pass, more against it to end, and the citizens yet to vote
export const overthrowProgress = (vote: TribesOverthrow) => ({
  toFail: Math.max(0, overthrowStops(vote.members) - vote.against),
  toPass: Math.max(0, vote.needed - vote.in_favor),
  waiting: Math.max(0, vote.members - vote.in_favor - vote.against),
});

// A player in a vote by the name the vote recorded, so it still reads after they move to another country
export const overthrowName = (state: TribesState, vote: TribesOverthrow, id: number) =>
  vote.usernames[id] ?? memberName(state, id);

// How long a vote stays open, as it reads in a sentence: "24 hours", "90 minutes". A server that does not say gets
// the usual day.
export const overthrowWindow = (state: TribesState) => {
  const seconds = state.catalog.balance?.overthrow_seconds ?? 86400;
  if (seconds % 3600 === 0) return plural(seconds / 3600, 'hour');
  return seconds % 60 === 0 ? plural(seconds / 60, 'minute') : plural(seconds, 'second');
};

// Why the viewer cannot call a vote now, or null when they can. `country` is the viewer's own and has a leader.
export const overthrowBlocker = (state: TribesState, country: Tribe, now: number) => {
  const election = electionSchedule(country.elections).current;
  if (election && electionPhase(election, now) !== 'upcoming')
    return 'An election is open, so the next leader is chosen there.';
  const wait = state.viewer?.overthrow_wait_until ? Date.parse(state.viewer.overthrow_wait_until) : 0;
  if (wait > now)
    return `A vote you called did not pass. You can call another in ${duration(Math.ceil((wait - now) / 1000))}.`;
  return null;
};
