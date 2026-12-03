import {ArrowRight} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import Activity from '../Activity';
import EmptyState from '../components/EmptyState';
import Messages from '../Messages';
import {ElectionCallout} from '../Rosters/ElectionCard';
import {palette} from '../theme';
import {WorkerQueue} from '../Workers';

import {briefing} from './model';
import Storage from './Storage';
import * as S from './Styles';
import Vitals from './Vitals';

const Dashboard = (props: TribesPanelProps) => {
  const {canPlay, go, now, state, tribe} = props;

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

  const brief = briefing(state, tribe, now, canPlay);
  const urgent = brief.signal === 'alert';
  // The second button is the standing way to the country page, unless the first already leads there
  const second =
    brief.action.section === 'rosters'
      ? {section: 'world', text: 'Manage buildings'}
      : {section: 'rosters', text: 'Country and elections'};

  return (
    <S.Overview>
      <ElectionCallout country={tribe} go={go} now={now} state={state} />
      <S.Card $dark>
        <S.Eyebrow $light>
          {brief.signal !== 'plain' && <S.Live $color={urgent ? palette.ember : undefined} aria-hidden />}
          {tribe.name}
          {brief.signal !== 'plain' && ` · ${urgent ? 'Needs attention' : 'Next step'}`}
        </S.Eyebrow>
        <h2>{brief.headline}</h2>
        <S.BriefingText $dark>{brief.text}</S.BriefingText>
        <S.Actions>
          <S.Button $variant="accent" onClick={() => go?.(brief.action.section)}>
            {brief.action.text} <ArrowRight size={16} />
          </S.Button>
          <S.Button $secondary onClick={() => go?.(second.section)}>
            {second.text}
          </S.Button>
        </S.Actions>
      </S.Card>
      <Vitals go={go} now={now} state={state} tribe={tribe} />
      <Storage go={go} state={state} tribe={tribe} />
      <WorkerQueue {...props} overview />
      <Messages {...props} />
      <Activity now={now} state={state} />
    </S.Overview>
  );
};

export default Dashboard;
