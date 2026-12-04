import {ArrowRight} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import Activity from '../Activity';
import EmptyState from '../components/EmptyState';
import Messages from '../Messages';
import {ElectionCallout} from '../Rosters/ElectionCard';
import {WorkerQueue} from '../Workers';

import Briefing from './Briefing';
import Storage from './Storage';
import * as S from './Styles';
import Vitals from './Vitals';

const Dashboard = (props: TribesPanelProps) => {
  const {go, now, state, tribe} = props;

  if (!tribe)
    return (
      <S.Overview>
        <S.Card>
          <EmptyState scene="banners" title="Join a country">
            Every country shares its land, storage and treasury among its citizens. Apply to one with a free bed, or
            look over the map first. Your existing personal market listings remain active.
          </EmptyState>
          <S.Actions style={{justifyContent: 'center', marginTop: 16}}>
            <S.Button onClick={() => go?.('rosters')}>
              View countries <ArrowRight size={16} />
            </S.Button>
            <S.Button $secondary onClick={() => go?.('world')}>
              Explore the world map
            </S.Button>
          </S.Actions>
        </S.Card>
      </S.Overview>
    );

  return (
    <S.Overview>
      <ElectionCallout country={tribe} go={go} now={now} state={state} />
      <Briefing {...props} />
      <Vitals go={go} now={now} state={state} tribe={tribe} />
      <Storage go={go} state={state} tribe={tribe} />
      <WorkerQueue {...props} overview />
      <Messages {...props} />
      <Activity now={now} state={state} />
    </S.Overview>
  );
};

export default Dashboard;
