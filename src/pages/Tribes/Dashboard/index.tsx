import {ArrowRight, Home, Wheat} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import Activity from '../Activity';
import {count} from '../common';
import {Capacity} from '../Inventory';
import Messages from '../Messages';
import {ElectionCallout} from '../Rosters/ElectionCard';
import * as S from '../Styles';
import {WorkerQueue} from '../Workers';
import WorldMap from '../WorldMap';

const Dashboard = (props: TribesPanelProps) => {
  const {go, now, state, tribe} = props;
  return (
    <S.Stack>
      {tribe ? (
        <>
          <ElectionCallout country={tribe} go={go} now={now} state={state} />
          <S.Card $dark>
            <S.Eyebrow $light>{tribe.name}</S.Eyebrow>
            <h2>Feed your citizens. Build your country.</h2>
            <S.Muted $dark>
              Autonomous buildings make goods while you are away. Keep their stores collected, your silo supplied and
              enough shelter for the next citizen.
            </S.Muted>
            <S.Actions>
              <S.Button $variant="accent" onClick={() => go?.('world')}>
                Manage buildings <ArrowRight size={16} />
              </S.Button>
              <S.Button $secondary onClick={() => go?.('rosters')}>
                Country and elections
              </S.Button>
            </S.Actions>
          </S.Card>
          <S.Stats>
            <S.Stat>
              <S.StatIcon>
                <Home size={24} />
              </S.StatIcon>
              <div>
                <span>Sheltered citizens</span>
                <strong>
                  {tribe.members.length} / {tribe.shelter}
                </strong>
              </div>
            </S.Stat>
            <S.Stat>
              <S.StatIcon $tone={tribe.hungry ? 'ember' : 'gold'}>
                <Wheat size={24} />
              </S.StatIcon>
              <div>
                <span>{tribe.hungry ? 'Country is hungry' : 'Food in silo'}</span>
                <strong>{count(tribe.food)}</strong>
              </div>
            </S.Stat>
            <S.Stat>
              <div>
                <span>Food needed each day</span>
                <strong>{count(tribe.members.length * state.catalog.food_per_member_day)}</strong>
              </div>
            </S.Stat>
          </S.Stats>
          {tribe.hungry && (
            <S.Banner $tone="gold">
              Hand gathering and autonomous harvesting are halved while hungry, except wheat and fish. Craft bread or
              smoked fish and deliver it to the silo to recover.
            </S.Banner>
          )}
          <S.Card>
            <S.Cards $min={220}>
              <Capacity capacity={tribe.storage?.materials} name="Warehouse" />
              <Capacity capacity={tribe.storage?.food} name="Silo" />
              <Capacity capacity={state.viewer?.storage} name="Your pack" />
            </S.Cards>
          </S.Card>
          <WorkerQueue {...props} />
        </>
      ) : (
        <S.Card>
          <h2>Join a country</h2>
          <S.Muted>
            Explore the world and apply to a country with shelter. Your existing personal market listings remain active.
          </S.Muted>
          <S.Button onClick={() => go?.('rosters')}>View countries</S.Button>
        </S.Card>
      )}
      <S.Card>
        <h2>The world</h2>
        <WorldMap compact onSelect={(id) => go?.(`world?plot=${id}`)} state={state} tribe={tribe} />
      </S.Card>
      {tribe && (
        <>
          <Messages {...props} />
          <Activity now={now} state={state} />
        </>
      )}
    </S.Stack>
  );
};
export default Dashboard;
