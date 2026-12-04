import {Inbox, TriangleAlert} from 'lucide-react';

import {TribesAction, TribesApplication, TribesState} from 'types/tribes';

import {count} from '../common';
import Flag from '../components/Flag';
import PlayerAvatar from '../components/PlayerAvatar';

import {requestView, sortRequests} from './membership';
import * as S from './Styles';

// Every open invitation and application the viewer has a part in: what it costs now, who pays, and what they can do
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
  if (!applications.length && !empty) return null;

  const renderRequest = (application: TribesApplication) => {
    const view = requestView(state, application);
    const locked = busy || !active;
    // The fee on screen travels with every answer, so nobody agrees to a price they were not shown
    const data = {application_id: application.id, max_fee: view.fee};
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
          <S.Badge $tone={application.kind === 'invitation' ? 'sky' : 'neutral'}>{view.kind}</S.Badge>
        </S.RequestHead>
        {view.notes.map((note) => (
          <S.RequestNote key={note.text}>
            <TriangleAlert aria-hidden size={14} />
            <span>{note.text}</span>
          </S.RequestNote>
        ))}
        <S.Actions>
          {view.answer && (
            <S.Button
              aria-label={`${view.answer.text}: ${view.title}`}
              disabled={locked || view.answer.blocked}
              onClick={() => act(view.answer!.action, {...data, ...view.answer!.data})}
            >
              {view.answer.text}
            </S.Button>
          )}
          {view.confirm && (
            <S.Button
              aria-label={`Agree to ${count(view.fee)} TNB: ${view.title}`}
              disabled={locked}
              onClick={() => act('confirm_fee', data)}
            >
              Agree to {count(view.fee)} TNB
            </S.Button>
          )}
          {view.refuse && (
            <S.Button
              $secondary
              aria-label={`${view.refuse.text}: ${view.title}`}
              disabled={locked}
              onClick={() => act(view.refuse!.action, {application_id: application.id})}
            >
              {view.refuse.text}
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
          <h2>Membership requests</h2>
        </div>
        {!!applications.length && <S.Badge $tone="gold">{count(applications.length)} open</S.Badge>}
      </S.PanelTitle>
      {applications.length ? (
        <S.Requests>{sortRequests(state, applications).map(renderRequest)}</S.Requests>
      ) : (
        <S.Muted style={{marginBottom: 0}}>{empty}</S.Muted>
      )}
    </S.Card>
  );
};

export default Requests;
