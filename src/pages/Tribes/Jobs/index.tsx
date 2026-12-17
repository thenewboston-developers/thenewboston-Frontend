// The job board: goods that players and countries ask for, each with the TNB it pays. Every job is public. The whole
// reward is set aside when a job is posted and paid out as the goods arrive, so a delivery never waits on anyone's
// word. Beside the board, the case for posting a job, whose form opens in a dialog, and the board's rules.

import {useEffect, useRef, useState} from 'react';
import {useLocation} from 'react-router-dom';
import {
  Check,
  ClipboardList,
  Coins,
  Handshake,
  Landmark,
  Lock,
  PackageCheck,
  Plus,
  Undo2,
  UserRound,
} from 'lucide-react';

import {TribesAccount, TribesContract, TribesContractLine, TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, dayName, label, time} from '../common';
import EmptyState from '../components/EmptyState';
import Flag from '../components/Flag';
import PlayerAvatar from '../components/PlayerAvatar';
import Progress from '../components/Progress';
import {holdings, PLACES} from '../Market/market';
import {palette} from '../theme';

import DeliverJob from './Deliver';
import {
  canCancel,
  contracts,
  isManaged,
  isOpen,
  left,
  poster,
  progress,
  sortContracts,
  sources,
  unpaid,
  View,
} from './model';
import PostJob from './Post';
import * as S from './Styles';

// How many of the players a job has paid are named under it
const SUPPLIERS_SHOWN = 4;

const VIEWS: {id: View; text: string}[] = [
  {id: 'open', text: 'Open jobs'},
  {id: 'mine', text: 'My jobs'},
  {id: 'closed', text: 'Closed'},
];

interface CardProps extends Pick<TribesPanelProps, 'canPlay' | 'now' | 'state' | 'tribe'> {
  confirming: boolean;
  contract: TribesContract;
  marked: boolean;
  onCancel: (contract: TribesContract) => void;
  onConfirm: (contract: TribesContract | null) => void;
  onDeliver: (contract: TribesContract, line: TribesContractLine) => void;
  // The tournament is running, so jobs can still be taken down
  running: boolean;
}

// One job: who posted it, each kind of goods it asks for with what the rest pays, and who it has paid so far
const Card = ({
  canPlay,
  confirming,
  contract,
  marked,
  now,
  onCancel,
  onConfirm,
  onDeliver,
  running,
  state,
  tribe,
}: CardProps) => {
  const keep = useRef<HTMLButtonElement>(null);
  const allowed = sources(state, tribe, contract);
  const open = isOpen(contract);
  const removable = running && canCancel(state, tribe, contract);
  const started = contract.lines.some((line) => line.delivered > 0);
  const who = poster(state, contract);
  let tone: S.StatusTone = started ? 'moving' : 'waiting';
  if (!open) tone = contract.status === 'completed' ? 'done' : 'over';

  // Everything a player was paid by this job, whichever goods they brought. A delivery from a country's stores is the
  // country's, so it is counted apart from the same player's own.
  const paid = new Map<
    string,
    {account: TribesAccount; avatar: string | null; id: number; name: string; paid: number}
  >();
  contract.suppliers.forEach((supplier) => {
    const key = `${supplier.user_id}:${supplier.account}:${supplier.tribe_id}`;
    const country = state.tribes.find((entry) => entry.id === supplier.tribe_id);
    const name =
      supplier.account === 'tribe' ? `${supplier.username} for ${country?.name ?? 'a country'}` : supplier.username;
    const entry = paid.get(key) ?? {
      account: supplier.account,
      avatar: supplier.avatar,
      id: supplier.user_id,
      name,
      paid: 0,
    };
    paid.set(key, {...entry, paid: entry.paid + supplier.paid});
  });
  const suppliers = Array.from(paid.values()).sort((a, b) => b.paid - a.paid);

  // The question takes the focus so a keyboard player answers it straight away
  useEffect(() => {
    if (confirming) keep.current?.focus();
  }, [confirming]);

  const renderAction = (line: TribesContractLine) => {
    const name = label(line.item).toLowerCase();
    if (!left(line))
      return (
        <>
          <Check aria-hidden size={14} /> Delivered
        </>
      );
    if (!allowed.length) return 'Your job';
    if (!allowed.some((account) => (holdings(state, tribe, account)[line.item] ?? 0) > 0)) return 'You have none';
    return (
      <S.Button
        $secondary
        $size="small"
        aria-haspopup="dialog"
        aria-label={`Deliver ${name} for the job ${contract.title}`}
        onClick={() => onDeliver(contract, line)}
        type="button"
      >
        Deliver
      </S.Button>
    );
  };

  const renderPay = (line: TribesContractLine) => {
    if (!open)
      return (
        <>
          {count(line.paid)} TNB
          <small>{line.paid < line.reward ? `paid of ${count(line.reward)}` : 'paid'}</small>
        </>
      );
    if (!left(line))
      return (
        <>
          {count(line.reward)} TNB<small>paid in full</small>
        </>
      );
    return (
      <>
        {count(line.reward - line.paid)} TNB<small>for {count(left(line))} more</small>
      </>
    );
  };

  const renderWho = () => {
    const posted = `${dayName(contract.created_at, now)}, ${time(contract.created_at)}`;
    if (who.kind === 'country')
      return (
        <S.Who>
          <strong>{who.name}</strong>
          <span>
            · posted by <S.ProfileLink to={`/profile/${contract.user_id}`}>{contract.username}</S.ProfileLink>
          </span>
          <span>· {posted}</span>
        </S.Who>
      );
    return (
      <S.Who>
        <span>
          <S.AvatarLink aria-hidden="true" tabIndex={-1} to={`/profile/${contract.user_id}`}>
            <PlayerAvatar avatar={contract.avatar} name={contract.username} size={18} />
          </S.AvatarLink>
          <strong>
            <S.ProfileLink to={`/profile/${contract.user_id}`}>{contract.username}</S.ProfileLink>
          </strong>
        </span>
        <span>· private job</span>
        <span>· {posted}</span>
      </S.Who>
    );
  };

  return (
    <S.Job $marked={marked} id={`job-${contract.id}`}>
      <S.JobHead>
        <S.Mark>
          {who.country ? (
            <Flag code={who.country.country_code} name={who.country.name} size={30} />
          ) : (
            <UserRound aria-hidden color={palette.faint} size={24} />
          )}
        </S.Mark>
        <h3>{contract.title}</h3>
        {renderWho()}
        <S.Reward>
          {count(contract.reward)} <small>TNB</small>
        </S.Reward>
        <S.Status $tone={tone}>{progress(contract)}</S.Status>
      </S.JobHead>
      <S.Lines aria-label={`Goods for the job ${contract.title}`}>
        {contract.lines.map((line) => (
          <S.Line $actions={open && canPlay} key={line.item}>
            <S.LineIcon>
              <ItemIcon item={line.item} size={32} />
            </S.LineIcon>
            <S.LineMain>
              <div>
                <strong>{label(line.item)}</strong>
                <span>
                  {count(line.delivered)} / {count(line.quantity)} delivered
                </span>
              </div>
              <Progress
                color={left(line) ? undefined : palette.moss}
                label={`${label(line.item)} delivered`}
                max={line.quantity}
                value={line.delivered}
              />
            </S.LineMain>
            <S.LinePay>{renderPay(line)}</S.LinePay>
            {open && canPlay && <S.LineAction>{renderAction(line)}</S.LineAction>}
          </S.Line>
        ))}
      </S.Lines>
      {(!!suppliers.length || removable) && (
        <S.Foot>
          <S.Suppliers>
            {!!suppliers.length && (open ? 'Paid so far:' : 'Paid:')}
            {suppliers.slice(0, SUPPLIERS_SHOWN).map((supplier) => (
              <span key={`${supplier.id}:${supplier.account}:${supplier.name}`}>
                <PlayerAvatar avatar={supplier.avatar} name={supplier.name} size={18} />
                <S.ProfileLink to={`/profile/${supplier.id}`}>{supplier.name}</S.ProfileLink>
                <b>{count(supplier.paid)} TNB</b>
              </span>
            ))}
            {suppliers.length > SUPPLIERS_SHOWN && <span>and {suppliers.length - SUPPLIERS_SHOWN} more</span>}
          </S.Suppliers>
          {removable && (
            <S.Button
              $size="small"
              $variant="danger"
              aria-expanded={confirming}
              aria-label={`Take down the job ${contract.title}`}
              onClick={() => onConfirm(confirming ? null : contract)}
              type="button"
            >
              Take down
            </S.Button>
          )}
        </S.Foot>
      )}
      {confirming && removable && (
        <S.Confirm aria-label="Confirm taking the job down" role="group">
          <p>
            <strong>Take this job down?</strong> The {count(unpaid(contract))} TNB it has not paid out returns to{' '}
            {PLACES.tnb[contract.account]}. Goods already delivered stay delivered.
          </p>
          <div>
            <S.Button $secondary $size="small" onClick={() => onConfirm(null)} ref={keep} type="button">
              Keep it
            </S.Button>
            <S.Button $size="small" $variant="danger" onClick={() => onCancel(contract)} type="button">
              Take down job
            </S.Button>
          </div>
        </S.Confirm>
      )}
    </S.Job>
  );
};

const Jobs = (props: TribesPanelProps) => {
  const {act, canPlay, now, state, tribe} = props;
  const location = useLocation();
  // The job a notification leads to
  const linked = Number(new URLSearchParams(location.search).get('job')) || null;
  const all = contracts(state);
  const running = state.tournament.status === 'active' && now < new Date(state.tournament.ends_at).getTime();
  const [confirming, setConfirming] = useState<number | null>(null);
  // The job and the goods a delivery form is open for
  const [delivering, setDelivering] = useState<{id: number; item: string} | null>(null);
  const [posting, setPosting] = useState(false);
  // The board opens on the tab that holds the job a notification named, and on the closed jobs once the game is over
  const [view, setView] = useState<View>(() => {
    const wanted = all.find((contract) => contract.id === linked);
    if (wanted && !isOpen(wanted)) return 'closed';
    if (wanted) return isManaged(state, tribe, wanted) ? 'mine' : 'open';
    return running || state.tournament.status === 'upcoming' ? 'open' : 'closed';
  });
  const prompt = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLElement>(null);
  const groups: Record<View, TribesContract[]> = {
    closed: all.filter((contract) => !isOpen(contract)),
    mine: all.filter((contract) => isOpen(contract) && isManaged(state, tribe, contract)),
    open: all.filter(isOpen),
  };
  const shown = sortContracts(groups[view]);
  const target = all.find((contract) => contract.id === delivering?.id);
  const targetLine = target?.lines.find((line) => line.item === delivering?.item);

  useEffect(() => {
    if (linked) document.getElementById(`job-${linked}`)?.scrollIntoView?.({block: 'center'});
  }, [linked]);

  const handleCancel = async (contract: TribesContract) => {
    if (await act('cancel_contract', {contract_id: contract.id})) setConfirming(null);
  };

  const handleView = (next: View) => {
    setConfirming(null);
    setView(next);
  };

  const renderEmpty = () => {
    if (view === 'closed')
      return (
        <EmptyState scene="scroll" title="No job has closed yet">
          Jobs that were completed or taken down are kept here, with what each one paid.
        </EmptyState>
      );
    if (view === 'mine')
      return (
        <EmptyState scene="scroll" title="You have no open jobs">
          Post one to have other players bring you the goods you need.
        </EmptyState>
      );
    return (
      <EmptyState scene="scroll" title="The board is empty">
        {canPlay
          ? 'Be the first to post a job: name the goods you need and the TNB you pay for them.'
          : 'Jobs appear here as soon as a player or a country posts one.'}
      </EmptyState>
    );
  };

  const renderNotice = () => {
    if (state.tournament.status === 'upcoming') return <S.Hint>The job board opens when the tournament starts.</S.Hint>;
    if (!running)
      return (
        <S.Hint>
          The tournament is over. Every job still open was closed, and the TNB it had not paid out went back to whoever
          posted it.
        </S.Hint>
      );
    if (state.viewer && !tribe) return <S.Hint>Join a country to post jobs and to deliver to them.</S.Hint>;
    return null;
  };

  return (
    <S.Grid $wide>
      <S.Sheet aria-labelledby="jobs-title" ref={sheet} tabIndex={-1}>
        <S.Head>
          <S.HeadTop>
            <div>
              <S.Eyebrow>
                <ClipboardList size={14} /> World job board
              </S.Eyebrow>
              <h2 id="jobs-title">Work that pays, from every country</h2>
            </div>
            {canPlay && (
              <S.Button $secondary $size="small" onClick={() => setPosting(true)} type="button">
                <Plus aria-hidden size={15} />
                Post a job
              </S.Button>
            )}
          </S.HeadTop>
          {renderNotice()}
          <S.FieldGroup aria-label="Jobs to show" role="radiogroup">
            <S.Views>
              {VIEWS.filter(({id}) => id !== 'mine' || state.viewer).map(({id, text}) => (
                <S.Segment key={id}>
                  <input
                    checked={view === id}
                    name="jobs-view"
                    onChange={() => handleView(id)}
                    type="radio"
                    value={id}
                  />
                  <span>
                    {text}
                    <S.TabCount>{count(groups[id].length)}</S.TabCount>
                  </span>
                </S.Segment>
              ))}
            </S.Views>
          </S.FieldGroup>
        </S.Head>
        {shown.length ? (
          <S.Jobs>
            {shown.map((contract) => (
              <Card
                canPlay={canPlay}
                confirming={confirming === contract.id}
                contract={contract}
                key={contract.id}
                marked={contract.id === linked}
                now={now}
                onCancel={handleCancel}
                onConfirm={(next) => setConfirming(next?.id ?? null)}
                onDeliver={(next, line) => setDelivering({id: next.id, item: line.item})}
                running={running}
                state={state}
                tribe={tribe}
              />
            ))}
          </S.Jobs>
        ) : (
          <S.Empty>{renderEmpty()}</S.Empty>
        )}
      </S.Sheet>
      <S.Stack>
        {canPlay && (
          <S.Card aria-labelledby="jobs-prompt-title">
            <S.Eyebrow>
              <Handshake size={14} /> Hire the world
            </S.Eyebrow>
            <h2 id="jobs-prompt-title">Need something? Post a job</h2>
            <S.Muted>
              Say what you need and what you pay for it. Every country sees the job, and players bring the goods while
              you get on with your day.
            </S.Muted>
            <S.Reasons>
              <li>
                <span aria-hidden>
                  <Lock size={15} />
                </span>
                <span>
                  <strong>The reward is set aside when you post,</strong> so suppliers know the TNB is there.
                </span>
              </li>
              <li>
                <span aria-hidden>
                  <Coins size={15} />
                </span>
                <span>
                  <strong>You pay only for what arrives.</strong> Each delivery is paid its share of the reward.
                </span>
              </li>
              <li>
                <span aria-hidden>
                  <Undo2 size={15} />
                </span>
                <span>
                  <strong>Change your mind?</strong> Take the job down and get back whatever it has not paid out.
                </span>
              </li>
            </S.Reasons>
            <S.PromptActions>
              <S.Button $block onClick={() => setPosting(true)} ref={prompt} type="button">
                <Plus aria-hidden size={16} />
                Post a job
              </S.Button>
            </S.PromptActions>
          </S.Card>
        )}
        <S.Card aria-labelledby="jobs-rules-title">
          <S.Eyebrow>
            <ClipboardList size={14} /> Fair pay
          </S.Eyebrow>
          <h2 id="jobs-rules-title">How the job board works</h2>
          <S.Notes>
            <li>
              <PackageCheck aria-hidden size={18} />
              <span>
                <strong>Deliver any amount.</strong> Bring all of the goods or a part of them. Delivering 120 of 500
                lumber earns 120/500 of the reward, the moment it arrives.
              </span>
            </li>
            <li>
              <ItemIcon item="pack" size={22} />
              <span>
                <strong>Private jobs</strong> are paid from a player’s own wallet, and the goods go to that player’s
                pack.
              </span>
            </li>
            <li>
              <Landmark aria-hidden size={18} />
              <span>
                <strong>Government jobs</strong> are paid from a country’s treasury, and the goods go to its warehouse
                or food store. Citizens with shared access can post or take down a government job.
              </span>
            </li>
            <li>
              <ItemIcon item="treasury" size={22} />
              <span>
                <strong>Deliver from your pack or your country’s stores.</strong> Your pack earns for your wallet, and
                your country’s stores earn for its treasury. Citizens can work for their own government from their
                packs.
              </span>
            </li>
            <li>
              <Lock aria-hidden size={18} />
              <span>
                <strong>Rewards are held, never promised.</strong> A job’s TNB is set aside until it is earned. Whatever
                is left when a job is taken down, or when the tournament ends, goes back to whoever posted it.
              </span>
            </li>
          </S.Notes>
        </S.Card>
      </S.Stack>
      {canPlay && posting && <PostJob {...props} onClose={() => setPosting(false)} returnTo={() => prompt.current} />}
      {canPlay && target && targetLine && isOpen(target) && (
        <DeliverJob
          {...props}
          contract={target}
          key={`${target.id}:${targetLine.item}`}
          line={targetLine}
          onClose={() => setDelivering(null)}
          returnTo={() => sheet.current}
        />
      )}
    </S.Grid>
  );
};

export default Jobs;
