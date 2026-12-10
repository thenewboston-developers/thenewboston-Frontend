// What a country's town hall holds for its own citizens: the election, the vote that replaces a leader between
// elections, the country's card, its citizens, and for the leader the card that invites a player beside the requests
// to join. No town hall stands before kickoff, and none in a game that ended before they were founded, so the
// Countries page shows the same thing then.

import {useLocation} from 'react-router-dom';
import {Home, Info, LoaderCircle, Users} from 'lucide-react';

import {Tribe, TribesMember, TribesPanelProps} from 'types/tribes';

import {count, plural} from '../common';
import EmblemPicker, {PickedEmblem} from '../components/EmblemPicker';
import Flag from '../components/Flag';

import {Citizens, LeaderName} from './CountryCard';
import Election from './ElectionCard';
import {electionPhase, electionSchedule} from './elections';
import Invite from './Invite';
import {joinFee} from './membership';
import {overthrowVotes} from './overthrow';
import Overthrow from './OverthrowCard';
import RemovalDialog from './RemovalDialog';
import Requests from './Requests';
import * as S from './Styles';
import {useRemoval} from './useRemoval';

const Government = ({act, busy, now, state, tribe, uploadEmblem}: TribesPanelProps & {tribe: Tribe}) => {
  const active = state.tournament.status !== 'finished';
  // What the country has to answer and what it sent: players who applied to join it, and players it invited. The
  // viewer's own application or invitation is about another country, and is answered on the Countries page.
  const applications = (state.applications ?? []).filter(
    (entry) => entry.status === 'pending' && entry.user_id !== state.viewer?.id,
  );
  const election = electionSchedule(tribe.elections).current;
  // A link can ask for the card a leader invites a player with, as the overview's "Invite a player" does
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
        <S.Badge>
          <Home aria-hidden size={14} />
          {tribe.members.length} / {plural(tribe.shelter, 'house')}
        </S.Badge>
      </S.PanelTitle>
      {leader && active && (voting || replacing) && (
        <S.Hint>
          <Info aria-hidden size={12} style={{verticalAlign: '-2px'}} />{' '}
          {voting
            ? 'Removals are paused while voting is open.'
            : 'Removals are paused while the citizens vote on the leader.'}
        </S.Hint>
      )}
      <Citizens country={tribe} renderAction={renderRemove} state={state} title={null} />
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
          <S.Hint>Citizens elect a leader, build houses and decide who can join.</S.Hint>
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
          <strong>
            {tribe.members.length} of {count(tribe.shelter)} taken
          </strong>
        </S.Fact>
        <S.Fact>
          <span>Fee to join</span>
          <strong>{count(joinFee(state, tribe))} TNB</strong>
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
  const renderRemove = (member: TribesMember) =>
    leader &&
    member.id !== tribe.leader_id &&
    active && (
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
    );

  // The leader invites and answers. Everyone else sees only what is open, as the leader who sent an invitation does
  // after another citizen is elected.
  const renderRequests = () =>
    leader && active ? (
      <S.Grid $even>
        <Invite act={act} busy={busy} country={tribe} reveal={inviting} state={state} />
        <Requests
          act={act}
          active={active}
          applications={applications}
          busy={busy}
          empty={`Nothing is waiting. Invitations you send and players who apply to join ${tribe.name} show up here.`}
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
