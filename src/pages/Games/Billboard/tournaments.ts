import {TribesTournament} from 'types/tribes';

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;

/** How long until a moment, in the largest unit that still says something: "5 days", "3 hours", "12 minutes". */
export const timeUntil = (target: number, now: number): string => {
  const minutes = Math.round((target - now) / 60000);
  if (minutes < 1) return 'under a minute';
  if (minutes < 60) return plural(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (hours < 48) return plural(hours, 'hour');
  return plural(Math.round(hours / 24), 'day');
};

/** The tournaments worth a visitor's attention: what is being played, then what starts next, then the last result. */
export const pickTournaments = (tournaments: TribesTournament[], limit: number): TribesTournament[] => {
  const live = tournaments.filter(({status}) => status === 'active');
  const next = tournaments.filter(({status}) => status === 'upcoming');
  const done = tournaments.filter(({status}) => status === 'finished');
  live.sort((a, b) => Date.parse(a.ends_at) - Date.parse(b.ends_at));
  next.sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  done.sort((a, b) => Date.parse(b.ends_at) - Date.parse(a.ends_at));
  return [...live, ...next, ...done].slice(0, limit);
};

export const describeTournament = (tournament: TribesTournament, now: number) => {
  const {id, is_participant: isParticipant, player_count: players, status} = tournament;
  const joined = players > 1 ? ` · ${players.toLocaleString()} players` : '';
  // A visitor who has not picked a country yet starts where the countries are compared
  const page = isParticipant || status === 'finished' ? 'home' : 'rosters';
  let summary = 'Finished · see the results';
  if (status === 'active') summary = `Live now · ends in ${timeUntil(Date.parse(tournament.ends_at), now)}`;
  if (status === 'upcoming') summary = `Starts in ${timeUntil(Date.parse(tournament.starts_at), now)}${joined}`;
  return {path: `/tribes/tournaments/${id}/${page}`, summary};
};
