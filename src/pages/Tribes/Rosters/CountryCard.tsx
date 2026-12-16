// One country as everyone sees it: who leads it, how many of its houses are free, what joining costs, its citizens
// and how its last election went. The Countries page shows one for every country, and a country's town hall shows
// its own to a visitor. A player who may apply gets the button for it at the bottom.

import {ReactNode} from 'react';
import {ChevronDown, Crown} from 'lucide-react';

import tnbLogo from 'assets/tnb-logo.svg';
import {Tribe, TribesAction, TribesMember, TribesState} from 'types/tribes';

import {count, memberAvatar, memberName} from '../common';
import Flag from '../components/Flag';
import PlayerAvatar from '../components/PlayerAvatar';

import Apply from './Apply';
import CapitalLink from './CapitalLink';
import {Results} from './ElectionCard';
import {electionSchedule} from './elections';
import {freeHouses, joinFee} from './membership';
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

const CountryCard = ({
  act,
  applying,
  busy,
  canApply,
  country,
  from,
  onSent,
  onToggle,
  state,
}: {
  act: TribesAction;
  // The form that applies to this country is open
  applying: boolean;
  busy: boolean;
  // The viewer may apply somewhere. A country without a leader takes no applications yet.
  canApply: boolean;
  country: Tribe;
  // The country the viewer would leave
  from?: Tribe;
  onSent: () => void;
  onToggle: () => void;
  state: TribesState;
}) => {
  // The schedule is the same in every country, so a card shows only what differs between countries
  const {latest, ordered} = electionSchedule(country.elections);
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
        <dt>Houses</dt>
        <dd>
          {country.members.length} of {count(country.shelter)} taken · {freeHouses(country)} free
        </dd>
        <dt>Fee to join</dt>
        <dd>{count(joinFee(state, country))} TNB</dd>
      </S.Summary>
      {!!country.members.length && <Citizens country={country} state={state} />}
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
      {canApply && !!country.leader_id && (
        <Apply
          act={act}
          busy={busy}
          country={country}
          expanded={applying}
          from={from}
          onSent={onSent}
          onToggle={onToggle}
          state={state}
        />
      )}
    </S.OtherCountry>
  );
};

export default CountryCard;
