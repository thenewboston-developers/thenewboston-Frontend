import {useState} from 'react';
import {ArrowDown, ArrowRight, ArrowUp, Timer, TriangleAlert, Zap} from 'lucide-react';

import {TribesAccount, TribesJob, TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {AccountField, ACCOUNTS, count, duration, plotName} from '../common';
import EmptyState from '../components/EmptyState';
import Progress from '../components/Progress';

import {
  canSpeedUp,
  clock,
  jobIcon,
  jobOutput,
  jobPlot,
  jobProgress,
  jobSeconds,
  jobTitle,
  KIND_WORDS,
  span,
  speedUpPrice,
  workQueue,
} from './model';
import * as S from './Styles';

const HOUR = 3600;
const TICKS = [0.25, 0.5, 0.75, 1];

// The player's own work: the job being done now with its clock, what waits behind it, and how much of the queue's
// length is taken. A player does one job at a time, so the order is the plan. On the overview the queue stands away
// from the forms that fill it, so it links to them.
const Queue = ({act, busy, canPlay, go, now, overview, state}: TribesPanelProps & {overview?: boolean}) => {
  const [confirming, setConfirming] = useState<number | null>(null);
  const [speedAccount, setSpeedAccount] = useState<TribesAccount>('personal');
  const queue = workQueue(state, now);
  const {current, jobs, upcoming} = queue;
  const length = state.catalog.queue_seconds;
  const paid = canPlay && jobs.some((job) => canSpeedUp(state.catalog, job));

  const handleCancel = async (job: TribesJob) => {
    await act('cancel_job', {job_id: job.id});
    setConfirming(null);
  };

  const handleMove = (job: TribesJob, before?: TribesJob) =>
    act('move_job', {before_job_id: before?.id ?? null, job_id: job.id});

  const handleSpeedUp = (job: TribesJob) => act('speed_up', {account: speedAccount, job_id: job.id});

  const renderActions = (job: TribesJob) => {
    const title = jobTitle(state, job).toLowerCase();
    const position = upcoming.indexOf(job);
    if (confirming === job.id)
      return (
        <S.Confirm>
          <span>Cancel this work?</span>
          <S.Button $secondary $size="small" onClick={() => setConfirming(null)} type="button">
            Keep
          </S.Button>
          <S.Button $size="small" $variant="danger" disabled={busy} onClick={() => handleCancel(job)} type="button">
            Cancel work
          </S.Button>
        </S.Confirm>
      );
    return (
      <S.NextActions>
        {position >= 0 && upcoming.length > 1 && (
          <>
            <S.IconButton
              aria-label={`Move ${title} earlier`}
              disabled={busy || position === 0}
              onClick={() => handleMove(job, upcoming[position - 1])}
              type="button"
            >
              <ArrowUp size={16} />
            </S.IconButton>
            <S.IconButton
              aria-label={`Move ${title} later`}
              disabled={busy || position === upcoming.length - 1}
              onClick={() => handleMove(job, upcoming[position + 2])}
              type="button"
            >
              <ArrowDown size={16} />
            </S.IconButton>
          </>
        )}
        {canSpeedUp(state.catalog, job) && (
          <S.Button
            $size="small"
            $variant="accent"
            disabled={busy || !job.speed_up_price}
            onClick={() => handleSpeedUp(job)}
            type="button"
          >
            <Zap size={14} />
            Finish · {count(speedUpPrice(job, now))} TNB
          </S.Button>
        )}
        <S.Button $secondary $size="small" disabled={busy} onClick={() => setConfirming(job.id)} type="button">
          Cancel
        </S.Button>
      </S.NextActions>
    );
  };

  const renderFacts = (job: TribesJob) => {
    const plot = jobPlot(state, job);
    return [
      plot && job.kind !== 'settle' ? `On ${plotName(plot)}` : null,
      job.destination ? `Delivers to ${ACCOUNTS.goods[job.destination].text.toLowerCase()}` : null,
    ].filter(Boolean);
  };

  const renderNext = (job: TribesJob, index: number) => {
    const facts = [
      `Starts ${clock(Date.parse(job.start_at), now)}`,
      `takes ${span(jobSeconds(job))}`,
      jobOutput(state.catalog, job, false),
      ...renderFacts(job).map((fact) => fact!.replace(/^./, (char) => char.toLowerCase())),
    ].filter(Boolean);
    return (
      <S.Next key={job.id}>
        <S.NextBody>
          <S.NextOrder aria-hidden>{index + 1}</S.NextOrder>
          <ItemIcon item={jobIcon(job)} size={32} />
          <div>
            <strong>
              {jobTitle(state, job)}
              <S.KindTag $kind={job.kind}>{KIND_WORDS[job.kind].todo}</S.KindTag>
            </strong>
            <small>{facts.join(' · ')}</small>
            {renderOverflow(job)}
          </div>
        </S.NextBody>
        {canPlay && renderActions(job)}
      </S.Next>
    );
  };

  const renderNow = (job: TribesJob) => {
    const end = Date.parse(job.end_at);
    const left = Math.max(0, (end - now) / 1000);
    const progress = jobProgress(job, now);
    const title = jobTitle(state, job);
    return (
      <S.Now $kind={job.kind}>
        <S.NowIcon $kind={job.kind}>
          <ItemIcon item={jobIcon(job)} size={40} />
        </S.NowIcon>
        <S.NowBody>
          <S.NowLabel $kind={job.kind}>
            <i />
            {KIND_WORDS[job.kind].doing} now
          </S.NowLabel>
          <S.NowTitle>{title}</S.NowTitle>
          <S.NowMeta>{renderFacts(job).join(' · ')}</S.NowMeta>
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
          <span>{jobOutput(state.catalog, job, true) ?? `${Math.floor(progress * 100)}% done`}</span>
          {canPlay && renderActions(job)}
        </S.NowFoot>
        {renderOverflow(job)}
      </S.Now>
    );
  };

  const renderOverflow = (job: TribesJob) =>
    job.storage_warning ? (
      <S.Note $tone="warn" role="status">
        <TriangleAlert size={14} />
        Storage may be full when this arrives. What does not fit is lost.
      </S.Note>
    ) : null;

  const renderTimeline = () => (
    <S.Timeline
      aria-label={`${span(queue.bookedSeconds)} of work queued. ${span(queue.freeSeconds)} more fits.`}
      role="img"
    >
      <S.TimelineTrack>
        {jobs.map((job) => {
          const start = Math.max(now, Date.parse(job.start_at));
          const left = (start - now) / 1000 / length;
          const width = Math.max(0, (Date.parse(job.end_at) - start) / 1000 / length);
          return (
            <S.TimelineSegment
              $kind={job.kind}
              $running={job === current}
              key={job.id}
              style={{left: `${Math.min(100, left * 100)}%`, width: `${Math.min(100 - left * 100, width * 100)}%`}}
            />
          );
        })}
        {queue.cutShort && (
          <S.TimelineBlocked style={{width: `${Math.min(100, (1 - queue.windowSeconds / length) * 100)}%`}} />
        )}
      </S.TimelineTrack>
      <S.TimelineTicks aria-hidden>
        <span>Now</span>
        {TICKS.map((tick) => (
          <span key={tick}>{Math.round((length * tick) / HOUR)}h</span>
        ))}
      </S.TimelineTicks>
    </S.Timeline>
  );

  return (
    <S.Card>
      <S.QueueHead>
        <div>
          <S.Eyebrow>
            <Timer size={14} /> Your work
          </S.Eyebrow>
          <h2>Work queue</h2>
        </div>
        <S.QueueSide>
          <S.QueueFigure>
            <strong>{span(jobs.length ? queue.bookedSeconds : queue.freeSeconds)}</strong>
            <span>{jobs.length ? `queued · ${span(queue.freeSeconds)} more fits` : 'free in your queue'}</span>
          </S.QueueFigure>
          {overview && canPlay && go && (
            <S.Button $secondary $size="small" onClick={() => go('production')} type="button">
              Queue work <ArrowRight size={14} />
            </S.Button>
          )}
        </S.QueueSide>
      </S.QueueHead>
      {renderTimeline()}
      {current && renderNow(current)}
      {!jobs.length && (
        <EmptyState scene="camp" title="Nothing in your queue">
          Gather or craft {overview ? 'in Production' : 'below'}, or place a building on the world map. You do one job
          at a time, and up to {span(length)} of work can wait in line.
        </EmptyState>
      )}
      {upcoming.length > 0 && (
        <>
          <S.NextTitle>
            Up next <span>{upcoming.length > 1 ? 'runs in this order' : 'starts when the job before it ends'}</span>
          </S.NextTitle>
          <S.NextList aria-label="Up next">{upcoming.map(renderNext)}</S.NextList>
        </>
      )}
      {paid && (
        <S.SpeedUp>
          <span>Finishing a building at once costs 1 TNB for each minute left and is final.</span>
          <AccountField label="Pay for it from" mode="tnb" onChange={setSpeedAccount} value={speedAccount} />
        </S.SpeedUp>
      )}
      {jobs.length > 0 && (
        <S.QueueHint>
          Cancelling returns the materials that were not used. Materials set aside for queued work keep their space in
          storage until they are used.
        </S.QueueHint>
      )}
    </S.Card>
  );
};

export default Queue;
