// A country's vote to replace its leader between elections, so a leader who stopped playing does not hold the country
// back. While a vote is open the card leads the town hall with the proposed leader, how the vote stands and the two
// buttons that answer it. Otherwise it says how the vote works, lets any citizen call one, and shows how the last one
// went. `country` is the viewer's own: the server sends these votes to nobody else.

import {FormEvent, useEffect, useId, useState} from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  CircleCheck,
  CircleX,
  Hourglass,
  Info,
  LoaderCircle,
  Scale,
  TriangleAlert,
  X,
} from 'lucide-react';

import {
  Tribe,
  TribesAction,
  TribesClosedOverthrow,
  TribesOpenOverthrow,
  TribesOverthrow,
  TribesOverthrowChoice,
  TribesState,
} from 'types/tribes';

import {date, duration, hallLink, memberAvatar, plural} from '../common';
import PlayerAvatar from '../components/PlayerAvatar';
import {palette} from '../theme';

import {
  overthrowBlocker,
  overthrowCounting,
  overthrowName,
  overthrowProgress,
  overthrowStops,
  overthrowVotes,
  overthrowWindow,
} from './overthrow';
import * as S from './Styles';

// With less than this left to vote, the time left turns gold
const URGENT = 3600;
// Long lists of voters start folded
const VOTERS_SHOWN = 8;

interface OverthrowProps {
  act: TribesAction;
  busy: boolean;
  country: Tribe;
  now: number;
  state: TribesState;
}

// Alphabetical order that ignores case and accents
const alphabetical = (a: string, b: string) => a.localeCompare(b, undefined, {sensitivity: 'base'});

// How a vote stands, or stood when it ended: the citizens for it, against it, and yet to vote
const Standing = ({vote}: {vote: TribesOverthrow}) => {
  const share = (value: number) => (vote.members ? (value / vote.members) * 100 : 0);
  const stops = overthrowStops(vote.members);
  const {waiting} = overthrowProgress(vote);

  return (
    <>
      <S.VoteMeter
        $against={share(vote.against)}
        $for={share(vote.in_favor)}
        aria-label={`${vote.in_favor} of ${plural(vote.members, 'citizen')} for, ${vote.against} against, ${waiting} not voted. The line marks half the country.`}
        role="img"
      >
        <div />
        <span />
      </S.VoteMeter>
      <S.VoteCounts>
        <S.VoteCount $tone="for">
          <dt>For</dt>
          <dd>
            {vote.in_favor}
            <small>of {vote.needed} needed</small>
          </dd>
        </S.VoteCount>
        <S.VoteCount $tone="waiting">
          <dt>Not voted</dt>
          <dd>
            {waiting}
            <small>of {plural(vote.members, 'citizen')}</small>
          </dd>
        </S.VoteCount>
        <S.VoteCount $tone="against">
          <dt>Against</dt>
          <dd>
            {vote.against}
            <small>of {stops} to end it</small>
          </dd>
        </S.VoteCount>
      </S.VoteCounts>
    </>
  );
};

const Rules = ({state}: {state: TribesState}) => (
  <S.Disclosure>
    <summary>
      How this vote works <ChevronDown aria-hidden size={15} />
    </summary>
    <S.Rules>
      <li>Any citizen can call a vote to replace the leader with another citizen. The leader can call one too.</li>
      <li>
        It passes the moment more than half of the country&apos;s citizens are for it. The proposed citizen becomes
        leader right away, and the former leader stays a citizen.
      </li>
      <li>
        It fails once half of the citizens are against it, or if it has not passed after {overthrowWindow(state)}. The
        leader stays.
      </li>
      <li>Whoever calls the vote is counted as for it. Everyone can change their vote until it ends.</li>
      <li>
        The count is open to the country&apos;s citizens the whole time. Who voted which way is shown once the vote
        ends.
      </li>
      <li>One vote runs at a time, and the leader cannot remove citizens while it is open.</li>
      <li>A citizen whose vote did not pass waits {overthrowWindow(state)} before calling another.</li>
    </S.Rules>
  </S.Disclosure>
);

// The vote that is open: who would lead, how it stands, and the viewer's own answer
const OpenVote = ({act, busy, country, now, state, vote}: OverthrowProps & {vote: TribesOpenOverthrow}) => {
  const [failed, setFailed] = useState<TribesOverthrowChoice | null>(null);
  const [submitting, setSubmitting] = useState<TribesOverthrowChoice | null>(null);
  const heading = useId();
  const candidate = overthrowName(state, vote, vote.candidate_id);
  const counting = overthrowCounting(vote, now);
  const leader = overthrowName(state, vote, vote.leader_id);
  const left = Math.max(0, (Date.parse(vote.closes_at) - now) / 1000);
  const mine = vote.my_vote ?? null;
  const viewer = state.viewer?.id;
  const leading = viewer === vote.leader_id;
  const proposed = viewer === vote.candidate_id;
  const voted = mine !== null;
  const {toPass} = overthrowProgress(vote);
  // What each answer does, in the viewer's own terms
  const keep = leading ? 'stay leader' : `keep ${leader} as leader`;
  const make = proposed ? 'become the leader' : `make ${candidate} the leader`;
  let title = `Should ${candidate} replace ${leader} as leader?`;
  if (leading) title = `Should ${candidate} replace you as leader?`;
  if (proposed) title = `Should you replace ${leader} as leader?`;
  let tone: 'done' | 'ready' | undefined;
  if (voted) tone = 'done';
  else if (!counting) tone = 'ready';

  const handleVote = async (choice: TribesOverthrowChoice) => {
    if (busy || counting || submitting) return;
    setFailed(null);
    setSubmitting(choice);
    const success = await act('vote_overthrow', {choice, overthrow_id: vote.id});
    setSubmitting(null);
    if (!success) setFailed(choice);
  };

  const renderPerson = (id: number, role: string, isProposed: boolean) => (
    <S.HandoverPerson $proposed={isProposed}>
      <PlayerAvatar avatar={memberAvatar(state, id)} name={overthrowName(state, vote, id)} size={42} />
      <div>
        <small>{role}</small>
        <strong>
          {overthrowName(state, vote, id)}
          {id === viewer && ' (you)'}
        </strong>
      </div>
    </S.HandoverPerson>
  );

  const renderReceipt = () => {
    if (submitting)
      return (
        <S.Receipt $tone="quiet">
          <S.Spinner aria-hidden>
            <LoaderCircle size={17} />
          </S.Spinner>
          <span>Saving your vote…</span>
        </S.Receipt>
      );
    if (failed && failed !== mine)
      return (
        <S.Receipt $tone="error">
          <TriangleAlert aria-hidden size={17} />
          <span>
            Your vote {failed} was not saved.
            <small>
              {mine === null
                ? 'No vote is recorded for you yet. Try again.'
                : `Your recorded vote is still ${mine}. Try again.`}
            </small>
          </span>
        </S.Receipt>
      );
    if (counting)
      return (
        <S.Receipt $tone="quiet">
          <Hourglass aria-hidden size={17} />
          <span>
            Voting has ended.<small>The result appears here in a moment.</small>
          </span>
        </S.Receipt>
      );
    if (mine === 'for')
      return (
        <S.Receipt $tone="done">
          <CircleCheck aria-hidden size={17} />
          <span>
            {proposed ? 'You voted for becoming the leader.' : `You voted for making ${candidate} the leader.`}
            <small>You can change your vote until the vote ends.</small>
          </span>
        </S.Receipt>
      );
    if (mine === 'against')
      return (
        <S.Receipt $tone="done">
          <CircleCheck aria-hidden size={17} />
          <span>
            {leading ? 'You voted against, to stay leader.' : `You voted against, to keep ${leader} as leader.`}
            <small>You can change your vote until the vote ends.</small>
          </span>
        </S.Receipt>
      );
    return (
      <S.Receipt $tone="warning">
        <Scale aria-hidden size={17} />
        <span>
          You have not voted yet.
          <small>
            Vote for to {make}, or against to {keep}.
          </small>
        </span>
      </S.Receipt>
    );
  };

  return (
    <S.ElectionPanel $flush $live aria-labelledby={heading} id="replace-leader">
      <S.BallotHero $voted={voted}>
        <div>
          <S.BallotEyebrow $voted={voted}>
            <span>
              <Scale aria-hidden size={14} />
              Vote to replace the leader
            </span>
            {!counting && (
              <S.BallotState $voted={voted}>
                {voted ? <Check aria-hidden size={11} strokeWidth={3} /> : <S.Live />}
                {voted ? `You voted ${mine}` : 'Your vote is needed'}
              </S.BallotState>
            )}
          </S.BallotEyebrow>
          <h2 id={heading}>{title}</h2>
          <p>
            {vote.proposer_id === viewer ? 'You' : overthrowName(state, vote, vote.proposer_id)} called this vote. It
            passes as soon as more than half of {country.name}&apos;s citizens are for it:{' '}
            <strong>
              {vote.needed} of {vote.members}
            </strong>
            . {leading ? 'You' : leader} would stay a citizen.
          </p>
        </div>
        <S.Deadline $urgent={!counting && left < URGENT}>
          <span>{voted ? 'Voting ends in' : 'Time left to vote'}</span>
          {counting ? (
            <strong>
              <S.Spinner aria-hidden>
                <LoaderCircle size={20} />
              </S.Spinner>
              Counting…
            </strong>
          ) : (
            <strong aria-label={`${duration(left, true)} left to vote`} role="timer">
              {duration(left, true)}
            </strong>
          )}
          <small>{counting ? 'The result appears here' : 'Sooner, once it is decided'}</small>
        </S.Deadline>
      </S.BallotHero>
      <S.BallotBody>
        <S.Section style={{marginTop: 0}}>Proposed change</S.Section>
        <S.Handover>
          {renderPerson(vote.leader_id, 'Leader now', false)}
          <ArrowRight aria-hidden size={20} />
          {renderPerson(vote.candidate_id, 'Proposed leader', true)}
        </S.Handover>
        <S.Section>
          How the vote stands
          <small>{toPass ? `${plural(toPass, 'more vote')} for it and it passes` : 'Enough citizens are for it'}</small>
        </S.Section>
        <Standing vote={vote} />
        <S.BallotFooter $tone={tone}>
          <S.ReceiptRegion aria-live="polite" role="status">
            {renderReceipt()}
          </S.ReceiptRegion>
          {!counting && !voted && (
            <S.BallotActions>
              <S.Button
                $secondary
                $size="large"
                disabled={busy || !!submitting}
                onClick={() => handleVote('against')}
                type="button"
              >
                <X aria-hidden color={palette.ember} size={18} strokeWidth={3} />
                Vote against
              </S.Button>
              <S.Button
                $secondary
                $size="large"
                disabled={busy || !!submitting}
                onClick={() => handleVote('for')}
                type="button"
              >
                <Check aria-hidden color={palette.leaf} size={18} strokeWidth={3} />
                Vote for
              </S.Button>
            </S.BallotActions>
          )}
          {!counting && voted && (
            <S.Button
              $secondary
              disabled={busy || !!submitting}
              onClick={() => handleVote(mine === 'for' ? 'against' : 'for')}
              type="button"
            >
              Change to {mine === 'for' ? 'against' : 'for'}
            </S.Button>
          )}
        </S.BallotFooter>
        <Rules state={state} />
      </S.BallotBody>
    </S.ElectionPanel>
  );
};

// How the last vote ended, with the count it ended on and who voted which way
const LastResult = ({state, vote}: {state: TribesState; vote: TribesClosedOverthrow}) => {
  const [all, setAll] = useState(false);
  const candidate = overthrowName(state, vote, vote.candidate_id);
  const leader = overthrowName(state, vote, vote.leader_id);
  const passed = vote.status === 'passed';
  const voters = Object.entries(vote.votes)
    .map(([voter, choice]) => ({choice, id: Number(voter), name: overthrowName(state, vote, Number(voter))}))
    .sort((a, b) => Number(b.choice === 'for') - Number(a.choice === 'for') || alphabetical(a.name, b.name));
  const subject = `The vote to replace ${leader} with ${candidate}`;
  let detail = `${vote.in_favor} of ${plural(vote.members, 'citizen')} voted for it, and ${leader} stays a citizen.`;
  let headline = `${candidate} replaced ${leader} as leader.`;
  if (vote.status === 'rejected') {
    detail = `${vote.against} of ${plural(vote.members, 'citizen')} voted against it, so ${leader} stays leader.`;
    headline = `${subject} failed.`;
  }
  if (vote.status === 'expired') {
    detail = `${vote.in_favor} of ${plural(vote.members, 'citizen')} voted for it. It needed ${vote.needed}, so ${leader} stays leader.`;
    headline = `${subject} ran out of time.`;
  }
  if (vote.status === 'superseded') {
    detail = 'An election closed first, and it chose the leader instead.';
    headline = `${subject} ended without a result.`;
  }
  if (vote.status === 'candidate_left') {
    detail = `${candidate} left the country before it was decided, so ${leader} stays leader.`;
    headline = `${subject} ended without a result.`;
  }

  return (
    <>
      <S.Section>
        Last vote <small>Ended {date(vote.closed_at)}</small>
      </S.Section>
      <S.Receipt $tone={passed ? 'done' : 'quiet'}>
        {passed ? <CircleCheck aria-hidden size={17} /> : <CircleX aria-hidden size={17} />}
        <span>
          {headline}
          <small>{detail}</small>
        </span>
      </S.Receipt>
      <div style={{marginTop: 12}}>
        <Standing vote={vote} />
      </div>
      {!!voters.length && (
        <>
          <S.Section>Who voted</S.Section>
          <S.Ballots>
            {(all ? voters : voters.slice(0, VOTERS_SHOWN)).map((voter) => (
              <S.BallotLine key={voter.id}>
                <span>
                  <PlayerAvatar avatar={memberAvatar(state, voter.id)} name={voter.name} size={22} />
                  <strong>{voter.name}</strong>
                </span>
                <span className="sr-only"> voted </span>
                <S.Tag $tone={voter.choice === 'for' ? 'green' : 'ember'} style={{marginLeft: 'auto'}}>
                  {voter.choice === 'for' ? 'For' : 'Against'}
                </S.Tag>
              </S.BallotLine>
            ))}
          </S.Ballots>
          {voters.length > VOTERS_SHOWN && (
            <S.Button
              $size="small"
              $variant="ghost"
              aria-expanded={all}
              onClick={() => setAll((value) => !value)}
              type="button"
            >
              {all ? 'Show fewer voters' : `Show all ${voters.length} voters`}
              <ChevronDown size={14} style={{transform: all ? 'rotate(180deg)' : undefined}} />
            </S.Button>
          )}
        </>
      )}
    </>
  );
};

// The form a citizen calls a vote with: the citizen who should lead instead, then one button
const CallForm = ({
  act,
  busy,
  country,
  onClose,
  state,
}: Omit<OverthrowProps, 'now'> & {
  onClose: () => void;
}) => {
  const [choice, setChoice] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const heading = useId();
  const candidates = country.members
    .filter((member) => member.id !== country.leader_id)
    .sort((a, b) => alphabetical(a.username, b.username));
  const chosen = candidates.find((member) => member.id === choice);
  const leader = country.members.find((member) => member.id === country.leader_id);
  const leading = state.viewer?.id === country.leader_id;
  const needed = Math.floor(country.members.length / 2) + 1;

  useEffect(() => {
    // A citizen who left can no longer be proposed
    if (choice !== null && !country.members.some((member) => member.id === choice)) setChoice(null);
  }, [choice, country.members]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!chosen || busy || submitting) return;
    setSubmitting(true);
    const success = await act('start_overthrow', {candidate_id: chosen.id});
    setSubmitting(false);
    if (success) onClose();
  };

  const renderReceipt = () => {
    if (submitting)
      return (
        <S.Receipt $tone="quiet">
          <S.Spinner aria-hidden>
            <LoaderCircle size={17} />
          </S.Spinner>
          <span>Calling the vote…</span>
        </S.Receipt>
      );
    if (chosen)
      return (
        <S.Receipt $tone="quiet">
          <Scale aria-hidden size={17} />
          <span>
            {leading
              ? `Ask ${country.name} to make ${chosen.username} its leader instead of you?`
              : `Ask ${country.name} to replace ${leader?.username} with ${chosen.id === state.viewer?.id ? 'you' : chosen.username}?`}
            <small>
              Your own vote counts as for it. It passes with {needed} of {plural(country.members.length, 'citizen')},
              and citizens have {overthrowWindow(state)} to vote.
            </small>
          </span>
        </S.Receipt>
      );
    return (
      <S.Receipt $tone="quiet">
        <Scale aria-hidden size={17} />
        <span>
          Nobody is proposed yet.<small>Choose the citizen who should lead {country.name}.</small>
        </span>
      </S.Receipt>
    );
  };

  return (
    <form onSubmit={handleSubmit}>
      <S.Ballot aria-labelledby={heading} disabled={busy || submitting}>
        <S.Section id={heading}>
          Who should lead instead? <small>{plural(candidates.length, 'citizen')}</small>
        </S.Section>
        <S.Candidates>
          {candidates.map((member) => (
            <S.Candidate key={member.id}>
              <input
                aria-label={[member.username, member.id === state.viewer?.id && 'you'].filter(Boolean).join(', ')}
                checked={choice === member.id}
                name="candidate_id"
                onChange={() => setChoice(member.id)}
                type="radio"
                value={member.id}
              />
              <S.CandidateBody>
                <PlayerAvatar avatar={member.avatar} name={member.username} size={42} />
                <span>
                  <strong>{member.username}</strong>
                  {member.id === state.viewer?.id && (
                    <S.Tags>
                      <S.Tag>You</S.Tag>
                    </S.Tags>
                  )}
                </span>
                <S.Mark data-mark>
                  <Check aria-hidden size={14} strokeWidth={3} />
                </S.Mark>
              </S.CandidateBody>
            </S.Candidate>
          ))}
        </S.Candidates>
      </S.Ballot>
      <S.BallotFooter>
        <S.ReceiptRegion aria-live="polite" role="status">
          {renderReceipt()}
        </S.ReceiptRegion>
        <S.BallotActions>
          <S.Button $secondary $size="large" disabled={submitting} onClick={onClose} type="button">
            Cancel
          </S.Button>
          <S.Button $size="large" disabled={!chosen || busy || submitting} type="submit">
            <Scale aria-hidden size={18} />
            {submitting ? 'Calling…' : 'Call the vote'}
          </S.Button>
        </S.BallotActions>
      </S.BallotFooter>
    </form>
  );
};

// The card between votes: the rule, the button that calls a vote, and how the last one went
const QuietCard = ({act, busy, country, now, state}: OverthrowProps) => {
  const [calling, setCalling] = useState(false);
  const heading = useId();
  const active = state.tournament.status === 'active';
  const blocker = active ? overthrowBlocker(state, country, now) : null;
  const {latest} = overthrowVotes(country);
  const leader = country.members.find((member) => member.id === country.leader_id);
  const leading = state.viewer?.id === country.leader_id;
  const needed = Math.floor(country.members.length / 2) + 1;
  // A citizen can be proposed only if the country has one besides its leader
  const possible = active && !!leader && country.members.length > 1;
  if (!leader || (!possible && !latest)) return null;

  return (
    <S.ElectionPanel aria-labelledby={heading} id="replace-leader">
      <S.ElectionHead>
        <div>
          <S.Eyebrow>
            <Scale aria-hidden size={14} />
            Between elections
          </S.Eyebrow>
          <h2 id={heading}>{leading ? 'Hand over the leadership' : 'Replace the leader'}</h2>
        </div>
        {possible && !calling && (
          <S.Button $secondary disabled={busy || !!blocker} onClick={() => setCalling(true)} type="button">
            <Scale aria-hidden size={16} />
            Call a vote
          </S.Button>
        )}
      </S.ElectionHead>
      {possible && (
        <S.Muted style={{marginBottom: 0}}>
          {leading
            ? `You lead ${country.name}. If you cannot keep leading it, call a vote to hand the leadership to another citizen.`
            : `If ${leader.username} is not leading ${country.name}, any citizen can call a vote to replace them with another citizen.`}{' '}
          It passes when more than half of the citizens are for it: {needed} of {country.members.length}. The former
          leader stays a citizen.
        </S.Muted>
      )}
      {possible && blocker && (
        <S.Hint style={{marginTop: 8}}>
          <Info aria-hidden size={12} style={{verticalAlign: '-2px'}} /> {blocker}
        </S.Hint>
      )}
      {possible && calling && !blocker && (
        <CallForm act={act} busy={busy} country={country} onClose={() => setCalling(false)} state={state} />
      )}
      {latest && <LastResult key={latest.id} state={state} vote={latest} />}
      {possible && <Rules state={state} />}
    </S.ElectionPanel>
  );
};

// A country's vote to replace its leader: the open vote, or the way to call one
const Overthrow = ({act, busy, country, now, state}: OverthrowProps) => {
  // A server that does not send these votes has no such vote to show or call
  if (!country.overthrows) return null;
  const {open} = overthrowVotes(country);
  if (open)
    return (
      <OpenVote
        act={act}
        busy={busy}
        country={country}
        key={`${state.tournament.id}:${open.id}:${state.viewer?.id}`}
        now={now}
        state={state}
        vote={open}
      />
    );
  return <QuietCard act={act} busy={busy} country={country} now={now} state={state} />;
};

// A reminder on the overview while the viewer's country votes on its leader, with the way to the vote
export const OverthrowCallout = ({
  country,
  go,
  now,
  state,
}: {
  country: Tribe;
  go?: (section: string) => void;
  now: number;
  state: TribesState;
}) => {
  const {open} = overthrowVotes(country);
  if (!open || !state.viewer || overthrowCounting(open, now)) return null;
  // The viewer is "you" wherever the vote names them
  const name = (id: number) => (id === state.viewer?.id ? 'you' : overthrowName(state, open, id));
  const candidate = name(open.candidate_id);
  const leader = name(open.leader_id);
  const left = duration((Date.parse(open.closes_at) - now) / 1000);
  const standing = `has ${open.in_favor} of the ${plural(open.needed, 'vote')} it needs`;
  const voted = open.my_vote != null;

  return (
    <S.Callout $tone={voted ? 'green' : 'gold'} $urgent={!voted}>
      <Scale size={voted ? 18 : 24} />
      <div>
        <strong>{voted ? `You voted ${open.my_vote}.` : `${country.name} is voting on its leader.`}</strong>{' '}
        {voted
          ? `The vote to replace ${leader} with ${candidate} ${standing}. You can still change your vote.`
          : `Should ${candidate} replace ${leader} as leader? It ${standing}.`}
      </div>
      {!voted && <S.CalloutTime>{left} left</S.CalloutTime>}
      <S.Button $size={voted ? 'small' : undefined} onClick={() => go?.(hallLink(country))}>
        {voted ? 'Review vote' : 'Vote now'} <ArrowRight size={voted ? 14 : 16} />
      </S.Button>
    </S.Callout>
  );
};

export default Overthrow;
