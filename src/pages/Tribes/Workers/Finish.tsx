import {KeyboardEvent, useEffect, useRef, useState} from 'react';
import {ArrowUp, X} from 'lucide-react';

import {Tribe, TribesAccount, TribesAction, TribesJob, TribesState} from 'types/tribes';

import {AccountField, count, memberName} from '../common';
import TnbButton from '../components/TnbButton';

import {cheaperFinish, clock, finishQuote, jobTitle, span, WorkQueue} from './model';
import * as S from './Styles';

const HOLDERS: Record<TribesAccount, string> = {personal: 'Your wallet', tribe: 'The treasury'};

// The jobs a building waits behind, named while they are few enough to read at a glance
const aheadText = (state: TribesState, ahead: TribesJob[]) => {
  const names = ahead.map((job) => jobTitle(state, job).toLowerCase());
  if (!names.length) return '';
  if (names.length > 2) return `behind ${names.length} jobs`;
  return `behind ${names.join(' and ')}`;
};

// Opens before anything is paid: under a job in the queue, or on the card of a construction site on the plot map. It
// says what finishing the construction at once costs and why: the price covers every minute until it would be done on
// its own, so work that still waits in its builder's queue pays for that wait too. When moving it to the front would
// make it cheaper, it offers that first, to the builder only, since nobody reorders another citizen's queue. The
// account that pays sits next to the button that pays, and the server is told the price that was shown, so a price
// that rose in the meantime is never charged without being shown and confirmed again. `queue` is the queue of the
// citizen doing the work, who need not be the one who pays.
const Finish = ({
  account,
  act,
  busy,
  job,
  now,
  onAccount,
  onClose,
  onPaid,
  queue,
  state,
  tribe,
}: {
  account: TribesAccount;
  act: TribesAction;
  busy: boolean;
  job: TribesJob;
  now: number;
  onAccount: (account: TribesAccount) => void;
  onClose: () => void;
  // After the payment went through, for a place that has more to bring up to date than the queue
  onPaid?: () => void;
  queue: WorkQueue;
  state: TribesState;
  tribe?: Tribe;
}) => {
  // The price the player agreed to on an attempt that did not go through
  const [refused, setRefused] = useState<number | null>(null);
  const panel = useRef<HTMLElement>(null);
  const quote = finishQuote(queue, job, now);
  const mine = job.user_id === state.viewer?.id;
  const cheaper = mine ? cheaperFinish(queue, job, now) : undefined;
  const whose = mine ? 'your' : `${memberName(state, job.user_id)}’s`;
  const suffix = {rearm: ' re-arm', repair: ' repair', upgrade: ' upgrade'};
  const name = `${jobTitle(state, job).toLowerCase()}${suffix[job.kind as keyof typeof suffix] ?? ''}`;
  const balance = (account === 'personal' ? state.viewer?.wallet_balance : tribe?.treasury) ?? 0;
  const short = quote.total - balance;
  const rose = refused !== null && quote.total > refused;
  const waiting = quote.waitPrice > 0;

  useEffect(() => {
    panel.current?.focus({preventScroll: true});
  }, []);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    // The price answers it, rather than a panel the queue is shown in
    event.stopPropagation();
    onClose();
  };

  const handleMove = () => {
    if (cheaper) act('move_job', {before_job_id: cheaper.before.id, job_id: job.id});
  };

  const handlePay = async () => {
    const agreed = quote.total;
    if (!(await act('speed_up', {account, job_id: job.id, max_price: agreed}))) return setRefused(agreed);
    onClose();
    onPaid?.();
  };

  const renderNote = () => {
    if (short > 0)
      return (
        <S.Note $tone="alert" role="status">
          {HOLDERS[account]} holds {count(balance)} TNB, {count(short)} TNB short of the price.
        </S.Note>
      );
    if (rose)
      return (
        <S.Note $tone="warn" role="status">
          The price rose from the {count(refused)} TNB you agreed to, because {whose} queue changed. Nothing was paid.
        </S.Note>
      );
    return (
      <S.Note role="status">
        {HOLDERS[account]} holds {count(balance)} TNB.
      </S.Note>
    );
  };

  return (
    <S.Finish aria-label={`Finish the ${name} now`} onKeyDown={handleKeyDown} ref={panel} role="group" tabIndex={-1}>
      <S.FinishHead>
        <div>
          <h4>Finish the {name} now</h4>
          <p>
            You pay 1 TNB for each minute until it would be done on its own, at {clock(quote.doneAt, now)}
            {waiting ? `. It has not started yet, so that includes its wait in ${whose} queue.` : '.'}
          </p>
        </div>
        <S.IconButton aria-label="Close the price" onClick={onClose} type="button">
          <X size={16} />
        </S.IconButton>
      </S.FinishHead>
      <S.FinishLines>
        {waiting && (
          <div>
            <dt>
              Waiting in {whose} queue <small>{aheadText(state, quote.ahead)}</small>
            </dt>
            <dd>{span(quote.waitPrice * 60)}</dd>
            <dd>{count(quote.waitPrice)} TNB</dd>
          </div>
        )}
        {waiting && (
          <div>
            <dt>Construction</dt>
            <dd>{span(quote.buildPrice * 60)}</dd>
            <dd>{count(quote.buildPrice)} TNB</dd>
          </div>
        )}
        <div>
          <dt>{waiting ? 'To finish it now' : 'Construction left'}</dt>
          <dd>{span(quote.total * 60)}</dd>
          <dd>
            {rose && <s aria-label={`was ${count(refused)} TNB`}>{count(refused)}</s>}
            {count(quote.total)} TNB
          </dd>
        </div>
      </S.FinishLines>
      <S.Hint>A started minute counts as a whole one. The price falls as time passes, and a payment is final.</S.Hint>
      {cheaper && (
        <S.FinishTip>
          <div>
            <strong>It costs {count(cheaper.total)} TNB at the front of your queue</strong>
            <span>
              That is {count(cheaper.saving)} TNB less. Ahead of the work that has not started, it{' '}
              {queue.current ? 'waits only for the job you are doing now' : 'has nothing to wait for'}. The rest of your
              queue runs in the same order either way.
            </span>
          </div>
          <S.Button $secondary $size="small" disabled={busy} onClick={handleMove} type="button">
            <ArrowUp size={14} />
            Move it first
          </S.Button>
        </S.FinishTip>
      )}
      <S.FinishPay>
        <AccountField label="Pay from" mode="tnb" name={`finish-${job.id}`} onChange={onAccount} value={account} />
        <S.FinishFoot>
          <S.Button $secondary $size="small" onClick={onClose} type="button">
            Not now
          </S.Button>
          <TnbButton disabled={busy || short > 0} joiner=" " onClick={handlePay} price={quote.total} size="small">
            Pay
          </TnbButton>
        </S.FinishFoot>
      </S.FinishPay>
      {renderNote()}
    </S.Finish>
  );
};

export default Finish;
