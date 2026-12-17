import {Inbox} from 'lucide-react';

import {TribesAction, TribesApplication, TribesState} from 'types/tribes';

import {count} from '../common';
import Flag from '../components/Flag';
import PlayerAvatar from '../components/PlayerAvatar';

import {invitationView} from './membership';
import * as S from './Styles';

// A player can join directly whether or not they have an invitation.
const Requests = ({
  act,
  active,
  applications,
  busy,
  empty,
  state,
}: {
  act: TribesAction;
  active: boolean;
  applications: TribesApplication[];
  busy: boolean;
  // Said when nothing is open. Without it the card is left out instead.
  empty?: string;
  state: TribesState;
}) => {
  const invitations = applications.filter((entry) => entry.kind === 'invitation' && entry.status === 'pending');
  if (!invitations.length && !empty) return null;

  const renderRequest = (application: TribesApplication) => {
    const view = invitationView(state, application);
    const locked = busy || !active;
    const data = {application_id: application.id};
    return (
      <S.Request key={application.id}>
        <S.RequestHead>
          {view.country ? (
            <Flag code={view.country.country_code} decorative name={view.country.name} size={40} />
          ) : (
            <PlayerAvatar avatar={application.avatar} name={application.username} size={36} />
          )}
          <div>
            <strong>{view.title}</strong>
            <small>{view.detail}</small>
          </div>
        </S.RequestHead>
        <S.Actions>
          {view.mine && (
            <>
              <S.Button
                aria-label={`Accept: ${view.title}`}
                disabled={locked}
                onClick={() => act('accept_invite', data)}
              >
                Accept
              </S.Button>
              <S.Button
                $secondary
                aria-label={`Decline: ${view.title}`}
                disabled={locked}
                onClick={() => act('decline_invite', data)}
              >
                Decline
              </S.Button>
            </>
          )}
          {view.canWithdraw && (
            <S.Button
              $secondary
              aria-label={`Withdraw: ${view.title}`}
              disabled={locked}
              onClick={() => act('withdraw_invite', data)}
            >
              Withdraw
            </S.Button>
          )}
        </S.Actions>
      </S.Request>
    );
  };

  return (
    <S.Card>
      <S.PanelTitle>
        <div>
          <S.Eyebrow>
            <Inbox aria-hidden size={14} /> Membership
          </S.Eyebrow>
          <h2>Invitations</h2>
        </div>
        {!!invitations.length && <S.Badge $tone="gold">{count(invitations.length)} open</S.Badge>}
      </S.PanelTitle>
      {invitations.length ? (
        <S.Requests>{invitations.map(renderRequest)}</S.Requests>
      ) : (
        <S.Muted style={{marginBottom: 0}}>{empty}</S.Muted>
      )}
    </S.Card>
  );
};

export default Requests;
