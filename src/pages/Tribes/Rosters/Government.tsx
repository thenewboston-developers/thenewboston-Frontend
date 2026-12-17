// Elections, the leader's tools and the roster appear together at the town hall.

import {useState} from 'react';
import {useLocation} from 'react-router-dom';
import {Info, LoaderCircle, Users} from 'lucide-react';

import {Tribe, TribesMember, TribesPanelProps} from 'types/tribes';

import {count, plural} from '../common';
import EmblemPicker, {PickedEmblem} from '../components/EmblemPicker';
import Flag from '../components/Flag';

import {Citizens, LeaderName} from './CountryCard';
import Election from './ElectionCard';
import {electionPhase, electionSchedule} from './elections';
import Invite from './Invite';
import {membershipOpen, pendingInvitations} from './membership';
import {overthrowVotes} from './overthrow';
import Overthrow from './OverthrowCard';
import RemovalDialog from './RemovalDialog';
import Requests from './Requests';
import * as S from './Styles';
import {useRemoval} from './useRemoval';

const Government = ({act, busy, now, state, tribe, uploadEmblem}: TribesPanelProps & {tribe: Tribe}) => {
  const active = membershipOpen(state, now);
  const applications = pendingInvitations(state).filter((entry) => entry.user_id !== state.viewer?.id);
  const election = electionSchedule(tribe.elections).current;
  // A link can ask for the card a leader invites a player with, as the overview's "Invite a player" does
  const [granting, setGranting] = useState<number | null>(null);
  const inviting = new URLSearchParams(useLocation().search).has('invite');
  const leader = tribe.leader_id === state.viewer?.id;
  const phase = election ? electionPhase(election, now) : null;
  const removing = useRemoval(state, tribe);
  // The citizens are voting on whether another citizen should lead
  const replacing = !!overthrowVotes(tribe).open;
  // Voting is open, or its ballots are being counted
  const electing = phase === 'open' || phase === 'counting';
  const voting = phase === 'open';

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

  const renderCitizens = () => (
    <S.Card>
      <S.PanelTitle>
        <div>
          <S.Eyebrow>
            <Users aria-hidden size={14} /> Citizens
          </S.Eyebrow>
          <h2>{plural(tribe.members.length, 'citizen')}</h2>
        </div>
      </S.PanelTitle>
      {leader && active && (voting || replacing) && (
        <S.Hint>
          <Info aria-hidden size={12} style={{verticalAlign: '-2px'}} />{' '}
          {voting
            ? 'Removals are paused while voting is open.'
            : 'Removals are paused while the citizens vote on the leader.'}
        </S.Hint>
      )}
      {leader && active && tribe.members.some((member) => member.has_asset_access === false) && (
        <S.Hint>
          Grant access only to citizens you trust. They can withdraw shared goods and TNB, eat from the food store and
          share the final payout. Everyone can already vote.
        </S.Hint>
      )}
      <Citizens country={tribe} renderAction={renderActions} state={state} title={null} />
    </S.Card>
  );

  const renderElection = () => <Election act={act} busy={busy} country={tribe} now={now} state={state} />;

  const renderOverthrow = () => <Overthrow act={act} busy={busy} country={tribe} now={now} state={state} />;

  const renderProfile = () => (
    <S.Card $accent={tribe.color}>
      <S.CountryHead>
        <Flag code={tribe.country_code} name={tribe.name} size={84} />
        <S.CountryName>
          <S.Eyebrow>Your country</S.Eyebrow>
          <h2>{tribe.name}</h2>
          <S.Hint>Every citizen can vote while an election is open.</S.Hint>
        </S.CountryName>
        {tribe.emblem_image && (
          <S.EmblemImage $color={tribe.color} $size={48} title="Country emblem">
            <img alt="Country emblem" draggable={false} src={tribe.emblem_image} />
          </S.EmblemImage>
        )}
      </S.CountryHead>
      <S.Facts>
        <S.Fact>
          <span>Leader</span>
          <strong>
            <LeaderName country={tribe} state={state} />
          </strong>
        </S.Fact>
        <S.Fact>
          <span>Houses</span>
          <strong>{count(tribe.shelter)}</strong>
        </S.Fact>
        <S.Fact>
          <span>Citizens</span>
          <strong>{count(tribe.members.length)}</strong>
        </S.Fact>
      </S.Facts>
      {leader && (
        <S.Hint style={{marginTop: 14}}>
          You lead {tribe.name}. You cannot leave or move to another country until another citizen leads it.
        </S.Hint>
      )}
      {leader && uploadEmblem && active && (
        <div style={{marginTop: 14}}>
          <EmblemPicker disabled={busy} onPick={handlePick} text="Change country emblem" />
        </div>
      )}
    </S.Card>
  );

  // The leader removes any other citizen while the tournament runs, never during an election or a vote on the leader
  const renderActions = (member: TribesMember) =>
    leader &&
    member.id !== tribe.leader_id &&
    active && (
      <S.CitizenActions>
        {member.has_asset_access === false &&
          (granting === member.id ? (
            <>
              <S.Button
                $size="small"
                disabled={busy}
                onClick={async () => {
                  if (await act('grant_asset_access', {user_id: member.id})) setGranting(null);
                }}
                type="button"
              >
                Confirm access for {member.username}
              </S.Button>
              <S.Button $size="small" $secondary disabled={busy} onClick={() => setGranting(null)} type="button">
                Cancel
              </S.Button>
            </>
          ) : (
            <S.Button
              $size="small"
              aria-label={`Grant access to ${member.username}`}
              disabled={busy}
              onClick={() => setGranting(member.id)}
              type="button"
            >
              Grant access
            </S.Button>
          ))}
        <S.Button
          $size="small"
          $variant="danger"
          aria-busy={removing.checking === member.id}
          aria-haspopup="dialog"
          aria-label={`Remove ${member.username}`}
          disabled={busy || voting || replacing || removing.checking !== null}
          onClick={() => removing.begin(member)}
        >
          <S.RemovalLabel $busy={removing.checking === member.id}>Remove</S.RemovalLabel>
          {removing.checking === member.id && (
            <S.RemovalWaiting aria-hidden>
              <LoaderCircle size={14} />
            </S.RemovalWaiting>
          )}
        </S.Button>
      </S.CitizenActions>
    );

  // Leaders may invite players. Anyone who sent a pending invitation can withdraw it.
  const renderRequests = () =>
    leader && active ? (
      <S.Grid $even>
        <Invite act={act} busy={busy} country={tribe} reveal={inviting} state={state} />
        <Requests
          act={act}
          active={active}
          applications={applications}
          busy={busy}
          empty={`Invitations to ${tribe.name} will appear here.`}
          state={state}
        />
      </S.Grid>
    ) : (
      <Requests act={act} active={active} applications={applications} busy={busy} state={state} />
    );

  // While the country votes, the ballot is the one thing to do here, so it leads. The country's own card and its
  // citizens follow. Once the result is in, the country leads again and the result sits beside its citizens. An open
  // vote on the leader leads the same way, and between votes its card sits under the election's.
  return (
    <S.Stack>
      {replacing && renderOverthrow()}
      {electing ? renderElection() : renderProfile()}
      <S.Split>
        <S.Stack>
          {electing ? renderProfile() : renderElection()}
          {!replacing && renderOverthrow()}
        </S.Stack>
        {renderCitizens()}
      </S.Split>
      {renderRequests()}
      {removing.removal && (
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

export default Government;
