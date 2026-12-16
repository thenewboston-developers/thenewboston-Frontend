import {KeyboardEvent, useEffect, useId, useRef} from 'react';

import {TribesAction, TribesJob, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, goodsPlace} from '../common';
import {goodsName} from '../Inventory/model';
import {prefersReducedMotion} from '../IsoMap/support';

import {cancelPreview, clock, jobTitle, WorkQueue} from './model';
import * as S from './Styles';

const NOUNS: Record<TribesJob['kind'], string> = {
  build: 'construction',
  craft: 'crafting',
  gather: 'gathering',
  rearm: 're-arming',
  repair: 'repairs',
  research: 'research',
  settle: 'claim',
  upgrade: 'upgrade',
};

// Asks before a job is cancelled, and says first what that would do: what comes back and where to, what is kept, what
// is lost, and which work moves up. It opens under the job in the queue and on the card of a site on the plot map.
// What comes back is the server's own count, so it is what the player gets.
const CancelWork = ({
  act,
  busy,
  job,
  now,
  onCancelled,
  onKeep,
  queue,
  state,
}: {
  act: TribesAction;
  busy: boolean;
  job: TribesJob;
  now: number;
  onCancelled: () => void;
  onKeep: () => void;
  // The queue of the citizen doing the work, who is the only one who can cancel it
  queue: WorkQueue;
  state: TribesState;
}) => {
  const headingId = useId();
  const keep = useRef<HTMLButtonElement>(null);
  const question = useRef<HTMLDivElement>(null);
  const {ends, keeps, lost, refund, sooner} = cancelPreview(state, queue, job, now);
  const goods = refund?.items ?? [];
  const empty = !!refund && !goods.length && !refund.tnb;
  const percent = Math.floor(lost * 100);

  const handleCancel = async () => {
    if (await act('cancel_job', {job_id: job.id})) onCancelled();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    onKeep();
  };

  // The question takes the focus, on its safe answer, and comes into view where it opened below the fold
  useEffect(() => {
    keep.current?.focus({preventScroll: true});
    question.current?.scrollIntoView?.({behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest'});
  }, []);

  return (
    <S.CancelWork aria-labelledby={headingId} onKeyDown={handleKeyDown} ref={question} role="group">
      <strong id={headingId}>
        Cancel {job.kind === 'settle' ? 'the claim on' : `${NOUNS[job.kind]}:`} {jobTitle(state, job)}?
      </strong>
      <dl>
        <div>
          <dt>Comes back</dt>
          <dd>
            {goods.map(([item, amount]) => (
              <S.CancelGood key={item}>
                <ItemIcon item={item} size={18} />
                {goodsName(item, amount)}
              </S.CancelGood>
            ))}
            {goods.length > 0 && (
              <span>
                to{' '}
                {goodsPlace(
                  state.catalog,
                  job.source,
                  goods.map(([item]) => item),
                )}
              </span>
            )}
            {!!refund?.tnb && (
              <>
                <S.CancelGood>
                  <ItemIcon item="tnb" size={18} />
                  {count(refund.tnb)} TNB
                </S.CancelGood>
                <span>to the treasury</span>
              </>
            )}
            {empty && <span>Nothing: this work has no materials set aside.</span>}
            {!refund && <span>The unused materials, to where they came from.</span>}
          </dd>
        </div>
        {keeps && (
          <div>
            <dt>You keep</dt>
            <dd>{keeps}</dd>
          </div>
        )}
        {percent > 0 && (
          <div>
            <dt>You lose</dt>
            <dd>The {percent}% of the work done so far</dd>
          </div>
        )}
      </dl>
      {(ends || sooner) && (
        <small>
          {ends}
          {sooner &&
            ` ${jobTitle(state, sooner.job)} moves up and starts around ${clock(sooner.startsAt, now)} instead of ${clock(Date.parse(sooner.job.start_at), now)}.`}
        </small>
      )}
      <S.CancelFoot>
        <S.Button $secondary $size="small" onClick={onKeep} ref={keep} type="button">
          Keep it
        </S.Button>
        <S.Button $size="small" $variant="danger" disabled={busy} onClick={handleCancel} type="button">
          Cancel work
        </S.Button>
      </S.CancelFoot>
    </S.CancelWork>
  );
};

export default CancelWork;
