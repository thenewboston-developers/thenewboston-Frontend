import {KeyboardEvent, PointerEvent, useLayoutEffect, useRef, useState} from 'react';
import {ChevronDown, ChevronUp, GripVertical} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import ItemIcon from '../../art/ItemIcon';
import {duration, plural, time} from '../../common';
import EmptyState from '../../components/EmptyState';
import PlayerAvatar from '../../components/PlayerAvatar';
import Progress from '../../components/Progress';
import {easing} from '../../theme';

import {idleSeconds, jobTitle, moved, outcome, ownQueue, timetable} from './schedule';
import * as S from './Styles';
import {queueTime} from './Teammates';

type Control = 'down' | 'grip' | 'up';

// A row being dragged by its handle. Sizes are measured once, when the drag starts.
interface Drag {
  dy: number;
  from: number;
  heights: number[];
  id: number;
  key: string;
  listTop: number;
  startY: number;
  to: number;
  tops: number[];
}

const clock = (value: number) => time(new Date(value).toISOString());
const rank = (order: number[], id: number) => (order.includes(id) ? order.indexOf(id) : order.length);

export const WorkerQueue = ({act, busy, canPlay, now, state}: TribesPanelProps) => {
  const [announcement, setAnnouncement] = useState('');
  const [drag, setDrag] = useState<Drag | null>(null);
  // The order the player asked for, shown at once while the move is on its way to the server
  const [order, setOrder] = useState<number[] | null>(null);
  const flipFrom = useRef<Map<number, number> | null>(null);
  const focusAfter = useRef<{control: Control; id: number} | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const {jobs, waiting, working} = ownQueue(state);
  const shown = order ? [...waiting].sort((a, b) => rank(order, a.id) - rank(order, b.id)) : waiting;
  const key = shown.map((job) => job.id).join(',');
  const live = drag?.key === key ? drag : null;
  // Start times follow the order on screen, so a player sees what a move does before letting go
  const slots = live || order ? timetable(working, live ? moved(shown, live.from, live.to) : shown, now) : null;
  const booked = Math.max(0, ...jobs.map((job) => (new Date(job.end_at).getTime() - now) / 1000));
  const idle = live || order ? 0 : idleSeconds(working, waiting, now);
  const locked = busy || !canPlay;
  const movable = shown.length > 1;

  const rows = () => Array.from(list.current?.children ?? []) as HTMLElement[];

  // Where every row is drawn right now, so the next render can slide each one from there to its new place
  const capture = () => {
    flipFrom.current = new Map(rows().map((row) => [Number(row.dataset.job), row.getBoundingClientRect().top]));
  };

  const commit = (id: number, to: number, control: Control) => {
    const from = shown.findIndex((job) => job.id === id);
    if (locked || from < 0 || to < 0 || to >= shown.length || to === from) return;
    const next = moved(shown, from, to);
    capture();
    focusAfter.current = {control, id};
    setAnnouncement(`${jobTitle(shown[from])} moved to position ${to + 1} of ${shown.length}.`);
    setOrder(next.map((job) => job.id));
    act('move_job', {before_job_id: next[to + 1]?.id ?? null, job_id: id}).then(() => {
      // The answer carries the new order. If the move was refused, the rows slide back to where they were.
      capture();
      setOrder(null);
    });
  };

  const handleCloseGap = () => {
    // Moving a job to where it already is changes no order, and the queue is run back to back again
    act('move_job', {before_job_id: waiting[1]?.id ?? null, job_id: waiting[0].id});
  };

  const handleGripCancel = () => {
    if (!drag) return;
    capture();
    setDrag(null);
  };

  const handleGripDown = (event: PointerEvent<HTMLButtonElement>, id: number) => {
    const from = shown.findIndex((job) => job.id === id);
    if (locked || drag || !event.isPrimary || event.button !== 0 || !list.current || from < 0) return;
    const listTop = list.current.getBoundingClientRect().top;
    const rects = rows().map((row) => row.getBoundingClientRect());
    try {
      // Keeps the moves coming to the handle after the pointer has left it
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Without it the drag still follows the pointer while it is over the handle
    }
    setDrag({
      dy: 0,
      from,
      heights: rects.map((rect) => rect.height),
      id,
      key,
      listTop,
      startY: event.clientY,
      to: from,
      tops: rects.map((rect) => rect.top - listTop),
    });
  };

  const handleGripKeyDown = (event: KeyboardEvent<HTMLButtonElement>, id: number, index: number) => {
    if (event.key === 'Escape') handleGripCancel();
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    if (!drag) commit(id, index + (event.key === 'ArrowUp' ? -1 : 1), 'grip');
  };

  const handleGripMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (!drag || !list.current) return;
    const {from, heights, tops} = drag;
    const total = heights.reduce((sum, height) => sum + height, 0);
    // The page may scroll under a held row, so the pointer is measured against the list and not the window
    const scrolled = list.current.getBoundingClientRect().top - drag.listTop;
    const dy = Math.min(
      total - heights[from] - tops[from],
      Math.max(-tops[from], event.clientY - drag.startY - scrolled),
    );
    const top = tops[from] + dy;
    // A neighbour gives way once the held row's leading edge passes its middle
    let to = from;
    tops.forEach((entryTop, index) => {
      const middle = entryTop + heights[index] / 2;
      if (index > from && top + heights[from] > middle) to = Math.max(to, index);
      if (index < from && top < middle) to = Math.min(to, index);
    });
    setDrag({...drag, dy, to});
  };

  const handleGripUp = () => {
    if (!drag) return;
    const {from, id, to} = drag;
    capture();
    setDrag(null);
    if (live) commit(id, to, 'grip');
    else if (to !== from) setAnnouncement('The queue changed while you were dragging. Nothing was moved.');
  };

  const offset = (index: number) => {
    if (!live) return 0;
    const {dy, from, heights, to} = live;
    if (index === from) return dy;
    if (from < index && index <= to) return -heights[from];
    if (to <= index && index < from) return heights[from];
    return 0;
  };

  useLayoutEffect(() => {
    const before = flipFrom.current;
    const focus = focusAfter.current;
    flipFrom.current = null;
    focusAfter.current = null;
    if (focus) {
      // A row that changes place can lose the keyboard, and an arrow at either end of the list switches off
      const row = list.current?.querySelector(`[data-job="${focus.id}"]`);
      const control =
        row?.querySelector<HTMLButtonElement>(`[data-control="${focus.control}"]:enabled`) ??
        row?.querySelector<HTMLButtonElement>('[data-control="grip"]');
      control?.focus();
    }
    if (!before || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    rows().forEach((row) => {
      const from = before.get(Number(row.dataset.job));
      if (from === undefined || !row.animate) return;
      const delta = from - row.getBoundingClientRect().top;
      if (Math.abs(delta) > 0.5)
        row.animate([{transform: `translateY(${delta}px)`}, {transform: 'translateY(0)'}], {
          duration: 220,
          easing: easing.out,
        });
    });
  });

  return (
    <S.Card>
      <S.PanelTitle>
        <S.Me>
          <PlayerAvatar avatar={state.viewer?.avatar} name={state.viewer?.username ?? '?'} size={44} />
          <div>
            <S.Eyebrow>{state.viewer?.username ?? 'You'}</S.Eyebrow>
            <h2>Your work</h2>
          </div>
        </S.Me>
        <S.Badge $tone={jobs.length ? 'gold' : 'green'}>{jobs.length ? plural(jobs.length, 'job') : 'Free'}</S.Badge>
      </S.PanelTitle>
      <S.Muted>
        You do one thing at a time and can line up {Math.round(state.catalog.queue_seconds / 3600)} hours of work. It
        carries on while you are away.
      </S.Muted>
      <S.Meter>
        <div>
          <span>Time booked</span>
          <strong>
            {duration(booked, true)} of {Math.round(state.catalog.queue_seconds / 3600)}h
          </strong>
        </div>
        <Progress color="#e6aa3c" label="Time booked" max={state.catalog.queue_seconds} value={booked} />
      </S.Meter>
      {!jobs.length && (
        <EmptyState scene="camp" title="Your queue is empty">
          Gather resources or queue a recipe to contribute.
        </EmptyState>
      )}
      {!!working.length && <S.QueueLabel>Now</S.QueueLabel>}
      {working.map((job) => {
        const start = new Date(job.start_at).getTime();
        const end = new Date(job.end_at).getTime();
        return (
          <S.Job key={job.id}>
            <S.JobHead>
              <S.RowMain>
                <S.JobIcon $working>
                  <ItemIcon item={job.kind === 'settle' ? 'plains' : job.item} size={30} />
                </S.JobIcon>
                <div>
                  <strong>{jobTitle(job)}</strong>
                  <small>{duration((end - now) / 1000, true)} remaining</small>
                  <small>Estimated finish {queueTime(job.end_at)}</small>
                </div>
              </S.RowMain>
              <S.Button
                $size="small"
                $variant="danger"
                disabled={locked}
                onClick={() => act('cancel_job', {job_id: job.id})}
              >
                Cancel remaining
              </S.Button>
            </S.JobHead>
            <Progress active label={`${jobTitle(job)} progress`} max={end - start} value={now - start} />
            <S.Hint>{outcome(job, state, true)}</S.Hint>
          </S.Job>
        );
      })}
      {!!shown.length && (
        <S.QueueLabel>
          Up next
          {movable && <span>Drag a handle or use the arrows to reorder</span>}
        </S.QueueLabel>
      )}
      <S.Waiting $dragging={!!live} ref={list}>
        {shown.map((job, index) => {
          const end = slots?.[job.id]?.end ?? new Date(job.end_at).getTime();
          const held = live?.id === job.id;
          const place = `position ${index + 1} of ${shown.length}`;
          const start = slots?.[job.id]?.start ?? new Date(job.start_at).getTime();
          const title = jobTitle(job);
          return (
            <S.Entry
              $lifted={held}
              $sliding={!!live}
              data-job={job.id}
              key={job.id}
              style={live ? {transform: `translateY(${offset(index)}px)`} : undefined}
            >
              <S.EntryMain>
                {movable && (
                  <S.Grip
                    $held={held}
                    aria-label={`Reorder ${title}, ${place}. Drag, or press the up and down arrow keys.`}
                    data-control="grip"
                    disabled={!canPlay}
                    onKeyDown={(event) => handleGripKeyDown(event, job.id, index)}
                    onPointerCancel={handleGripCancel}
                    onPointerDown={(event) => handleGripDown(event, job.id)}
                    onPointerMove={handleGripMove}
                    onPointerUp={handleGripUp}
                    title="Drag to reorder"
                    type="button"
                  >
                    <GripVertical size={18} />
                  </S.Grip>
                )}
                <S.JobIcon $working={false}>
                  <ItemIcon item={job.kind === 'settle' ? 'plains' : job.item} size={30} />
                </S.JobIcon>
                <div>
                  <strong>{title}</strong>
                  <small>
                    Starts {clock(start)} · {duration((end - start) / 1000)}
                  </small>
                  <small>{outcome(job, state, false)}</small>
                  <small>Estimated finish {queueTime(new Date(end).toISOString())}</small>
                </div>
              </S.EntryMain>
              <S.EntryActions>
                {movable && (
                  <>
                    <S.Nudge
                      aria-label={`Move up: ${title}, ${place}`}
                      data-control="up"
                      disabled={!canPlay || index === 0}
                      onClick={() => commit(job.id, index - 1, 'up')}
                      title="Move up"
                      type="button"
                    >
                      <ChevronUp size={16} />
                    </S.Nudge>
                    <S.Nudge
                      aria-label={`Move down: ${title}, ${place}`}
                      data-control="down"
                      disabled={!canPlay || index === shown.length - 1}
                      onClick={() => commit(job.id, index + 1, 'down')}
                      title="Move down"
                      type="button"
                    >
                      <ChevronDown size={16} />
                    </S.Nudge>
                  </>
                )}
                <S.Button
                  $size="small"
                  $variant="danger"
                  aria-label={`Cancel ${title}, ${place}`}
                  disabled={locked}
                  onClick={() => act('cancel_job', {job_id: job.id})}
                >
                  Cancel
                </S.Button>
              </S.EntryActions>
            </S.Entry>
          );
        })}
      </S.Waiting>
      {idle >= 60 && !!waiting.length && (
        <S.Idle>
          <span>You will be idle for {duration(idle)} before the queued work is done.</span>
          <S.Button $secondary $size="small" disabled={locked} onClick={handleCloseGap}>
            Close the gap
          </S.Button>
        </S.Idle>
      )}
      <S.Announcement aria-live="polite">{announcement}</S.Announcement>
      <S.Hint style={{marginTop: 10}}>
        Completed output is retained. Cancelling returns materials reserved for unfinished items and moves later work
        up. Cancelling settlement releases the plot and returns its reserved materials and TNB to the tribe.
      </S.Hint>
    </S.Card>
  );
};

export default WorkerQueue;
