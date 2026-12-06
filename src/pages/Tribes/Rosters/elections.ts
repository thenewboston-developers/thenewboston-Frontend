import {Tribe, TribesClosedElection, TribesElection} from 'types/tribes';

export type ElectionPhase = 'closed' | 'counting' | 'open' | 'upcoming';

// Where an election stands at this moment. The server closes an election on its first read after the closing time,
// so for the moment between the two the ballots are being counted and nobody can vote.
export const electionPhase = (election: TribesElection, now: number): ElectionPhase => {
  if (election.closed) return 'closed';
  if (now < Date.parse(election.opens_at)) return 'upcoming';
  return now < Date.parse(election.closes_at) ? 'open' : 'counting';
};

// A country's elections in the order they run, the one to act on or wait for, and the latest with public results
export const electionSchedule = (elections: TribesElection[] | undefined) => {
  const ordered = [...(elections ?? [])].sort((a, b) => Date.parse(a.closes_at) - Date.parse(b.closes_at));
  return {
    current: ordered.find((election) => !election.closed),
    latest: [...ordered].reverse().find((election) => election.closed),
    ordered,
  };
};

export interface ElectionTally {
  // Every ballot that counted. Ballots from citizens who left, and votes for citizens who left, were already removed.
  ballots: number;
  // Votes per candidate, most first
  results: {candidate: number; votes: number}[];
  winnerVotes: number;
}

// Counts the published ballots of a closed election. How the winner was chosen is recorded by the server.
export const electionTally = (election: TribesClosedElection): ElectionTally => {
  const votes = Object.values(election.votes);
  const totals = new Map<number, number>();
  votes.forEach((candidate) => totals.set(candidate, (totals.get(candidate) ?? 0) + 1));
  return {
    ballots: votes.length,
    results: Array.from(totals, ([candidate, total]) => ({candidate, votes: total})).sort(
      (a, b) => b.votes - a.votes || a.candidate - b.candidate,
    ),
    winnerVotes: election.winner_id ? (totals.get(election.winner_id) ?? 0) : 0,
  };
};

// Every country votes on the tournament's one schedule, so any country's elections give the dates for all. Only the
// first election's opening time differs, because it opens when the organizer creates the country.
export const sharedSchedule = (countries: Tribe[]) =>
  electionSchedule(countries.find((country) => country.elections.length)?.elections);
