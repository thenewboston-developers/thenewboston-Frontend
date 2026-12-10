import {TribesJob, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import useBarTip, {BarPointer} from '../useBarTip';

import {
  clock,
  jobFacts,
  jobIcon,
  jobOutput,
  jobSeconds,
  jobTitle,
  KIND_WORDS,
  span,
  timelineAt,
  WorkQueue,
} from './model';
import * as S from './Styles';

const BLOCKED = 'blocked';
const HOUR = 3600;
const TICKS = [0.25, 0.5, 0.75, 1];

const sentence = (text: string) => text.replace(/^./, (char) => char.toUpperCase());

// The queue's length as a bar, where each job takes the share its time does, with how much is queued and how much
// more fits written above it. Pointing at a part of the bar says what is queued then.
const Timeline = ({
  mate,
  now,
  queue,
  state,
}: {
  // The citizen whose queue this is, when it is not the viewer's
  mate?: string;
  now: number;
  queue: WorkQueue;
  state: TribesState;
}) => {
  const tip = useBarTip();
  const {current, jobs} = queue;
  const length = state.catalog.queue_seconds;

  const renderBlocked = () => (
    <>
      <S.TipTitle>Tournament over</S.TipTitle>
      <S.TipLine>Ends {clock(Date.parse(state.tournament.ends_at), now)}</S.TipLine>
      <S.TipLine>Work has to finish before then</S.TipLine>
    </>
  );

  const renderFree = (from: number, until?: number) => {
    let when = `Free now · ${span(queue.freeSeconds)} of work fits`;
    if (until) when = `${clock(from, now)} to ${clock(until, now)} · ${span((until - from) / 1000)} idle`;
    else if (jobs.length) when = `Free from ${clock(from, now)} · ${span(queue.freeSeconds)} more fits`;
    return (
      <>
        <S.TipTitle>Nothing queued</S.TipTitle>
        <S.TipLine>{when}</S.TipLine>
        {until && <S.TipLine>New work goes after {mate ? `${mate}’s` : 'your'} last job</S.TipLine>}
      </>
    );
  };

  const renderJob = (job: TribesJob) => {
    const running = job === current;
    const start = Date.parse(job.start_at);
    const end = Date.parse(job.end_at);
    const facts = jobFacts(state, job, !mate);
    const output = jobOutput(job, running);
    const words = KIND_WORDS[job.kind];
    return (
      <>
        <S.TipLabel $color={S.KIND_COLORS[job.kind].line}>
          <S.TipDot $kind={job.kind} />
          {running ? `${words.doing} now` : `${words.todo} · starts in ${span((start - now) / 1000)}`}
        </S.TipLabel>
        <S.TipTitle>
          <ItemIcon item={jobIcon(state, job)} size={22} />
          {jobTitle(state, job)}
        </S.TipTitle>
        <S.TipLine>
          {running
            ? `Until ${clock(end, now)} · ${span((end - now) / 1000)} left`
            : `${clock(start, now)} to ${clock(end, now)} · takes ${span(jobSeconds(job))}`}
        </S.TipLine>
        {output && <S.TipLine>{sentence(output)}</S.TipLine>}
        {facts.length > 0 && <S.TipLine>{facts.join(' · ')}</S.TipLine>}
      </>
    );
  };

  // The part of the bar under the pointer decides what the tip says. A sliver of a job is drawn wider than its time,
  // so the time under the pointer is only asked where the bar is empty.
  const renderTip = ({part, share}: BarPointer) => {
    if (part === BLOCKED) return renderBlocked();
    const spot = timelineAt(queue, now + share * length * 1000, now);
    const job = jobs.find((entry) => String(entry.id) === part) ?? spot.job;
    return job ? renderJob(job) : renderFree(spot.from, spot.until);
  };

  return (
    <S.Timeline
      aria-label={`${span(queue.bookedSeconds)} of work queued. ${span(queue.freeSeconds)} more fits.`}
      role="img"
    >
      <S.TimelineSummary>
        {jobs.length ? (
          <>
            <span>
              <strong>{span(queue.bookedSeconds)}</strong> queued
            </span>
            <span>{span(queue.freeSeconds)} more fits</span>
          </>
        ) : (
          <span>
            <strong>{span(queue.freeSeconds)}</strong> free in {mate ? 'their' : 'your'} queue
          </span>
        )}
      </S.TimelineSummary>
      <S.TimelineTrack {...tip.bar}>
        {jobs.map((job) => {
          const start = Math.max(now, Date.parse(job.start_at));
          const left = (start - now) / 1000 / length;
          const width = Math.max(0, (Date.parse(job.end_at) - start) / 1000 / length);
          return (
            <S.TimelineSegment
              $kind={job.kind}
              $running={job === current}
              data-part={job.id}
              key={job.id}
              style={{left: `${Math.min(100, left * 100)}%`, width: `${Math.min(100 - left * 100, width * 100)}%`}}
            />
          );
        })}
        {queue.cutShort && (
          <S.TimelineBlocked
            data-part={BLOCKED}
            style={{width: `${Math.min(100, (1 - queue.windowSeconds / length) * 100)}%`}}
          />
        )}
      </S.TimelineTrack>
      <S.TimelineTicks aria-hidden>
        <span>Now</span>
        {TICKS.map((tick) => (
          <span key={tick}>{Math.round((length * tick) / HOUR)}h</span>
        ))}
      </S.TimelineTicks>
      {tip.renderTip(renderTip)}
    </S.Timeline>
  );
};

export default Timeline;
