// The Countries page: every country in the tournament, and how a player gets into one. A citizen's own country is
// governed at its town hall: this page shows its citizens and what waits at the hall. Before kickoff no town hall
// stands, so the country's election and requests are here too.

import {useId, useState} from 'react';
import {ArrowRight, Inbox, Info, Scale, Users, Vote} from 'lucide-react';

import {Tribe, TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, date, hallLink, plural} from '../common';
import Flag from '../components/Flag';

import Compare from './Compare';
import CountryCard, {Citizens, LeaderName} from './CountryCard';
import {ElectionStatus, ElectionWhen} from './ElectionCard';
import {electionPhase, electionSchedule, sharedSchedule} from './elections';
import Government from './Government';
import {applyNotice, joinFee, mayApply} from './membership';
import {overthrowVotes} from './overthrow';
import Requests from './Requests';
import * as S from './Styles';

const Rosters = (props: TribesPanelProps) => {
  const {act, busy, go, now, state, tribe} = props;
  const [applying, setApplying] = useState<number | null>(null);
  const active = state.tournament.status !== 'finished';
  const canApply = mayApply(state, tribe);
  const countriesHeading = useId();
  // The town hall holds the country's own election and requests to join once it stands. Before kickoff
  // nothing is built and the map is closed, so they are on this page.
  const hall = !!tribe?.sites?.town_hall && state.tournament.status !== 'upcoming';
  const others = state.tribes.filter((country) => country.id !== tribe?.id);
  const pending = (state.applications ?? []).filter((entry) => entry.status === 'pending');
  // What the viewer asked for or was offered themselves. It is about another country, so it is answered here, beside
  // the countries.
  const personal = pending.filter((entry) => entry.user_id === state.viewer?.id);

  // One button per country. The fee choice opens for the country picked, one country at a time.
  const renderCountry = (country: Tribe) => (
    <CountryCard
      act={act}
      applying={applying === country.id}
      busy={busy}
      canApply={canApply}
      country={country}
      from={tribe}
      key={country.id}
      onSent={() => setApplying(null)}
      onToggle={() => setApplying(applying === country.id ? null : country.id)}
      state={state}
    />
  );

  // A reason that applies to every card below, so it is said once instead of on each card
  const renderNotice = () => {
    const notice =
      state.tournament.status === 'upcoming'
        ? `Applications open at kickoff, ${date(state.tournament.starts_at)}, once each country has elected its leader. Until then, the organizer places players.`
        : applyNotice(state);
    if (!notice) return null;
    return (
      <S.GroupNote>
        <Info aria-hidden size={14} />
        <span>{notice}</span>
      </S.GroupNote>
    );
  };

  // A citizen's own country, in short: who leads it, how full it is, and what waits for this player at its town hall
  const renderOwnCountry = (country: Tribe) => {
    const election = electionSchedule(country.elections).current;
    const leader = country.leader_id === state.viewer?.id;
    const voting = !!election && electionPhase(election, now) === 'open';
    const voted = voting && country.members.some((member) => member.id === election.my_vote);
    // The citizens are voting on whether another citizen should lead
    const replacing = overthrowVotes(country).open;
    // Players who applied to join wait for the leader's answer
    const waiting = leader
      ? pending.filter((entry) => entry.kind === 'application' && entry.tribe_id === country.id).length
      : 0;
    return (
      <S.Card $accent={country.color}>
        <S.CountryHead>
          <Flag code={country.country_code} name={country.name} size={64} />
          <S.CountryName>
            <S.Eyebrow>Your country</S.Eyebrow>
            <h2>{country.name}</h2>
            <S.Hint>Elect leaders and decide who joins at its town hall.</S.Hint>
          </S.CountryName>
          {go && (
            <S.Button onClick={() => go(hallLink(country))} type="button">
              <ItemIcon item="town_hall" size={22} /> Open the town hall <ArrowRight aria-hidden size={16} />
            </S.Button>
          )}
        </S.CountryHead>
        {(voting || !!replacing || waiting > 0) && (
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
            {waiting > 0 && (
              <S.Badge $tone="gold">
                <Inbox aria-hidden size={12} />
                {plural(waiting, 'request')} to join {waiting === 1 ? 'waits' : 'wait'} for your answer
              </S.Badge>
            )}
          </S.Actions>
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
            <strong>
              {count(country.members.length)} in {plural(country.shelter, 'house')}
            </strong>
          </S.Fact>
          <S.Fact>
            <span>Fee to join</span>
            <strong>{count(joinFee(state, country))} TNB</strong>
          </S.Fact>
        </S.Facts>
        <Citizens country={country} state={state} title="Teammates" />
      </S.Card>
    );
  };

  const renderRequests = () => <Requests act={act} active={active} applications={personal} busy={busy} state={state} />;

  // Citizens follow the schedule on their own election card. Everyone else sees it here, once for every country.
  const renderSchedule = () => {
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

  // How a player gets into a country, and which of the three ways is open right now
  const renderStages = () => {
    const upcoming = state.tournament.status === 'upcoming';
    const perCitizen = count(state.catalog.immigration_per_member);
    let placed = 'Starting citizens were placed in their real countries, free of charge and with a house each.';
    if (upcoming)
      placed = state.viewer?.is_participant
        ? 'You are in this tournament and wait for a country. The organizer places you before kickoff.'
        : 'The organizer adds players by username and places them in their real countries, free of charge and with a house each. There is no sign-up form for this stage.';
    return (
      <S.Stages aria-label="How to become a citizen">
        <S.Stage $now={upcoming}>
          <span aria-hidden>1</span>
          <div>
            <strong>Before kickoff: the organizer places players</strong>
            <small>{placed}</small>
          </div>
        </S.Stage>
        <S.Stage>
          <span aria-hidden>2</span>
          <div>
            <strong>
              Kickoff, {date(state.tournament.starts_at)}: {upcoming ? 'leaders are elected' : 'leaders were elected'}
            </strong>
            <small>Each country’s citizens vote. A country needs a leader before anyone else can join it.</small>
          </div>
        </S.Stage>
        <S.Stage $now={!upcoming}>
          <span aria-hidden>3</span>
          <div>
            <strong>
              {upcoming ? 'From kickoff: apply yourself, or be invited' : 'Now: apply yourself, or be invited'}
            </strong>
            <small>
              {state.viewer ? 'Apply' : 'Sign in to apply'} to any country below with a free house, or accept a leader’s
              invitation. An application costs {perCitizen} TNB for each citizen the country already has. An invitation
              costs you nothing. Personal market listings you already have stay yours.
            </small>
          </div>
        </S.Stage>
      </S.Stages>
    );
  };

  const renderWithoutCountry = () => (
    <S.Card>
      <S.Eyebrow>
        <Users aria-hidden size={14} /> Countries and citizens
      </S.Eyebrow>
      <h2>{state.viewer ? 'You are not a citizen of any country yet' : 'Countries and their leaders'}</h2>
      <S.Muted>
        Citizens share their country’s land, warehouse, food store and treasury. They elect a leader, build houses and
        decide who can join.
      </S.Muted>
      {active && renderStages()}
      {renderSchedule()}
    </S.Card>
  );

  return (
    <S.Stack>
      {/* Someone without a country came to answer their invitation or follow their application, so it leads */}
      {!tribe && renderRequests()}
      {!tribe && renderWithoutCountry()}
      {tribe && (hall ? renderOwnCountry(tribe) : <Government {...props} tribe={tribe} />)}
      {tribe && renderRequests()}
      {/* Before kickoff nothing is built, so there is nothing to compare yet */}
      {state.tournament.status !== 'upcoming' && state.tribes.length > 1 && <Compare state={state} tribe={tribe} />}
      {!!others.length && (
        <section aria-labelledby={countriesHeading}>
          <S.GroupTitle>
            <h2 id={countriesHeading}>{tribe ? 'Other countries' : 'Countries'}</h2>
            <S.Hint>
              {others.length} {others.length === 1 ? 'country' : 'countries'} · Ballots become public when each election
              closes
            </S.Hint>
            {renderNotice()}
          </S.GroupTitle>
          <S.Cards $min={300}>{others.map(renderCountry)}</S.Cards>
        </section>
      )}
    </S.Stack>
  );
};
export default Rosters;
