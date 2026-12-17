// Before kickoff, the Countries page also hosts the election. Once a town hall stands, it holds the ballot.

import {useEffect, useId, useRef} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight, Scale, Users, Vote} from 'lucide-react';

import {PATH_AUTHENTICATION} from 'constants/paths';
import {Tribe, TribesPanelProps} from 'types/tribes';
import {getAuthenticationPath} from 'utils/authentication';

import ItemIcon from '../art/ItemIcon';
import {count, hallLink} from '../common';
import Flag from '../components/Flag';

import Compare from './Compare';
import CountryCard, {Citizens, LeaderName} from './CountryCard';
import {ElectionStatus, ElectionWhen} from './ElectionCard';
import {electionPhase, electionSchedule, sharedSchedule} from './elections';
import Government from './Government';
import {membershipOpen, pendingInvitations} from './membership';
import {overthrowVotes} from './overthrow';
import Requests from './Requests';
import * as S from './Styles';

const Rosters = (props: TribesPanelProps) => {
  const {act, busy, go, now, state, tribe} = props;
  const active = membershipOpen(state, now);
  const countriesHeading = useId();
  const hall = !!tribe?.sites?.town_hall && state.tournament.status !== 'upcoming';
  const others = state.tribes.filter((country) => country.id !== tribe?.id);
  const personal = pendingInvitations(state).filter((entry) => entry.user_id === state.viewer?.id);
  const previousCountry = useRef(tribe?.id);
  const roster = useRef<HTMLDivElement>(null);

  // The country they picked could be many rows below the ballot. Bring their new country into view.
  useEffect(() => {
    if (tribe?.id != null && previousCountry.current !== tribe.id) {
      roster.current?.scrollIntoView?.({block: 'start'});
      roster.current?.focus({preventScroll: true});
    }
    previousCountry.current = tribe?.id;
  }, [tribe?.id]);

  const renderCountry = (country: Tribe) => (
    <CountryCard act={act} busy={busy} country={country} from={tribe} key={country.id} now={now} state={state} />
  );

  // A citizen’s own country, with a direct link to the ballot in its town hall.
  const renderOwnCountry = (country: Tribe) => {
    const election = electionSchedule(country.elections).current;
    const voting = !!election && electionPhase(election, now) === 'open';
    const voted = voting && country.members.some((member) => member.id === election.my_vote);
    // The citizens are voting on whether another citizen should lead
    const replacing = overthrowVotes(country).open;
    return (
      <S.Card $accent={country.color}>
        <S.CountryHead>
          <Flag code={country.country_code} name={country.name} size={64} />
          <S.CountryName>
            <S.Eyebrow>Your country</S.Eyebrow>
            <h2>{country.name}</h2>
            <S.Hint>Elect your leader and see your fellow citizens at the town hall.</S.Hint>
          </S.CountryName>
          {go && (
            <S.Button onClick={() => go(hallLink(country))} type="button">
              <ItemIcon item="town_hall" size={22} /> {voting && !voted ? 'Vote now' : 'Open the town hall'}{' '}
              <ArrowRight aria-hidden size={16} />
            </S.Button>
          )}
        </S.CountryHead>
        {(voting || !!replacing) && (
          <S.Actions style={{marginTop: 14}}>
            {replacing && (
              <S.Badge $tone={replacing.my_vote ? 'green' : 'gold'}>
                <Scale aria-hidden size={12} />
                {replacing.my_vote
                  ? `Vote on the leader: you voted ${replacing.my_vote}`
                  : 'Vote on the leader: your vote is needed'}
              </S.Badge>
            )}
            {voting && (
              <S.Badge $tone={voted ? 'green' : 'gold'}>
                <Vote aria-hidden size={12} />
                {voted ? 'Voting is open: your vote is in' : 'Voting is open: your vote is needed'}
              </S.Badge>
            )}
          </S.Actions>
        )}
        {country.leader_id === state.viewer?.id &&
          active &&
          country.members.some((member) => member.has_asset_access === false) && (
            <S.Hint>Review new citizens at the town hall to grant access to shared assets.</S.Hint>
          )}
        <S.Facts>
          <S.Fact>
            <span>Leader</span>
            <strong>
              <LeaderName country={country} state={state} />
            </strong>
          </S.Fact>
          <S.Fact>
            <span>Citizens</span>
            <strong>{count(country.members.length)}</strong>
          </S.Fact>
          <S.Fact>
            <span>Houses</span>
            <strong>{count(country.shelter)}</strong>
          </S.Fact>
        </S.Facts>
        <Citizens country={country} state={state} title="Teammates" />
      </S.Card>
    );
  };

  const renderRequests = () => <Requests act={act} active={active} applications={personal} busy={busy} state={state} />;

  // Citizens follow the schedule on their own election card. Everyone else sees it here, once for every country.
  const renderSchedule = () => {
    if (state.tournament.status !== 'upcoming') return null;
    const {current, latest, ordered} = sharedSchedule(state.tribes);
    const featured = current ?? latest;
    if (!featured) return null;
    const phase = electionPhase(featured, now);
    return (
      <S.SharedElection>
        <div>
          <S.Eyebrow>
            <Vote aria-hidden size={14} />
            {ordered.length > 1
              ? `Election ${ordered.indexOf(featured) + 1} of ${ordered.length}`
              : 'Leadership election'}
          </S.Eyebrow>
          <ElectionStatus phase={phase} />
        </div>
        <ElectionWhen election={featured} now={now} phase={phase} state={state} />
        <S.Hint>
          {phase === 'closed'
            ? 'There are no more elections. Each country’s results are on its card.'
            : 'Every country votes on this schedule. Only citizens vote, each in their own country’s election.'}
        </S.Hint>
      </S.SharedElection>
    );
  };

  const renderWithoutCountry = () => (
    <S.Card>
      <S.Eyebrow>
        <Users aria-hidden size={14} /> Countries and citizens
      </S.Eyebrow>
      <h2>{active ? 'Choose a country' : 'Countries and their leaders'}</h2>
      {active && (
        <S.Muted>
          Join one country at a time for free. You can vote in any open election there.{' '}
          {state.tournament.status === 'active'
            ? 'When you join during play, the leader must grant access to shared assets and the final payout unless you have an invitation.'
            : 'Join before kickoff to vote in the first election and share the country’s assets.'}
        </S.Muted>
      )}
      {active && !state.viewer && (
        <S.Actions>
          <S.Button
            as={Link}
            to={getAuthenticationPath(
              PATH_AUTHENTICATION.SIGN_IN,
              `/tribes/tournaments/${state.tournament.id}/rosters`,
            )}
          >
            Sign in to join
          </S.Button>
          <S.Button
            $secondary
            as={Link}
            to={getAuthenticationPath(
              PATH_AUTHENTICATION.CREATE_ACCOUNT,
              `/tribes/tournaments/${state.tournament.id}/rosters`,
            )}
          >
            Create account
          </S.Button>
        </S.Actions>
      )}
      {!state.tribes.length && active && <S.Hint>Countries will appear here once the organizer adds them.</S.Hint>}
      {renderSchedule()}
    </S.Card>
  );

  return (
    <S.Stack ref={roster} style={{scrollMarginTop: 88}} tabIndex={-1}>
      {!tribe && renderRequests()}
      {!tribe && renderWithoutCountry()}
      {tribe && (hall ? renderOwnCountry(tribe) : <Government {...props} tribe={tribe} />)}
      {tribe && renderRequests()}
      {tribe && state.tournament.status !== 'upcoming' && state.tribes.length > 1 && (
        <Compare state={state} tribe={tribe} />
      )}
      {!!others.length && (
        <section aria-labelledby={countriesHeading}>
          <S.GroupTitle>
            <h2 id={countriesHeading}>{tribe ? 'Other countries' : 'Countries'}</h2>
            <S.Hint>
              {others.length} {others.length === 1 ? 'country' : 'countries'} · Ballots become public when each election
              closes
            </S.Hint>
          </S.GroupTitle>
          <S.Cards $min={300}>{others.map(renderCountry)}</S.Cards>
        </section>
      )}
      {!tribe && state.tournament.status !== 'upcoming' && state.tribes.length > 1 && <Compare state={state} />}
    </S.Stack>
  );
};
export default Rosters;
