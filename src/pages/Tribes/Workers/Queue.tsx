import {useState} from 'react';
import {ArrowDown, ArrowRight, ArrowUp, Timer, TriangleAlert, Zap} from 'lucide-react';

import {TribesAccount, TribesJob, TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, duration} from '../common';
import EmptyState from '../components/EmptyState';
import Progress from '../components/Progress';
import {packStep} from '../Inventory/model';

import Finish from './Finish';
import {
  cannotSpeedUp,
  canSpeedUp,
  clock,
  jobFacts,
  jobIcon,
  jobOutput,
  jobProgress,
  jobSeconds,
  jobTitle,
  KIND_WORDS,
  span,
  speedUpPrice,
  stoppedGathers,
  stoppedText,
  workQueue,
} from './model';
import * as S from './Styles';
import Timeline from './Timeline';

const HOUR = 3600;

// The player's own work: the job being done now with its clock, what waits behind it, and how much of the queue's
// length is taken. A player does one job at a time, so the order is the plan. On the overview the queue stands away
// from the forms that fill it, so it links to them. A building can be finished at once for TNB: its button opens the
// price under the job, and nothing is paid until the price is confirmed there. A gather that a full pack ended early
// has left the queue, so the foot of the card says what became of it. Nothing above it moves when it appears.
const Queue = ({act, busy, canPlay, go, now, overview, state, tribe}: TribesPanelProps & {overview?: boolean}) => {
  const [confirming, setConfirming] = useState<number | null>(null);
  const [finishing, setFinishing] = useState<number | null>(null);
  const [speedAccount, setSpeedAccount] = useState<TribesAccount>('personal');
  const queue = workQueue(state, now);
  const {current, jobs, upcoming} = queue;
  const length = state.catalog.queue_seconds;
  const paid = canPlay && jobs.some(canSpeedUp);
  const stopped = stoppedGathers(state, now);

  const handleCancel = async (job: TribesJob) => {
    await act('cancel_job', {job_id: job.id});
    setConfirming(null);
  };

  const handleMove = (job: TribesJob, before?: TribesJob) =>
    act('move_job', {before_job_id: before?.id ?? null, job_id: job.id});

  const handleConfirm = (job: TribesJob) => {
    setFinishing(null);
    setConfirming(job.id);
  };

  const handleFinish = (job: TribesJob) => setFinishing((value) => (value === job.id ? null : job.id));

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
        {canSpeedUp(job) && (
          <S.Button
            $secondary={finishing === job.id}
            $size="small"
            $variant={finishing === job.id ? undefined : 'accent'}
            aria-expanded={finishing === job.id}
            onClick={() => handleFinish(job)}
            title="See what the price covers before you pay"
            type="button"
          >
            <Zap size={14} />
            Finish · {count(speedUpPrice(job, now))} TNB
          </S.Button>
        )}
        {cannotSpeedUp(state.catalog, job) && <S.NoFinish>Cannot be finished early with TNB</S.NoFinish>}
        <S.Button $secondary $size="small" disabled={busy} onClick={() => handleConfirm(job)} type="button">
          Cancel
        </S.Button>
      </S.NextActions>
    );
  };

  const renderFinish = (job: TribesJob) =>
    canPlay && finishing === job.id && canSpeedUp(job) ? (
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

  const renderNext = (job: TribesJob, index: number) => {
    const facts = [
      `Starts ${clock(Date.parse(job.start_at), now)}`,
      `takes ${span(jobSeconds(job))}`,
      jobOutput(job, false),
      ...jobFacts(state, job).map((fact) => fact.replace(/^./, (char) => char.toLowerCase())),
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
          </div>
        </S.NextBody>
        {canPlay && renderActions(job)}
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
          <S.NowMeta>{jobFacts(state, job).join(' · ')}</S.NowMeta>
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
          {canPlay && renderActions(job)}
        </S.NowFoot>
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
      <Timeline now={now} queue={queue} state={state} />
      {current && renderNow(current)}
      {!jobs.length && (
        <EmptyState scene="camp" title="Nothing in your queue">
          Gather or craft {overview ? 'in Production' : 'below'}, or build on the world map. You do one job at a time,
          and up to {span(length)} of work can wait in line.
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
      {jobs.length > 0 && (
        <S.QueueHint>
          Cancelling keeps what was already made or gathered and returns the unused materials to where they came from.
          When a job is cancelled, finished early or stopped by a full pack, the work behind it moves up. Materials set
          aside for queued work keep their space in storage until they are used.
          {paid &&
            ' A building can be finished at once for 1 TNB for each minute until it would be done, its wait in your queue included. Finish shows what the price covers, and nothing is paid until you confirm it.'}
        </S.QueueHint>
      )}
      {stopped.length > 0 && renderStopped()}
    </S.Card>
  );
};

export default Queue;
