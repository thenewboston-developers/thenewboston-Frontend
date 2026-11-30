import {TribesJob, TribesState} from 'types/tribes';

import {count, itemKind, label, plotName} from '../../common';
import {a} from '../words';

export interface Slot {
  end: number;
  start: number;
}

const startOf = (job: TribesJob) => new Date(job.start_at).getTime();
const endOf = (job: TribesJob) => new Date(job.end_at).getTime();

// A player's unfinished work, split into what they are doing now and what has not started, in running order
export const ownQueue = (state: TribesState) => {
  const jobs = state.jobs
    .filter((job) => job.user_id === state.viewer?.id && ['working', 'queued'].includes(job.status))
    .sort((first, second) => startOf(first) - startOf(second) || first.id - second.id);
  return {
    jobs,
    waiting: jobs.filter((job) => job.status === 'queued'),
    working: jobs.filter((job) => job.status === 'working'),
  };
};

// The same list with one entry lifted out and put back at another position
export const moved = <T>(entries: T[], from: number, to: number) => {
  const next = [...entries];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

// Mirrors the server: work under way keeps its times, and the work that has not started follows it back to back in
// the order given, each job keeping its length
export const timetable = (working: TribesJob[], waiting: TribesJob[], now: number) => {
  const slots: Record<number, Slot> = {};
  let cursor = Math.max(now, ...working.map(endOf));
  waiting.forEach((job) => {
    const end = cursor + endOf(job) - startOf(job);
    slots[job.id] = {end, start: cursor};
    cursor = end;
  });
  return slots;
};

// Seconds the player stands idle between now and the end of the queue as it is currently timed
export const idleSeconds = (working: TribesJob[], waiting: TribesJob[], now: number) => {
  let cursor = Math.max(now, ...working.map(endOf));
  let idle = 0;
  waiting.forEach((job) => {
    idle += Math.max(0, startOf(job) - cursor);
    cursor = Math.max(cursor, endOf(job));
  });
  return idle / 1000;
};

export const jobTitle = (job: TribesJob) =>
  job.kind === 'settle' ? 'Settle · Land' : `${label(job.kind)} · ${label(job.item)}`;

// What a player is doing while a job is under way: "Gathering stone", "Making 2 bread", "Building a farm"
export const jobDoing = (job: TribesJob) => {
  const name = label(job.item).toLowerCase();
  if (job.kind === 'gather') return `Gathering ${name}`;
  if (job.kind === 'settle') return 'Settling land';
  return job.kind === 'build' ? `Building ${a(name)}` : `Making ${count(job.quantity)} ${name}`;
};

// Where a job's output ends up. Buildings, soldiers and defenses stand on a plot; only goods go to a pack or the
// warehouse.
export const outcome = (job: TribesJob, state: TribesState, working: boolean) => {
  const kind = itemKind(state.catalog, job.item);
  const plot = state.plots.find((entry) => entry.id === job.plot_id);
  const place = plot ? plotName(plot) : 'its plot';
  if (job.kind === 'settle') return `${place} joins your tribe when settlement finishes`;
  if (kind === 'building') return working ? `Being built on ${place}` : `Built on ${place}`;
  if (kind === 'unit' || kind === 'defense')
    return working
      ? `${count(job.completed)} / ${count(job.quantity)} completed · stationed at ${place}`
      : `${count(job.quantity)} to station at ${place}`;
  const store = job.destination === 'personal' ? 'your pack' : 'the warehouse';
  return working
    ? `${count(job.completed)} / ${count(job.quantity)} completed · goes to ${store}`
    : `${count(job.quantity)} for ${store}`;
};
