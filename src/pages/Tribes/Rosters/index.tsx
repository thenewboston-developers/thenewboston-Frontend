import {useId, useState} from 'react';
import {ChevronDown, Crown, Home, Info, LoaderCircle, Users, Vote} from 'lucide-react';

import {Tribe, TribesPanelProps} from 'types/tribes';

import {ActionForm, count, memberAvatar, memberName, NumberField, Player, plural} from '../common';
import EmblemPicker, {PickedEmblem} from '../components/EmblemPicker';
import Flag from '../components/Flag';
import PlayerAvatar from '../components/PlayerAvatar';

import Election, {ElectionStatus, ElectionWhen, Results} from './ElectionCard';
import {electionPhase, electionSchedule, sharedSchedule} from './elections';
import RemovalDialog from './RemovalDialog';
import * as S from './Styles';
import {useRemoval} from './useRemoval';

const PAYERS = {inviter: 'the inviter', personal: 'the joining player', tribe: 'the receiving treasury'};

// The leader first, then everyone else by name
const roster = (country: Tribe) =>
  [...country.members].sort(
    (a, b) =>
      Number(b.id === country.leader_id) - Number(a.id === country.leader_id) ||
      a.username.localeCompare(b.username, undefined, {sensitivity: 'base'}),
  );

const Rosters = ({act, busy, now, state, tribe, uploadEmblem}: TribesPanelProps) => {
  const [applying, setApplying] = useState<number | null>(null);
  const active = state.tournament.status !== 'finished';
  const applications = (state.applications ?? []).filter((entry) => entry.status === 'pending');
  const applyId = useId();
  const countriesHeading = useId();
  const leader = !!tribe && tribe.leader_id === state.viewer?.id;
  const openApplication = applications.find(
    (entry) => entry.user_id === state.viewer?.id && entry.kind === 'application',
  );
  // A leader, or a player with an open application, cannot apply anywhere. The page says why once, not on every card.
  const canApply = !!state.viewer && active && !leader && !openApplication;
  const others = state.tribes.filter((country) => country.id !== tribe?.id);
  const ownElection = tribe ? electionSchedule(tribe.elections).current : undefined;
  const removing = useRemoval(state, tribe);
  const voting = !!ownElection && electionPhase(ownElection, now) === 'open';

  const fee = (country: Tribe) => country.members.length * state.catalog.immigration_per_member;

  const handlePick = ({file, preview}: PickedEmblem) => {
    URL.revokeObjectURL(preview);
    uploadEmblem?.(file);
  };

  // Whether it goes through or not, the question closes: a refusal is said by the page, like any other failed action
  const handleRemovalConfirm = async () => {
    if (!removing.removal) return;
    await act('remove_member', {user_id: removing.removal.member.id});
    removing.close();
  };

  // One button per country. The fee choice opens for the country picked, one country at a time.
  const renderApply = (country: Tribe) => {
    const expanded = applying === country.id;
    const form = `${applyId}-${country.id}`;
    const full = country.members.length >= country.shelter;
    return (
      <S.Apply>
        <S.Button
          $block
          $secondary={expanded}
          aria-controls={expanded ? form : undefined}
          aria-expanded={expanded}
          disabled={busy || full}
          onClick={() => setApplying(expanded ? null : country.id)}
          type="button"
        >
          {tribe ? 'Apply to move here' : 'Apply to join'}
          <ChevronDown aria-hidden size={15} />
        </S.Button>
        {full && <S.Hint>No free beds right now.</S.Hint>}
        {expanded && !full && (
          <S.ApplyForm id={form}>
            <ActionForm
              act={act}
              action="apply_join"
              disabled={busy}
              fixed={{tribe_id: country.id}}
              onSuccess={() => setApplying(null)}
              submit="Send application"
            >
              <S.Field>
                Who pays the {count(fee(country))} TNB fee?
                <select name="payer">
                  <option value="personal">My wallet</option>
                  <option value="tribe">{country.name}’s treasury</option>
                </select>
              </S.Field>
            </ActionForm>
          </S.ApplyForm>
        )}
      </S.Apply>
    );
  };

  const renderCitizens = (country: Tribe) => (
    <S.Card>
      <S.PanelTitle>
        <div>
          <S.Eyebrow>
            <Users aria-hidden size={14} /> Citizens
          </S.Eyebrow>
          <h2>{plural(country.members.length, 'citizen')}</h2>
        </div>
        <S.Badge>
          <Home aria-hidden size={14} />
          {country.members.length} / {plural(country.shelter, 'bed')}
        </S.Badge>
      </S.PanelTitle>
      {leader && active && voting && (
        <S.Hint>
          <Info aria-hidden size={12} style={{verticalAlign: '-2px'}} /> Removals are paused while voting is open.
        </S.Hint>
      )}
      {roster(country).map((member) => (
        <S.Row key={member.id}>
          <Player
            avatar={member.avatar}
            id={member.id}
            name={member.username}
            note={member.id === state.viewer?.id ? 'You' : undefined}
          />
          <S.Actions>
            {member.id === country.leader_id && (
              <S.Badge $tone="gold">
                <Crown aria-hidden size={12} />
                Leader
              </S.Badge>
            )}
            {leader && member.id !== country.leader_id && active && (
              <S.Button
                $size="small"
                $variant="danger"
                aria-busy={removing.checking === member.id}
                aria-haspopup="dialog"
                aria-label={`Remove ${member.username}`}
                disabled={busy || voting || removing.checking !== null}
                onClick={() => removing.begin(member)}
              >
                <S.RemovalLabel $busy={removing.checking === member.id}>Remove</S.RemovalLabel>
                {removing.checking === member.id && (
                  <S.RemovalWaiting aria-hidden>
                    <LoaderCircle size={14} />
                  </S.RemovalWaiting>
                )}
              </S.Button>
            )}
          </S.Actions>
        </S.Row>
      ))}
    </S.Card>
  );

  const renderLeader = (country: Tribe) =>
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

  // The schedule is the same in every country, so a card shows only what differs between countries
  const renderCountry = (country: Tribe) => {
    const {latest, ordered} = electionSchedule(country.elections);
    const free = Math.max(0, country.shelter - country.members.length);
    return (
      <S.Card $accent={country.color} key={country.id}>
        <S.CountryTitle>
          <Flag code={country.country_code} name={country.name} size={48} />
          <div>
            <h2>{country.name}</h2>
            <small>{country.country_code}</small>
          </div>
        </S.CountryTitle>
        <S.Summary>
          {!!country.leader_id && (
            <>
              <dt>Leader</dt>
              <dd>{renderLeader(country)}</dd>
            </>
          )}
          <dt>Shelter</dt>
          <dd>
            {country.members.length} of {plural(country.shelter, 'bed')} · {free} free
          </dd>
          <dt>Fee to join</dt>
          <dd>{count(fee(country))} TNB</dd>
        </S.Summary>
        {!!country.members.length && (
          <S.MemberChips aria-label={`Citizens of ${country.name}`}>
            {roster(country).map((member) => (
              <S.MemberChip key={member.id}>
                <PlayerAvatar avatar={member.avatar} name={member.username} size={22} />
                {member.id === country.leader_id && <Crown aria-hidden size={12} />}
                <span>
                  {member.username}
                  {member.id === country.leader_id && <span className="sr-only"> (leader)</span>}
                </span>
              </S.MemberChip>
            ))}
          </S.MemberChips>
        )}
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
        {canApply && !!country.leader_id && renderApply(country)}
      </S.Card>
    );
  };

  // A reason that applies to every card below, so it is said once instead of on each card
  const renderNotice = () => {
    let notice = '';
    if (state.tournament.status === 'upcoming')
      notice = 'Leaders are elected when voting closes at kickoff. Until then, only the organizer adds citizens.';
    else if (active && openApplication) {
      const receiving = state.tribes.find((country) => country.id === openApplication.tribe_id);
      notice = `You have an open application to ${receiving?.name ?? 'another country'}. Cancel it to apply somewhere else.`;
    }
    if (!notice) return null;
    return (
      <S.GroupNote>
        <Info aria-hidden size={14} />
        <span>{notice}</span>
      </S.GroupNote>
    );
  };

  const renderOwnCountry = (country: Tribe) => (
    <>
      <S.Card $accent={country.color}>
        <S.CountryHead>
          <Flag code={country.country_code} name={country.name} size={84} />
          <S.CountryName>
            <S.Eyebrow>Your country</S.Eyebrow>
            <h2>{country.name}</h2>
            <S.Hint>Citizens elect a leader, build shelter and decide who can join.</S.Hint>
          </S.CountryName>
          {country.emblem_image && (
            <S.EmblemImage $color={country.color} $size={48} title="Country emblem">
              <img alt="Country emblem" draggable={false} src={country.emblem_image} />
            </S.EmblemImage>
          )}
        </S.CountryHead>
        <S.Facts>
          <S.Fact>
            <span>Leader</span>
            <strong>{renderLeader(country)}</strong>
          </S.Fact>
          <S.Fact>
            <span>Shelter</span>
            <strong>
              {country.members.length} of {plural(country.shelter, 'bed')} used
            </strong>
          </S.Fact>
          <S.Fact>
            <span>Fee to join</span>
            <strong>{count(fee(country))} TNB</strong>
          </S.Fact>
        </S.Facts>
        {leader && (
          <S.Hint style={{marginTop: 14}}>
            You lead {country.name}. You cannot leave or move to another country until another citizen is elected.
          </S.Hint>
        )}
        {leader && uploadEmblem && active && (
          <div style={{marginTop: 14}}>
            <EmblemPicker disabled={busy} onPick={handlePick} text="Change country emblem" />
          </div>
        )}
      </S.Card>
      <S.Split>
        <Election act={act} busy={busy} country={country} now={now} state={state} />
        {renderCitizens(country)}
      </S.Split>
    </>
  );

  const renderRequests = () => (
    <S.Card>
      <h2>Membership requests</h2>
      {applications.map((application) => {
        const mine = application.user_id === state.viewer?.id;
        const receiving = state.tribes.find((country) => country.id === application.tribe_id);
        const approving = receiving?.leader_id === state.viewer?.id;
        return (
          <S.Row key={application.id}>
            <S.RowMain>
              <Flag code={receiving?.country_code} name={receiving?.name} size={36} />
              <div>
                <strong>
                  {application.kind === 'invitation' ? 'Invitation' : 'Application'} · {receiving?.name}
                </strong>
                <S.Hint>
                  {application.username} · Fee paid by {PAYERS[application.payer]}. Current fee:{' '}
                  {count(receiving ? fee(receiving) : 0)} TNB.
                </S.Hint>
              </div>
            </S.RowMain>
            <S.Actions>
              {mine && application.kind === 'invitation' && (
                <>
                  <S.Button
                    disabled={busy || !active}
                    onClick={() => act('accept_invite', {application_id: application.id})}
                  >
                    Accept invitation
                  </S.Button>
                  <S.Button
                    $secondary
                    disabled={busy || !active}
                    onClick={() => act('decline_invite', {application_id: application.id})}
                  >
                    Decline
                  </S.Button>
                </>
              )}
              {mine && application.kind === 'application' && (
                <S.Button
                  $secondary
                  disabled={busy || !active}
                  onClick={() => act('cancel_application', {application_id: application.id})}
                >
                  Cancel application
                </S.Button>
              )}
              {approving && application.kind === 'application' && (
                <>
                  <S.Button
                    disabled={busy || !active}
                    onClick={() => act('approve_join', {application_id: application.id})}
                  >
                    Approve move
                  </S.Button>
                  <S.Button
                    $secondary
                    disabled={busy || !active}
                    onClick={() => act('reject_join', {application_id: application.id})}
                  >
                    Reject
                  </S.Button>
                </>
              )}
            </S.Actions>
          </S.Row>
        );
      })}
    </S.Card>
  );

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

  const renderWithoutCountry = () => (
    <S.Card>
      <S.Eyebrow>
        <Users aria-hidden size={14} /> Countries and citizens
      </S.Eyebrow>
      <h2>{state.viewer ? 'You are not a citizen of any country yet' : 'Countries and their leaders'}</h2>
      <S.Muted>
        The organizer places starting players in their real countries. Citizens elect a leader, build shelter and decide
        who can join. Immigration costs {count(state.catalog.immigration_per_member)} TNB × the receiving country’s
        current population.
      </S.Muted>
      {renderSchedule()}
      {state.viewer && (
        <S.Banner $tone="gold">
          <Info aria-hidden size={18} />
          <div>
            {state.tournament.status === 'upcoming'
              ? 'After kickoff, apply to a country with free shelter or accept a leader’s invitation.'
              : 'Apply to a country with free shelter, or accept a leader’s invitation. Existing personal listings remain yours.'}
          </div>
        </S.Banner>
      )}
    </S.Card>
  );

  return (
    <S.Stack>
      {tribe ? renderOwnCountry(tribe) : renderWithoutCountry()}
      {applications.length > 0 && renderRequests()}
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
      {leader && active && (
        <S.Card>
          <h2>Invite a new player</h2>
          <ActionForm act={act} action="invite" disabled={busy} submit="Send invitation">
            <NumberField label="Registered user ID" name="user_id" />
            <S.Field>
              Immigration fee paid by
              <select name="payer">
                <option value="personal">Joining player’s wallet</option>
                <option value="inviter">My wallet</option>
                <option value="tribe">Country treasury</option>
              </select>
            </S.Field>
          </ActionForm>
          <S.Hint>
            The player must accept. Shelter and the current population fee are checked together at acceptance.
            Invitations are for players outside this tournament.
          </S.Hint>
        </S.Card>
      )}
      <S.Banner $tone="gold">
        Moving is atomic: if shelter or payment fails, you stay where you are and keep your work. On a successful move
        or removal, unfinished work stops. Unused country materials return; unused pack materials reserved for that work
        are lost. Your wallet, pack and personal listings stay yours.
      </S.Banner>
      {tribe && removing.removal && (
        <RemovalDialog
          busy={busy}
          check={removing.removal.check}
          country={tribe}
          member={removing.removal.member}
          onClose={removing.close}
          onConfirm={handleRemovalConfirm}
          state={state}
        />
      )}
    </S.Stack>
  );
};
export default Rosters;
