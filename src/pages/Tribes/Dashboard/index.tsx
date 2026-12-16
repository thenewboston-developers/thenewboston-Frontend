import {ArrowRight} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import Activity from '../Activity';
import Flights from '../Combat/Flights';
import {marketLink} from '../common';
import EmptyState from '../components/EmptyState';
import {Standings} from '../History';
import Messages from '../Messages';
import {ElectionCallout} from '../Rosters/ElectionCard';
import {requestView} from '../Rosters/membership';
import {OverthrowCallout} from '../Rosters/OverthrowCard';
import {WorkerQueue} from '../Workers';

import Briefing from './Briefing';
import Storage from './Storage';
import * as S from './Styles';
import Vitals from './Vitals';

const Dashboard = (props: TribesPanelProps) => {
  const {canPlay, go, now, state, tribe} = props;

  if (!tribe) {
    // An invitation or an application of the viewer's own is the one thing to act on, so it takes the card's place
    const request = (state.applications ?? []).find(
      (entry) => entry.status === 'pending' && entry.user_id === state.viewer?.id,
    );
    const view = request ? requestView(state, request) : null;
    let open = 'View countries';
    let text =
      'Every country shares its land, warehouse, food store and treasury among its citizens. Apply to one with a free ' +
      'house, or ' +
      'look over the map first. Your existing personal market listings remain active.';
    if (view && request?.kind === 'invitation') {
      open = 'Answer the invitation';
      text = `${view.detail}. Accept or decline it on the Countries page. You become a citizen the moment you accept.`;
    } else if (view) {
      open = 'See your application';
      text = `${view.detail}. The country’s leader answers it. Until then you can cancel it on the Countries page.`;
    }
    return (
      <S.Overview>
        <S.Card>
          <EmptyState scene="banners" title={view?.title ?? 'Join a country'}>
            {text}
          </EmptyState>
          <S.Actions style={{justifyContent: 'center', marginTop: 16}}>
            <S.Button onClick={() => go?.('rosters')}>
              {open} <ArrowRight size={16} />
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
      <Vitals canPlay={canPlay} go={go} now={now} state={state} tribe={tribe} />
      <Storage go={go} state={state} tribe={tribe} />
      <WorkerQueue {...props} overview />
      <Messages {...props} />
      <Activity now={now} state={state} />
    </S.Overview>
  );
};

export default Dashboard;
