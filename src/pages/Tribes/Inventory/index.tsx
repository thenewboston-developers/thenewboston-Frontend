import {useMemo} from 'react';

import {TribesPanelProps} from 'types/tribes';

import {marketLink, siteLink} from '../common';
import EmptyState from '../components/EmptyState';

import {closedReason, goods, mealDays, storeSummaries} from './model';
import Stores from './Stores';
import * as S from './Styles';

// All personal and country goods together, with transfers between the pack and both stores. The building links
// still open the treasury, shipping depot and other country facilities on the map.
const Inventory = ({act, busy, canPlay, go, now, state, tribe}: TribesPanelProps) => {
  const closed = closedReason(state, tribe, canPlay, now);
  const days = tribe ? mealDays(state, tribe) : null;
  const list = useMemo(() => goods(state, tribe), [state, tribe]);
  const stores = useMemo(() => storeSummaries(state, tribe), [state, tribe]);

  if (!state.viewer)
    return (
      <S.Card>
        <EmptyState scene="camp" title="Sign in to see your inventory">
          Your pack, your country&apos;s warehouse and its food store appear here once you sign in.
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
        only="all"
        state={state}
        stores={stores}
        tribe={tribe}
      />
    </S.Inventory>
  );
};

export default Inventory;
