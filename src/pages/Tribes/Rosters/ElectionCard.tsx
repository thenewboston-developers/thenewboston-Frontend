import {FormEvent, useEffect, useId, useState} from 'react';
import {
  ArrowRight,
  CalendarClock,
  Check,
  ChevronDown,
  CircleCheck,
  Clock,
  Crown,
  Hourglass,
  LoaderCircle,
  Lock,
  TriangleAlert,
  Vote,
} from 'lucide-react';

import {Tribe, TribesAction, TribesClosedElection, TribesElection, TribesState} from 'types/tribes';

import {date, day, duration, hallLink, memberAvatar, memberName, plural, time} from '../common';
import PlayerAvatar from '../components/PlayerAvatar';
import {palette} from '../theme';

import {ElectionPhase, electionPhase, electionSchedule, electionTally} from './elections';
import * as S from './Styles';

// Long ballot lists start folded, so the winner and the totals stay in view
const BALLOTS_SHOWN = 8;
// With less than this left to vote, the time left turns gold
const URGENT = 3600;

type StepState = 'done' | 'next' | 'now';

const STATUS: Record<ElectionPhase, {text: string; tone: S.StatusTone}> = {
  closed: {text: 'Closed', tone: 'quiet'},
  counting: {text: 'Counting votes', tone: 'counting'},
  open: {text: 'Voting open', tone: 'open'},
  upcoming: {text: 'Upcoming', tone: 'upcoming'},
};

const names = (list: string[]) => new Intl.ListFormat('en', {style: 'long', type: 'conjunction'}).format(list);

// Alphabetical order that ignores case and accents
const alphabetical = (a: string, b: string) => a.localeCompare(b, undefined, {sensitivity: 'base'});

// The first election closes the moment the tournament starts, which says more than the date alone
const closing = (election: TribesElection, state: TribesState) =>
  Date.parse(election.closes_at) === Date.parse(state.tournament.starts_at)
    ? `at kickoff, ${date(election.closes_at)}`
    : date(election.closes_at);

const until = (value: string, now: number) => duration((Date.parse(value) - now) / 1000);

// A date within the tournament, short enough for a list
export const moment = (value: string) => `${day(value)}, ${time(value)}`;

export const ElectionStatus = ({phase}: {phase: ElectionPhase}) => (
  <S.Status $tone={STATUS[phase].tone}>
    {phase === 'open' && <S.Live $color={palette.leaf} />}
    {phase === 'counting' && (
      <S.Spinner aria-hidden>
        <LoaderCircle size={13} />
      </S.Spinner>
    )}
    {phase === 'upcoming' && <CalendarClock aria-hidden size={13} />}
    {phase === 'closed' && <Check aria-hidden size={13} strokeWidth={3} />}
    {STATUS[phase].text}
  </S.Status>
);

// When voting opens or closes, in words and as time left
export const ElectionWhen = ({
  election,
  now,
  phase,
  state,
}: {
  election: TribesElection;
  now: number;
  phase: ElectionPhase;
  state: TribesState;
}) => {
  if (phase === 'open')
    return (
      <S.When>
        <span>
          <Clock aria-hidden size={15} />
          Voting closes{' '}
          <strong>
            <time dateTime={election.closes_at}>{closing(election, state)}</time>
          </strong>
          &nbsp;· {until(election.closes_at, now)} left
        </span>
      </S.When>
    );
  if (phase === 'upcoming')
    return (
      <S.When>
        <span>
          <CalendarClock aria-hidden size={15} />
          Voting opens{' '}
          <strong>
            <time dateTime={election.opens_at}>{date(election.opens_at)}</time>
          </strong>
          &nbsp;· in {until(election.opens_at, now)}
        </span>
        <span>
          and closes <time dateTime={election.closes_at}>{closing(election, state)}</time>
        </span>
      </S.When>
    );
  if (phase === 'counting')
    return (
      <S.When>
        <span>
          <Hourglass aria-hidden size={15} />
          Voting closed <time dateTime={election.closes_at}>{closing(election, state)}</time>
        </span>
      </S.When>
    );
  return (
    <S.When>
      <span>
        <Check aria-hidden size={15} />
        Voting closed <time dateTime={election.closes_at}>{date(election.closes_at)}</time>
      </span>
    </S.When>
  );
};

// The public result of a closed election: who won and why, the totals, and every ballot that counted. Names come from
// the record kept when voting closed, so the result still reads after people move away.
export const Results = ({election, state}: {election: TribesClosedElection; state: TribesState}) => {
  const [all, setAll] = useState(false);
  const name = (id: number) => election.usernames[id];
  const tally = electionTally(election);
  const winner = election.winner_id ? name(election.winner_id) : null;
  const ballots = Object.entries(election.votes)
    .map(([voter, candidate]) => ({candidate, voter: Number(voter)}))
    .sort((a, b) => alphabetical(name(a.voter), name(b.voter)));
  const highest = tally.results[0]?.votes ?? 0;
  const results = [...tally.results].sort(
    (a, b) => b.votes - a.votes || alphabetical(name(a.candidate), name(b.candidate)),
  );
  let reason = `${winner} won with ${tally.winnerVotes} of ${plural(tally.ballots, 'vote')}.`;
  if (election.outcome === 'vacant') reason = 'The country had no citizens when voting closed, so nobody was elected.';
  if (election.outcome === 'incumbent') reason = `No ballots counted, so ${winner} stayed on as leader.`;
  if (election.outcome === 'no_votes')
    reason = `No ballots counted, so ${winner} was picked at random from the citizens.`;
  if (election.outcome === 'tie')
    reason = `${names(election.tied.map(name).sort(alphabetical))} tied with ${plural(highest, 'vote')} each. ${winner} won the random draw.`;

  return (
    <>
      <S.Winner>
        <span>
          <PlayerAvatar
            avatar={election.winner_id ? memberAvatar(state, election.winner_id) : null}
            name={winner ?? '?'}
            size={46}
          />
          {winner && <Crown aria-hidden size={24} />}
        </span>
        <div>
          <small>{winner ? 'Elected leader' : 'No leader elected'}</small>
          <strong>{winner ?? 'Nobody'}</strong>
          <p>{reason}</p>
        </div>
      </S.Winner>
      {!!results.length && (
        <>
          <S.Section>
            Votes <small>{plural(tally.ballots, 'ballot')} counted</small>
          </S.Section>
          <S.Tally>
            {results.map((entry) => (
              <S.TallyRow $winner={entry.candidate === election.winner_id} key={entry.candidate}>
                <span>
                  <PlayerAvatar avatar={memberAvatar(state, entry.candidate)} name={name(entry.candidate)} size={24} />
                  <span>{name(entry.candidate)}</span>
                </span>
                <S.TallyBar
                  $value={(entry.votes / highest) * 100}
                  $winner={entry.candidate === election.winner_id}
                  aria-hidden
                />
                <strong>{plural(entry.votes, 'vote')}</strong>
              </S.TallyRow>
            ))}
          </S.Tally>
          <S.Section>Who voted for whom</S.Section>
          <S.Ballots>
            {(all ? ballots : ballots.slice(0, BALLOTS_SHOWN)).map(({candidate, voter}) => (
              <S.BallotLine key={voter}>
                <span>
                  <PlayerAvatar avatar={memberAvatar(state, voter)} name={name(voter)} size={22} />
                  <strong>{name(voter)}</strong>
                </span>
                <ArrowRight aria-hidden size={14} />
                <span className="sr-only"> voted for </span>
                <span>
                  <PlayerAvatar avatar={memberAvatar(state, candidate)} name={name(candidate)} size={22} />
                  <strong>{name(candidate)}</strong>
                </span>
              </S.BallotLine>
            ))}
          </S.Ballots>
          {ballots.length > BALLOTS_SHOWN && (
            <S.Button
              $size="small"
              $variant="ghost"
              aria-expanded={all}
              onClick={() => setAll((value) => !value)}
              type="button"
            >
              {all ? 'Show fewer ballots' : `Show all ${ballots.length} ballots`}
              <ChevronDown size={14} style={{transform: all ? 'rotate(180deg)' : undefined}} />
            </S.Button>
          )}
        </>
      )}
      <S.Hint style={{marginTop: 12}}>
        Only ballots that counted are listed. Votes from citizens who left before voting closed, and votes for citizens
        who left, were discarded.
      </S.Hint>
    </>
  );
};

// The viewer's own ballot. Nothing on it reveals anyone else's choice or a running count: the server sends neither
// while voting is open, only the viewer's own recorded vote.
const BallotForm = ({
  act,
  busy,
  country,
  election,
  now,
  state,
}: {
  act: TribesAction;
  busy: boolean;
  country: Tribe;
  election: TribesElection;
  now: number;
  state: TribesState;
}) => {
  const [choice, setChoice] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const heading = useId();
  const candidates = [...country.members].sort((a, b) => alphabetical(a.username, b.username));
  const chosen = candidates.find((member) => member.id === choice);
  const open = electionPhase(election, now) === 'open';
  const recorded = election.my_vote ?? null;
  // Recorded ballots stay on the server; eligibility is checked when voting closes.
  const stale = recorded !== null && !candidates.some((member) => member.id === recorded);
  const selected = chosen?.id ?? (stale ? null : recorded);
  const changed = !!chosen && chosen.id !== recorded;
  const recordedName = recorded === null ? '' : memberName(state, recorded);
  const choiceName = chosen?.username ?? '';
  // The recorded vote stands and nothing waits to be cast
  const cast = recorded !== null && !stale && !changed;
  const kickoff = Date.parse(election.closes_at) === Date.parse(state.tournament.starts_at);
  let casting: StepState = 'next';
  if (cast) casting = 'done';
  else if (selected !== null) casting = 'now';
  const steps: {note: string; state: StepState; text: string}[] = [
    {note: 'Any citizen, yourself included', state: selected === null ? 'now' : 'done', text: 'Choose a candidate'},
    {note: 'You can change it until voting closes', state: casting, text: 'Cast your vote'},
    {
      note: `${kickoff ? 'At kickoff' : 'When voting closes'}, ${moment(election.closes_at)}`,
      state: 'next',
      text: 'The leader is announced',
    },
  ];
  let tone: 'done' | 'ready' | undefined;
  if (changed) tone = 'ready';
  else if (cast) tone = 'done';

  useEffect(() => {
    // Discard the draft, so a returning citizen does not silently become selected again.
    if (choice !== null && !country.members.some((member) => member.id === choice)) {
      setChoice(null);
      setFailed(false);
    }
  }, [choice, country.members]);

  const handleChoose = (id: number) => {
    setChoice(id);
    setFailed(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!changed || !chosen || !open || busy || submitting) return;
    setFailed(false);
    setSubmitting(true);
    const success = await act('vote', {candidate_id: chosen.id});
    setSubmitting(false);
    if (success) setChoice(null);
    else setFailed(true);
  };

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
    if (failed && changed)
      return (
        <S.Receipt $tone="error">
          <TriangleAlert aria-hidden size={17} />
          <span>
            Your vote for {choiceName} was not saved.
            <small>
              {recorded === null
                ? 'No vote is recorded for you yet. Try again.'
                : `Your recorded vote is still for ${recordedName}. Try again.`}
            </small>
          </span>
        </S.Receipt>
      );
    if (changed && recorded !== null)
      return (
        <S.Receipt $tone="warning">
          <Vote aria-hidden size={17} />
          <span>
            Change your vote from {recordedName} to {choiceName}?
            <small>Your vote for {recordedName} stays recorded until you confirm.</small>
          </span>
        </S.Receipt>
      );
    if (changed)
      return (
        <S.Receipt $tone="quiet">
          <Vote aria-hidden size={17} />
          <span>
            Ready to vote for {choiceName}.<small>You can change your vote until voting closes.</small>
          </span>
        </S.Receipt>
      );
    if (stale)
      return (
        <S.Receipt $tone="warning">
          <TriangleAlert aria-hidden size={17} />
          <span>
            You voted for {recordedName}, who is not currently a citizen of {country.name}.
            <small>
              They must be a citizen when voting closes for your vote to count. You can choose another candidate.
            </small>
          </span>
        </S.Receipt>
      );
    if (recorded !== null)
      return (
        <S.Receipt $tone="done">
          <CircleCheck aria-hidden size={17} />
          <span>
            Your vote for {recordedName} is recorded.
            <small>Only you can see it until voting closes. To change it, choose another candidate.</small>
          </span>
        </S.Receipt>
      );
    return (
      <S.Receipt $tone="quiet">
        <Vote aria-hidden size={17} />
        <span>
          You have not voted yet.<small>Choose a candidate, then cast your vote.</small>
        </span>
      </S.Receipt>
    );
  };

  return (
    <form onSubmit={handleSubmit}>
      <S.VoteSteps aria-label="How to vote">
        {steps.map((step, index) => (
          <S.VoteStep $state={step.state} aria-current={step.state === 'now' ? 'step' : undefined} key={step.text}>
            <span aria-hidden>{step.state === 'done' ? <Check size={13} strokeWidth={3} /> : index + 1}</span>
            <div>
              <strong>
                {step.text}
                {step.state === 'done' && <span className="sr-only"> (done)</span>}
              </strong>
              <small>{step.note}</small>
            </div>
          </S.VoteStep>
        ))}
      </S.VoteSteps>
      <S.Ballot aria-labelledby={heading} disabled={!open || busy || submitting}>
        <S.Section id={heading} style={{marginTop: 0}}>
          Candidates <small>{plural(candidates.length, 'citizen')}</small>
        </S.Section>
        <S.Candidates>
          {candidates.map((member) => (
            <S.Candidate $draft={changed} key={member.id}>
              <input
                aria-label={[
                  member.username,
                  member.id === recorded && 'your vote',
                  member.id === country.leader_id && 'leader',
                  member.id === state.viewer?.id && 'you',
                ]
                  .filter(Boolean)
                  .join(', ')}
                checked={selected === member.id}
                name="candidate_id"
                onChange={() => handleChoose(member.id)}
                type="radio"
                value={member.id}
              />
              <S.CandidateBody>
                <PlayerAvatar avatar={member.avatar} name={member.username} size={42} />
                <span>
                  <strong>{member.username}</strong>
                  {(member.id === state.viewer?.id || member.id === country.leader_id || member.id === recorded) && (
                    <S.Tags>
                      {member.id === recorded && (
                        <S.Tag $tone="green">
                          <Check aria-hidden size={11} strokeWidth={3} /> Your vote
                        </S.Tag>
                      )}
                      {member.id === country.leader_id && (
                        <S.Tag $tone="gold">
                          <Crown aria-hidden size={11} /> Leader
                        </S.Tag>
                      )}
                      {member.id === state.viewer?.id && <S.Tag>You</S.Tag>}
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
      <S.BallotFooter $tone={tone}>
        <S.ReceiptRegion aria-live="polite" role="status">
          {renderReceipt()}
        </S.ReceiptRegion>
        {open && changed && (
          <S.BallotActions>
            {recorded !== null && !stale && (
              <S.Button $secondary $size="large" disabled={submitting} onClick={() => setChoice(null)} type="button">
                Keep {recordedName}
              </S.Button>
            )}
            <S.Button $size="large" $variant="accent" disabled={busy || submitting} type="submit">
              <Vote aria-hidden size={18} />
              {submitting
                ? 'Saving…'
                : `${recorded === null || stale ? 'Cast vote for' : 'Change vote to'} ${choiceName}`}
            </S.Button>
          </S.BallotActions>
        )}
        {open && !changed && recorded === null && (
          <S.Button $size="large" disabled type="submit">
            <Vote aria-hidden size={18} />
            Cast vote
          </S.Button>
        )}
      </S.BallotFooter>
    </form>
  );
};

const Rules = ({retainLeader}: {retainLeader: boolean}) => (
  <S.Disclosure>
    <summary>
      How voting works <ChevronDown aria-hidden size={15} />
    </summary>
    <S.Rules>
      <li>Every citizen can vote while voting is open, including citizens who join during the election.</li>
      <li>You can change your vote as often as you like until voting closes. Only your last vote counts.</li>
      <li>Ballots are secret while voting is open. When it closes, everyone sees who voted for whom.</li>
      <li>
        Most votes wins. A tie is settled by a random draw between the tied citizens.{' '}
        {retainLeader
          ? 'If nobody votes, the current leader stays in office.'
          : 'If nobody votes, the leader is picked at random.'}
      </li>
      <li>A vote counts only if both the voter and the chosen candidate are citizens when voting closes.</li>
      <li>
        While voting is open the leader cannot remove citizens. A leader cannot leave until someone else is elected.
      </li>
    </S.Rules>
  </S.Disclosure>
);

// A country's election card: the ballot while voting is open, then the result. `country` is the viewer's own.
const Election = ({
  act,
  busy,
  country,
  now,
  state,
}: {
  act: TribesAction;
  busy: boolean;
  country: Tribe;
  now: number;
  state: TribesState;
}) => {
  const heading = useId();
  const {current, latest, ordered} = electionSchedule(country.elections);
  const featured = current ?? latest;
  if (!featured) return null;
  const phase = electionPhase(featured, now);
  const number = ordered.indexOf(featured) + 1;
  const citizen = country.members.some((member) => member.id === state.viewer?.id);
  const leader = country.leader_id ? memberName(state, country.leader_id) : null;
  const earlier = ordered.filter(
    (election): election is TribesClosedElection => election.closed && election !== latest,
  );
  const eyebrow = ordered.length > 1 ? `Election ${number} of ${ordered.length}` : 'Leadership election';
  let title = 'Election results';
  if (phase === 'open') title = `Who should lead ${country.name}?`;
  if (phase === 'counting') title = 'Counting the votes';
  if (phase === 'upcoming') title = 'The next election';

  // While the country votes the card opens with the question and the time left, and the ballot follows right under it
  const live = phase === 'open' || phase === 'counting';
  const left = Math.max(0, (Date.parse(featured.closes_at) - now) / 1000);
  const voted =
    phase === 'open' &&
    citizen &&
    featured.my_vote != null &&
    country.members.some((member) => member.id === featured.my_vote);
  let leftNote = 'Only your last vote counts';
  let timeLabel = 'Time left to vote';
  if (voted) {
    leftNote = 'You can still change your vote';
    timeLabel = 'Voting closes in';
  }
  if (phase === 'counting') {
    leftNote = 'The result appears here';
    timeLabel = 'Voting closed';
  }

  const renderHead = () =>
    live ? (
      <S.BallotHero $voted={voted}>
        <div>
          <S.BallotEyebrow $voted={voted}>
            <span>
              <Vote aria-hidden size={14} />
              {eyebrow}
            </span>
            {phase === 'open' && citizen && (
              <S.BallotState $voted={voted}>
                {voted ? <Check aria-hidden size={11} strokeWidth={3} /> : <S.Live />}
                {voted ? 'Your vote is in' : 'Your vote is needed'}
              </S.BallotState>
            )}
          </S.BallotEyebrow>
          <h2 id={heading}>{title}</h2>
          {phase === 'open' ? (
            <p>
              {voted
                ? 'Nothing more is needed from you, and you can still change your vote. '
                : 'Choose one citizen below, then cast your vote. '}
              Voting closes{' '}
              <strong>
                <time dateTime={featured.closes_at}>{closing(featured, state)}</time>
              </strong>
              .
            </p>
          ) : (
            <p>
              Voting closed <time dateTime={featured.closes_at}>{closing(featured, state)}</time>.
            </p>
          )}
        </div>
        <S.Deadline $urgent={phase === 'open' && left < URGENT}>
          <span>{timeLabel}</span>
          {phase === 'open' ? (
            <strong aria-label={`${duration(left, true)} left to vote`} role="timer">
              {duration(left, true)}
            </strong>
          ) : (
            <strong>
              <S.Spinner aria-hidden>
                <LoaderCircle size={20} />
              </S.Spinner>
              Counting…
            </strong>
          )}
          <small>{leftNote}</small>
        </S.Deadline>
      </S.BallotHero>
    ) : (
      <S.ElectionHead>
        <div>
          <S.Eyebrow>
            <Vote aria-hidden size={14} />
            {eyebrow}
          </S.Eyebrow>
          <h2 id={heading}>{title}</h2>
          <ElectionWhen election={featured} now={now} phase={phase} state={state} />
        </div>
        <ElectionStatus phase={phase} />
      </S.ElectionHead>
    );

  const renderBody = () => (
    <>
      {phase === 'open' &&
        (citizen ? (
          <BallotForm
            act={act}
            busy={busy}
            country={country}
            election={featured}
            key={`${state.tournament.id}:${country.id}:${featured.id}:${state.viewer?.id}`}
            now={now}
            state={state}
          />
        ) : (
          <S.Hint>Only citizens of {country.name} vote in its election.</S.Hint>
        ))}
      {phase === 'open' && (
        <S.SecretNote>
          <Lock aria-hidden size={14} />
          <span>
            <strong>Secret until voting closes.</strong> Nobody, including the leader, can see how anyone voted, and
            there is no running count. When voting closes, every ballot is published.
          </span>
        </S.SecretNote>
      )}
      {phase === 'counting' && (
        <S.Secret style={{marginTop: 0}}>
          <Hourglass aria-hidden size={16} />
          <div>
            <strong>Voting has closed.</strong> The winner and every ballot appear here as soon as the votes are
            counted.
            {featured.my_vote != null &&
              (country.members.some((member) => member.id === featured.my_vote)
                ? ` Your vote for ${memberName(state, featured.my_vote)} was recorded.`
                : ` Your vote for ${memberName(state, featured.my_vote)} will not count, because they left ${country.name}.`)}
          </div>
        </S.Secret>
      )}
      {phase === 'upcoming' && (
        <S.Secret>
          <CalendarClock aria-hidden size={16} />
          <div>
            <strong>Every citizen can vote once it opens</strong>, including anyone who joins before it closes.
            {leader && ` ${leader} stays leader until it closes.`}
          </div>
        </S.Secret>
      )}
      {latest && (phase === 'upcoming' || phase === 'closed') && (
        <>
          {phase === 'upcoming' && (
            <S.Section>
              Last result <small>Election {ordered.indexOf(latest) + 1}</small>
            </S.Section>
          )}
          <Results election={latest} state={state} />
        </>
      )}
      {ordered.length > 1 && (
        <>
          <S.Section>Schedule</S.Section>
          <S.Schedule>
            {ordered.map((election, index) => {
              const stage = electionPhase(election, now);
              return (
                <S.ScheduleItem $current={election === featured} key={election.id}>
                  <span>{index + 1}</span>
                  <div>
                    <strong>Election {index + 1}</strong>
                    <small>
                      {election.closed && election.winner_id
                        ? `${election.usernames[election.winner_id]} elected · ${moment(election.closes_at)}`
                        : `${moment(election.opens_at)} to ${moment(election.closes_at)}`}
                    </small>
                  </div>
                  <ElectionStatus phase={stage} />
                </S.ScheduleItem>
              );
            })}
          </S.Schedule>
        </>
      )}
      {live && latest && (
        <S.Disclosure>
          <summary>
            Last result · Election {ordered.indexOf(latest) + 1} <ChevronDown aria-hidden size={15} />
          </summary>
          <div style={{marginTop: 12}}>
            <Results election={latest} state={state} />
          </div>
        </S.Disclosure>
      )}
      {!!earlier.length && (
        <S.Disclosure>
          <summary>
            Earlier results ({earlier.length}) <ChevronDown aria-hidden size={15} />
          </summary>
          {earlier.map((election) => (
            <div key={election.id}>
              <S.Section>
                Election {ordered.indexOf(election) + 1} <small>Closed {date(election.closes_at)}</small>
              </S.Section>
              <Results election={election} state={state} />
            </div>
          ))}
        </S.Disclosure>
      )}
      {phase !== 'closed' && <Rules retainLeader={!!featured.open_citizenship && !!leader} />}
    </>
  );

  return (
    <S.ElectionPanel $flush={live} $live={live} aria-labelledby={heading} id="election">
      {renderHead()}
      {live ? <S.BallotBody>{renderBody()}</S.BallotBody> : renderBody()}
    </S.ElectionPanel>
  );
};

// A reminder on the overview while the viewer's country is voting, with the way to the ballot at the town hall. It
// never names the viewer's choice, since the overview is the page most often on a shared screen.
export const ElectionCallout = ({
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
  const {current} = electionSchedule(country.elections);
  if (!current || !state.viewer || electionPhase(current, now) !== 'open') return null;
  const voted = current.my_vote != null && country.members.some((member) => member.id === current.my_vote);
  return (
    <S.Callout $tone={voted ? 'green' : 'gold'} $urgent={!voted}>
      <Vote size={voted ? 18 : 24} />
      <div>
        <strong>{voted ? 'Your vote is in.' : `${country.name} is electing its leader.`}</strong>{' '}
        {voted
          ? `You can change it until voting closes ${closing(current, state)}.`
          : `Voting closes ${closing(current, state)}. Your ballot stays secret until then.`}
      </div>
      {!voted && <S.CalloutTime>{until(current.closes_at, now)} left</S.CalloutTime>}
      <S.Button $size={voted ? 'small' : undefined} onClick={() => go?.(hallLink(country))}>
        {voted ? 'Review ballot' : 'Vote now'} <ArrowRight size={voted ? 14 : 16} />
      </S.Button>
    </S.Callout>
  );
};

export default Election;
