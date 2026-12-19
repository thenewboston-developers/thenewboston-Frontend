// A country's public card appears on the Countries page and in its town hall.

import {memo, ReactNode, useState} from 'react';
import {ChevronDown, Crown} from 'lucide-react';

import tnbLogo from 'assets/tnb-logo.svg';
import {Tribe, TribesAction, TribesMember, TribesState} from 'types/tribes';

import LevelChip from '../Career/LevelChip';
import {count, memberAvatar, memberName} from '../common';
import Flag from '../components/Flag';
import PlayerAvatar from '../components/PlayerAvatar';

import CapitalLink from './CapitalLink';
import {Results} from './ElectionCard';
import {electionPhase, electionSchedule} from './elections';
import {membershipOpen} from './membership';
import * as S from './Styles';

// The leader first, then everyone else by name
export const roster = (country: Tribe) =>
  [...country.members].sort(
    (a, b) =>
      Number(b.id === country.leader_id) - Number(a.id === country.leader_id) ||
      a.username.localeCompare(b.username, undefined, {sensitivity: 'base'}),
  );

export const LeaderName = ({country, state}: {country: Tribe; state: TribesState}) =>
  country.leader_id ? (
    <S.LeaderName>
      <PlayerAvatar
        avatar={memberAvatar(state, country.leader_id)}
        name={memberName(state, country.leader_id)}
        size={22}
      />
      <span>{memberName(state, country.leader_id)}</span>
    </S.LeaderName>
  ) : (
    <span>Not elected yet</span>
  );

// A country's citizens, one to a row, each a link to their profile with the TNB they hold. The leader leads, marked.
// What each holds comes with the game's state, so a server that does not send it leaves the column out. `renderAction`
// puts a button beside a row, outside its link, as the town hall does to remove a citizen. A card that names its citizens
// in its own heading leaves out `title`.
export const Citizens = ({
  country,
  renderAction,
  state,
  title = 'Citizens',
}: {
  country: Tribe;
  renderAction?: (member: TribesMember) => ReactNode;
  state: TribesState;
  title?: string | null;
}) => {
  const members = roster(country);
  const held = members.some((member) => member.wallet_balance !== undefined);
  return (
    <S.Citizens $framed={!!title}>
      {(title || held) && (
        <S.CitizensHead aria-hidden>
          <span>{title}</span>
          {held && <span>TNB</span>}
        </S.CitizensHead>
      )}
      <ul aria-label={`Citizens of ${country.name}`}>
        {members.map((member) => {
          const leader = member.id === country.leader_id;
          const you = member.id === state.viewer?.id;
          return (
            <li key={member.id}>
              <S.Citizen title={`${member.username}’s profile`} to={`/profile/${member.id}`}>
                <PlayerAvatar avatar={member.avatar} name={member.username} size={28} />
                <S.CitizenName>
                  <span>{member.username}</span>
                  {(leader || you) && (
                    <S.CitizenRole>
                      {leader && (
                        <S.CitizenLeader>
                          <Crown aria-hidden size={11} />
                          Leader
                        </S.CitizenLeader>
                      )}
                      {leader && you && ' · '}
                      {you && 'You'}
                    </S.CitizenRole>
                  )}
                </S.CitizenName>
                <LevelChip level={member.level} />
                {member.wallet_balance !== undefined && (
                  <S.CitizenTnb>
                    <img alt="" draggable={false} src={tnbLogo} />
                    {count(member.wallet_balance)}
                    <span className="sr-only"> TNB</span>
                  </S.CitizenTnb>
                )}
                <S.CitizenGo aria-hidden size={15} />
              </S.Citizen>
              {renderAction?.(member)}
            </li>
          );
        })}
      </ul>
    </S.Citizens>
  );
};

interface CountryProps {
  act: TribesAction;
  busy: boolean;
  country: Tribe;
  from?: Tribe;
  now: number;
  state: TribesState;
}

// Keep membership and election deadlines live without rebuilding every citizen row on each tick.
const CountryCard = ({now, ...props}: CountryProps) => {
  const {country, from, state} = props;
  const {current} = electionSchedule(country.elections);
  const soleCitizen = from?.members.length === 1 && state.tournament.status === 'active';
  const canJoin = !!state.viewer && membershipOpen(state, now) && from?.leader_id !== state.viewer.id && !soleCitizen;
  const voting = !!current && electionPhase(current, now) === 'open';
  return <Country {...props} canJoin={canJoin} voting={voting} />;
};

const CountryDetails = ({
  act,
  busy,
  canJoin,
  country,
  from,
  state,
  voting,
}: Omit<CountryProps, 'now'> & {
  canJoin: boolean;
  voting: boolean;
}) => {
  const [confirmFrom, setConfirmFrom] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const {latest, ordered} = electionSchedule(country.elections);

  const handleJoin = async () => {
    if (await act('join_country', {tribe_id: country.id})) setConfirmFrom(null);
  };

  const renderCitizens = () => {
    // Keep long rosters out of the DOM until requested, especially when comparing many countries.
    if (country.members.length <= 8) return <Citizens country={country} state={state} />;
    return (
      <S.Disclosure onToggle={(event) => setExpanded(event.currentTarget.open)}>
        <summary>
          View citizens <ChevronDown aria-hidden size={15} />
        </summary>
        {expanded && <Citizens country={country} state={state} />}
      </S.Disclosure>
    );
  };

  const renderJoin = () => {
    if (!canJoin) return null;
    if (!from)
      return (
        <S.Join>
          <S.Button $block disabled={busy} onClick={handleJoin} type="button">
            Join {country.name}
          </S.Button>
        </S.Join>
      );
    return (
      <S.Join>
        {confirmFrom === from.id ? (
          <>
            <S.Hint>
              Moving from {from.name} stops your unfinished work and withdraws your vote in its open election. You keep
              your wallet, pack and listings. Goods from your pack set aside for unfinished work are lost.
              {state.tournament.status === 'active' &&
                ' You give up your old country’s payout. Access to shared assets and payouts in your new country requires an invitation or a grant from its leader.'}
            </S.Hint>
            <S.Button $block disabled={busy} onClick={handleJoin} type="button">
              Confirm move to {country.name}
            </S.Button>
            <S.Button $secondary disabled={busy} onClick={() => setConfirmFrom(null)} type="button">
              Cancel
            </S.Button>
          </>
        ) : (
          <S.Button $block $secondary disabled={busy} onClick={() => setConfirmFrom(from.id)} type="button">
            Move to {country.name}
          </S.Button>
        )}
      </S.Join>
    );
  };

  return (
    <S.OtherCountry $accent={country.color}>
      <S.CountryTitle>
        <Flag code={country.country_code} name={country.name} size={48} />
        <div>
          <h2>{country.name}</h2>
          <small>{country.country_code}</small>
          <CapitalLink country={country} state={state} />
        </div>
      </S.CountryTitle>
      <S.Summary>
        <dt>Citizens</dt>
        <dd>{count(country.members.length)}</dd>
        <dt>Leader</dt>
        <dd>
          <LeaderName country={country} state={state} />
        </dd>
        {voting && state.tournament.status === 'active' && (
          <>
            <dt>Election</dt>
            <dd>Voting open</dd>
          </>
        )}
      </S.Summary>
      {renderJoin()}
      {!!country.members.length && <div data-citizens>{renderCitizens()}</div>}
      {latest && (
        <S.Disclosure>
          <summary>
            Election {ordered.indexOf(latest) + 1} results <ChevronDown aria-hidden size={15} />
          </summary>
          <div style={{marginTop: 12}}>
            <Results election={latest} state={state} />
          </div>
        </S.Disclosure>
      )}
    </S.OtherCountry>
  );
};

const Country = memo(CountryDetails);

export default CountryCard;
