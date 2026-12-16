import {KeyboardEvent, PointerEvent, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {ArrowDown, ArrowRight, ArrowUp, ChevronsUp, GripVertical, Timer, TriangleAlert, Users} from 'lucide-react';

import {TribesAccount, TribesJob, TribesMember, TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {duration} from '../common';
import EmptyState from '../components/EmptyState';
import PlayerAvatar from '../components/PlayerAvatar';
import Progress from '../components/Progress';
import TnbButton from '../components/TnbButton';
import {packStep} from '../Inventory/model';
import {easing} from '../theme';

import CancelWork from './CancelWork';
import Finish from './Finish';
import {
  canSpeedUp,
  clock,
  jobFacts,
  jobIcon,
  jobOutput,
  jobProgress,
  jobSeconds,
  jobTitle,
  KIND_WORDS,
  moved,
  span,
  speedUpPrice,
  startTimes,
  stoppedGathers,
  stoppedText,
  workQueue,
} from './model';
import * as S from './Styles';
import Timeline from './Timeline';

const HOUR = 3600;
// How close to the edge of what scrolls a held job has to come before the list scrolls under it, the most it scrolls
// in one frame, and what the bar along the top of the page covers
const EDGE = 84;
const EDGE_SPEED = 15;
const TOP_BAR = 76;

type Control = 'down' | 'first' | 'grip' | 'up';

// A job being dragged by its handle. Sizes are measured once, when the drag starts.
interface Drag {
  dy: number;
  from: number;
  heights: number[];
  id: number;
  // The order the drag started from. A queue that changes under the drag ends it without a move.
  key: string;
  listTop: number;
  startY: number;
  to: number;
  tops: number[];
}

// What scrolls the queue: the panel it is shown in, or else the page
const scrollerOf = (element: HTMLElement | null) => {
  let parent = element?.parentElement ?? null;
  while (parent && parent !== document.body) {
    if (/auto|scroll/.test(window.getComputedStyle(parent).overflowY) && parent.scrollHeight > parent.clientHeight)
      return parent;
    parent = parent.parentElement;
  }
  return null;
};

const rank = (order: number[], id: number) => (order.includes(id) ? order.indexOf(id) : order.length);

// The player's own work: the job being done now with its clock, what waits behind it, and how much of the queue's
// length is taken. A player does one job at a time, so the order is the plan: a waiting job is dragged by its handle,
// or moved with the arrows, and the jobs it passes slide out of its way. A job held near the top or the bottom of the
// screen scrolls the list under it, so a finger reaches every place in a long queue. On the overview the queue stands away from
// the forms that fill it, so it links to them. Whatever is built on the map (a building, an upgrade, a defense or a
// weapon) can be finished at once for TNB: its button opens the price under the job, and nothing is paid until the
// price is confirmed there. A gather that a full pack ended early has left the queue, so the foot of the card says
// what became of it. Nothing above it moves when it appears.
//
// On the Work tab the citizens of the country are named above the queue, each with how much work they have lined up,
// and choosing one shows their queue instead. Another citizen's queue is only looked at: it has no controls.
const Queue = ({act, busy, canPlay, go, now, overview, state, tribe}: TribesPanelProps & {overview?: boolean}) => {
  const [announcement, setAnnouncement] = useState('');
  const [confirming, setConfirming] = useState<number | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [finishing, setFinishing] = useState<number | null>(null);
  // The order the player asked for, shown at once while the move is on its way to the server
  const [order, setOrder] = useState<number[] | null>(null);
  const [speedAccount, setSpeedAccount] = useState<TribesAccount>('personal');
  // The citizen whose queue is shown, or nobody for the viewer's own
  const [who, setWho] = useState<number | null>(null);
  const card = useRef<HTMLElement>(null);
  const flipFrom = useRef<Map<number, number> | null>(null);
  const focusAfter = useRef<{control: Control; id: number} | null>(null);
  const held = drag?.id;
  const list = useRef<HTMLOListElement>(null);
  const mates = overview ? [] : (tribe?.members ?? []).filter((member) => member.id !== state.viewer?.id);
  const mate = mates.find((member) => member.id === who);
  const queue = workQueue(state, now, mate?.id);
  const {current, jobs, upcoming} = queue;
  const shown = order && !mate ? [...upcoming].sort((a, b) => rank(order, a.id) - rank(order, b.id)) : upcoming;
  const key = shown.map((job) => job.id).join(',');
  const length = state.catalog.queue_seconds;
  const live = drag?.key === key ? drag : null;
  const playing = canPlay && !mate;
  // Where the pointer that holds a job is, for a list that scrolls while the pointer rests
  const pointerY = useRef(0);
  const locked = busy || !playing;
  const movable = playing && shown.length > 1;
  const paid = playing && jobs.some(canSpeedUp);
  // Start times follow the order on screen, so a player sees what a move does before letting go
  const starts = live || order ? startTimes(queue, live ? moved(shown, live.from, live.to) : shown, now) : null;
  const stopped = mate ? [] : stoppedGathers(state, now);

  const capture = () => {
    // Where every job is drawn right now, so the next render can slide each one from there to its new place
    flipFrom.current = new Map(rows().map((row) => [Number(row.dataset.job), row.getBoundingClientRect().top]));
  };

  const commit = (id: number, to: number, control: Control) => {
    const from = shown.findIndex((job) => job.id === id);
    if (locked || from < 0 || to < 0 || to >= shown.length || to === from) return;
    const next = moved(shown, from, to);
    capture();
    focusAfter.current = {control, id};
    setAnnouncement(`${jobTitle(state, shown[from])} moved to place ${to + 1} of ${shown.length}.`);
    setOrder(next.map((job) => job.id));
    act('move_job', {before_job_id: next[to + 1]?.id ?? null, job_id: id}).then(() => {
      // The answer carries the new order. If the move was refused, the jobs slide back to where they were.
      capture();
      setOrder(null);
    });
  };

  // Puts the held job where the pointer is
  const follow = () =>
    setDrag((value) => {
      if (!value || !list.current) return value;
      const {from, heights, tops} = value;
      const total = heights.reduce((sum, height) => sum + height, 0);
      // The page may scroll under a held job, so the pointer is measured against the list and not the window
      const scrolled = list.current.getBoundingClientRect().top - value.listTop;
      const dy = Math.min(
        total - heights[from] - tops[from],
        Math.max(-tops[from], pointerY.current - value.startY - scrolled),
      );
      const top = tops[from] + dy;
      // A neighbour gives way once the held job's leading edge passes its middle
      let to = from;
      tops.forEach((entryTop, index) => {
        const middle = entryTop + heights[index] / 2;
        if (index > from && top + heights[from] > middle) to = Math.max(to, index);
        if (index < from && top < middle) to = Math.min(to, index);
      });
      return {...value, dy, to};
    });

  const handleConfirm = (job: TribesJob) => {
    setFinishing(null);
    setConfirming((value) => (value === job.id ? null : job.id));
  };

  const handleFinish = (job: TribesJob) => {
    setConfirming(null);
    setFinishing((value) => (value === job.id ? null : job.id));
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
    pointerY.current = event.clientY;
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
    if (event.key === 'Escape' && drag) {
      event.stopPropagation();
      handleGripCancel();
    }
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    if (!drag) commit(id, index + (event.key === 'ArrowUp' ? -1 : 1), 'grip');
  };

  const handleGripMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    pointerY.current = event.clientY;
    follow();
  };

  const handleGripUp = () => {
    if (!drag) return;
    const {from, id, to} = drag;
    capture();
    setDrag(null);
    if (live) commit(id, to, 'grip');
    else if (to !== from) setAnnouncement('The queue changed while you were dragging. Nothing was moved.');
  };

  // The question closes, and the focus goes back to the button that asked it
  const handleKeep = (job: TribesJob) => {
    setConfirming(null);
    card.current?.querySelector<HTMLElement>(`[data-work="${job.id}"] [data-control="cancel"]`)?.focus();
  };

  const handleWho = (id: number | null) => {
    setConfirming(null);
    setDrag(null);
    setFinishing(null);
    setWho(id);
  };

  // How far a job is pushed from its place while another is dragged past it
  const offset = (index: number) => {
    if (!live) return 0;
    const {dy, from, heights, to} = live;
    if (index === from) return dy;
    if (from < index && index <= to) return -heights[from];
    if (to <= index && index < from) return heights[from];
    return 0;
  };

  const rows = () => Array.from(list.current?.children ?? []) as HTMLElement[];

  useLayoutEffect(() => {
    const before = flipFrom.current;
    const focus = focusAfter.current;
    flipFrom.current = null;
    focusAfter.current = null;
    if (focus) {
      // A job that changes place can lose the keyboard, and an arrow at either end of the list switches off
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

  // A job held at the top or the bottom of what scrolls brings the rest of the list to it, faster the closer it gets
  useEffect(() => {
    if (held === undefined) return undefined;
    const scroller = scrollerOf(list.current);
    const box = scroller?.getBoundingClientRect();
    const bottom = Math.min(box?.bottom ?? Infinity, window.innerHeight);
    const top = box ? Math.max(0, box.top) : TOP_BAR;
    const target = scroller ?? document.scrollingElement;
    let frame = 0;
    const step = () => {
      const seen = list.current?.getBoundingClientRect();
      const up = (top + EDGE - pointerY.current) / EDGE;
      const down = (pointerY.current - bottom + EDGE) / EDGE;
      let speed = 0;
      if (seen && up > 0 && seen.top < top) speed = -Math.min(1, up) * EDGE_SPEED;
      if (seen && down > 0 && seen.bottom > bottom) speed = Math.min(1, down) * EDGE_SPEED;
      if (speed && target) {
        target.scrollTop += speed;
        follow();
      }
      frame = window.requestAnimationFrame(step);
    };
    frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [held]);

  const renderActions = (job: TribesJob) => {
    const title = jobTitle(state, job).toLowerCase();
    const position = shown.indexOf(job);
    return (
      <S.NextActions>
        {position >= 0 && movable && (
          <S.Moves>
            <S.IconButton
              aria-label={`Do ${title} next`}
              data-control="first"
              disabled={busy || position === 0}
              onClick={() => commit(job.id, 0, 'first')}
              title="Do this next"
              type="button"
            >
              <ChevronsUp size={16} />
            </S.IconButton>
            <S.IconButton
              aria-label={`Move ${title} earlier`}
              data-control="up"
              disabled={busy || position === 0}
              onClick={() => commit(job.id, position - 1, 'up')}
              type="button"
            >
              <ArrowUp size={16} />
            </S.IconButton>
            <S.IconButton
              aria-label={`Move ${title} later`}
              data-control="down"
              disabled={busy || position === shown.length - 1}
              onClick={() => commit(job.id, position + 1, 'down')}
              type="button"
            >
              <ArrowDown size={16} />
            </S.IconButton>
          </S.Moves>
        )}
        {canSpeedUp(job) && (
          <TnbButton
            aria-expanded={finishing === job.id}
            onClick={() => handleFinish(job)}
            price={speedUpPrice(job, now)}
            size="small"
            title="See what the price covers before you pay"
          >
            Finish now
          </TnbButton>
        )}
        <S.Button
          $secondary
          $size="small"
          aria-expanded={confirming === job.id}
          data-control="cancel"
          disabled={busy}
          onClick={() => handleConfirm(job)}
          type="button"
        >
          Cancel
        </S.Button>
      </S.NextActions>
    );
  };

  const renderCancel = (job: TribesJob) =>
    playing && confirming === job.id ? (
      <CancelWork
        act={act}
        busy={busy}
        job={job}
        now={now}
        onCancelled={() => setConfirming(null)}
        onKeep={() => handleKeep(job)}
        queue={queue}
        state={state}
      />
    ) : null;

  const renderEmpty = () =>
    mate ? (
      <EmptyState scene="camp" title={`Nothing in ${mate.username}’s queue`}>
        When {mate.username} gathers, crafts or builds, the work shows here in the order it runs.
      </EmptyState>
    ) : (
      <EmptyState scene="camp" title="Nothing in your queue">
        Gather or craft {overview ? 'on the Work tab' : 'below'}, or build on the world map. You do one job at a time,
        and up to {span(length)} of work can wait in line.
      </EmptyState>
    );

  const renderFinish = (job: TribesJob) =>
    playing && finishing === job.id && canSpeedUp(job) ? (
      <Finish
        account={speedAccount}
        act={act}
        busy={busy}
        job={job}
        now={now}
        onAccount={setSpeedAccount}
        onClose={() => setFinishing(null)}
        queue={queue}
        state={state}
        tribe={tribe}
      />
    ) : null;

  // A job waiting its turn. Its number and start time follow a drag, so the new order reads before letting go.
  const renderNext = (job: TribesJob, index: number) => {
    const place = live ? moved(shown, live.from, live.to).indexOf(job) : index;
    const shift = offset(index);
    const title = jobTitle(state, job);
    const facts = [
      `Starts ${clock(starts?.[job.id] ?? Date.parse(job.start_at), now)}`,
      `takes ${span(jobSeconds(job))}`,
      jobOutput(job, false),
      ...jobFacts(state, job, !mate).map((fact) => fact.replace(/^./, (char) => char.toLowerCase())),
    ].filter(Boolean);
    return (
      <S.Next
        $lifted={live?.from === index}
        $sliding={!!live && live.from !== index}
        data-job={job.id}
        data-work={job.id}
        key={job.id}
        style={shift ? {transform: `translateY(${shift}px)`} : undefined}
      >
        <S.NextBody>
          {movable && (
            <S.Grip
              $held={live?.id === job.id}
              aria-disabled={busy || undefined}
              aria-label={`Reorder ${title}, place ${place + 1} of ${shown.length}. Drag, or press the up and down arrow keys.`}
              data-control="grip"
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
          <S.NextOrder aria-hidden>{place + 1}</S.NextOrder>
          <ItemIcon item={jobIcon(state, job)} size={32} />
          <div>
            <strong>
              {title}
              <S.KindTag $kind={job.kind}>{KIND_WORDS[job.kind].todo}</S.KindTag>
            </strong>
            <small>{facts.join(' · ')}</small>
          </div>
        </S.NextBody>
        {playing && renderActions(job)}
        {renderCancel(job)}
        {renderFinish(job)}
      </S.Next>
    );
  };

  const renderNow = (job: TribesJob) => {
    const end = Date.parse(job.end_at);
    const left = Math.max(0, (end - now) / 1000);
    const progress = jobProgress(job, now);
    const title = jobTitle(state, job);
    return (
      <S.Now $kind={job.kind} data-work={job.id}>
        <S.NowIcon $kind={job.kind}>
          <ItemIcon item={jobIcon(state, job)} size={40} />
        </S.NowIcon>
        <S.NowBody>
          <S.NowLabel $kind={job.kind}>
            <i />
            {KIND_WORDS[job.kind].doing} now
          </S.NowLabel>
          <S.NowTitle>{title}</S.NowTitle>
          <S.NowMeta>{jobFacts(state, job, !mate).join(' · ')}</S.NowMeta>
        </S.NowBody>
        <S.NowClock aria-label={`${duration(left, true)} left`} role="timer">
          <strong>{left > 0 ? duration(left, left < HOUR) : 'Finishing'}</strong>
          <span>{left > 0 ? `left · done ${clock(end, now)}` : 'any moment now'}</span>
        </S.NowClock>
        <S.NowBar>
          <Progress
            active={left > 0}
            color={S.KIND_COLORS[job.kind].fill}
            label={`${title} progress`}
            max={100}
            thick
            value={progress * 100}
          />
        </S.NowBar>
        <S.NowFoot>
          <span>{jobOutput(job, true) ?? `${Math.floor(progress * 100)}% done`}</span>
          {playing && renderActions(job)}
        </S.NowFoot>
        {renderCancel(job)}
        {renderFinish(job)}
      </S.Now>
    );
  };

  const renderStopped = () => (
    <S.Stopped role="status">
      <TriangleAlert size={14} />
      <div>
        {stopped.map((job) => (
          <p key={job.id}>{stoppedText(job, now)}</p>
        ))}
        {canPlay && (
          <small>
            A stopped gather does not start again.{' '}
            {go ? (
              <S.TextButton onClick={() => go(packStep(state, tribe).section)} type="button">
                Make room in your pack
              </S.TextButton>
            ) : (
              'Make room in your pack'
            )}
            , then queue another.
          </small>
        )}
      </div>
    </S.Stopped>
  );

  // One citizen to choose in the row above the queue, with how long their work runs, or that they stand idle
  const renderWho = (member: TribesMember | null) => {
    const id = member?.id ?? null;
    const theirs = member ? workQueue(state, now, member.id) : workQueue(state, now);
    const name = member?.username ?? state.viewer?.username ?? 'You';
    const busyFor = theirs.jobs.length ? span(theirs.bookedSeconds) : null;
    return (
      <S.WhoButton
        aria-label={`${member ? `${name}’s` : 'Your'} queue, ${busyFor ? `${busyFor} of work` : 'nothing queued'}`}
        aria-pressed={(mate?.id ?? null) === id}
        key={id ?? 'you'}
        onClick={() => handleWho(id)}
        type="button"
      >
        <S.WhoAvatar>
          <PlayerAvatar avatar={member ? member.avatar : state.viewer?.avatar} name={name} size={24} />
          <S.WhoStatus $busy={!!theirs.current} />
        </S.WhoAvatar>
        <strong>{member ? name : 'You'}</strong>
        <small>{busyFor ?? 'Idle'}</small>
      </S.WhoButton>
    );
  };

  const renderUpNext = () => {
    let hint = upcoming.length > 1 ? 'runs in this order' : 'starts when the job before it ends';
    if (movable) hint = 'drag a handle or use the arrows to reorder';
    return (
      <>
        <S.NextTitle>
          Up next <span>{hint}</span>
        </S.NextTitle>
        <S.NextList $dragging={!!live} aria-label="Up next" ref={list}>
          {shown.map(renderNext)}
        </S.NextList>
        <S.VisuallyHidden aria-live="polite" role="status">
          {announcement}
        </S.VisuallyHidden>
      </>
    );
  };

  return (
    <S.Card ref={card}>
      <S.QueueHead>
        <div>
          <S.Eyebrow>
            {mate ? (
              <>
                <Users size={14} /> {mate.username}’s work
              </>
            ) : (
              <>
                <Timer size={14} /> Your work
              </>
            )}
          </S.Eyebrow>
          <h2>Work queue</h2>
        </div>
        {overview && canPlay && go && (
          <S.Button $secondary $size="small" onClick={() => go('work')} type="button">
            Queue work <ArrowRight size={14} />
          </S.Button>
        )}
      </S.QueueHead>
      {mates.length > 0 && (
        <S.Whos aria-label="Whose queue to show" role="group">
          {renderWho(null)}
          {mates.map(renderWho)}
        </S.Whos>
      )}
      <Timeline mate={mate?.username} now={now} queue={queue} state={state} />
      {current && renderNow(current)}
      {!jobs.length && renderEmpty()}
      {shown.length > 0 && renderUpNext()}
      {jobs.length > 0 && !mate && (
        <S.QueueHint>
          Cancel shows what comes back before anything is cancelled. When a job is cancelled, finished early or stopped
          by a full pack, the work behind it moves up. Materials set aside for queued work keep their space in storage
          until they are used.
          {paid &&
            ' Construction, upgrades, repairs and re-arming can be finished at once for 1 TNB for each minute until it would be done, its wait in your queue included. Finish now shows what the price covers, and nothing is paid until you confirm it.'}
        </S.QueueHint>
      )}
      {stopped.length > 0 && renderStopped()}
    </S.Card>
  );
};

export default Queue;
