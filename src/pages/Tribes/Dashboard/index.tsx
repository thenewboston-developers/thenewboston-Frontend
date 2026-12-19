import {ArrowRight} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import Activity from '../Activity';
import CareerNow from '../Career/CareerNow';
import Flights from '../Combat/Flights';
import {marketLink} from '../common';
import EmptyState from '../components/EmptyState';
import {Standings} from '../History';
import Messages from '../Messages';
import {ElectionCallout} from '../Rosters/ElectionCard';
import {invitationView, membershipOpen, pendingInvitations} from '../Rosters/membership';
import {OverthrowCallout} from '../Rosters/OverthrowCard';
import {WorkerQueue} from '../Workers';

import Briefing from './Briefing';
import Storage from './Storage';
import * as S from './Styles';
import Vitals from './Vitals';

const Dashboard = (props: TribesPanelProps) => {
  const {canPlay, go, now, state, tribe} = props;

  if (!tribe) {
    const open = membershipOpen(state, now);
    const request = pendingInvitations(state).find((entry) => entry.user_id === state.viewer?.id);
    const view = request && open ? invitationView(state, request) : null;
    const text = view
      ? `${view.detail}. Accept the invitation on the Countries page or choose any other country for free.`
      : 'Choose a country for free and vote in any open election there.';
    return (
      <S.Overview>
        <S.Card>
          <EmptyState scene="banners" title={open ? (view?.title ?? 'Join a country') : 'Tournament ended'}>
            {open ? text : 'View the countries and explore the world map.'}
          </EmptyState>
          <S.Actions style={{justifyContent: 'center', marginTop: 16}}>
            <S.Button onClick={() => go?.('rosters')}>
              {view ? 'Answer the invitation' : 'View countries'} <ArrowRight size={16} />
            </S.Button>
            <S.Button $secondary onClick={() => go?.('world')}>
              Explore the world map
            </S.Button>
            {/* Every marketplace opens the same market, and nobody needs a country to walk into one */}
            <S.Button $secondary onClick={() => go?.(marketLink(state, tribe))}>
              Visit a marketplace
            </S.Button>
          </S.Actions>
        </S.Card>
      </S.Overview>
    );
  }

  return (
    <S.Overview>
      <ElectionCallout country={tribe} go={go} now={now} state={state} />
      <OverthrowCallout country={tribe} go={go} now={now} state={state} />
      <Briefing {...props} />
      <Flights go={go} now={now} state={state} tribe={tribe} />
      <Standings go={go} state={state} tribe={tribe} />
      <CareerNow state={state} />
      <Vitals
        canPlay={canPlay && state.viewer?.has_asset_access !== false}
        go={go}
        now={now}
        state={state}
        tribe={tribe}
      />
      <Storage go={go} state={state} tribe={tribe} />
      <WorkerQueue {...props} overview />
      <Messages {...props} />
      <Activity now={now} state={state} />
    </S.Overview>
  );
};

export default Dashboard;
