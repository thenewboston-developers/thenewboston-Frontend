import {useMemo} from 'react';

import {TribesPanelProps} from 'types/tribes';

import {marketLink, siteLink} from '../common';
import EmptyState from '../components/EmptyState';

import {closedReason, goods, mealDays, storeSummaries} from './model';
import Stores from './Stores';
import * as S from './Styles';

// What the player carries, drawn as the leather pack that holds it. The country's warehouse, food store, treasury and
// shipping depot are buildings on the map, and goods and TNB move in and out at them: the page says how each one
// stands and opens it there, and a stack in the pack leads to the building that takes it.
const Inventory = ({act, busy, canPlay, go, now, state, tribe}: TribesPanelProps) => {
  const closed = closedReason(state, tribe, canPlay, now);
  const days = tribe ? mealDays(state, tribe) : null;
  const list = useMemo(() => goods(state, tribe), [state, tribe]);
  const stores = useMemo(() => storeSummaries(state, tribe), [state, tribe]);

  if (!state.viewer)
    return (
      <S.Card>
        <EmptyState scene="camp" title="Sign in to see your pack">
          Your pack appears here once you sign in, with the way to your country&apos;s warehouse, food store and
          treasury.
        </EmptyState>
      </S.Card>
    );

  return (
    <S.Inventory>
      <Stores
        act={act}
        busy={busy}
        closed={closed}
        days={days}
        goods={list}
        onCraft={go ? (item) => go(`work?craft=${item}`) : undefined}
        onFind={go ? () => go('rosters') : undefined}
        onMarket={go ? () => go(marketLink(state, tribe)) : undefined}
        onOpen={go ? (name, query) => go(siteLink(tribe, name, query)) : undefined}
        only="pack"
        state={state}
        stores={stores}
        tribe={tribe}
      />
    </S.Inventory>
  );
};

export default Inventory;
