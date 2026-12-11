// One of the country's two stores with the player's pack beside it, where the map opens the warehouse or the food
// store. Goods move between the pack and that store on the stacks themselves, and the store says its level and
// collects what waits in the buildings that feed it. Goods leave for another country from the shipping depot, so a
// stack here leads there.

import {useMemo} from 'react';

import {TribesPanelProps, TribesStore} from 'types/tribes';

import {marketLink, siteLink} from '../common';

import {closedReason, goods, mealDays, storeSummaries} from './model';
import Stores from './Stores';
import * as S from './Styles';

const StorePanel = ({act, busy, canPlay, go, now, state, store, tribe}: TribesPanelProps & {store: TribesStore}) => {
  const list = useMemo(() => goods(state, tribe), [state, tribe]);
  const stores = useMemo(() => storeSummaries(state, tribe), [state, tribe]);

  if (!state.viewer || !tribe) return null;

  // The stage lays itself out by the width of this container, as it does on the inventory page
  return (
    <S.Inventory>
      <Stores
        act={act}
        busy={busy}
        closed={closedReason(state, tribe, canPlay, now)}
        days={mealDays(state, tribe)}
        goods={list}
        onCraft={go ? (item) => go(`work?craft=${item}`) : undefined}
        onMarket={go ? () => go(marketLink(state, tribe)) : undefined}
        onOpen={go ? (name, query) => go(siteLink(tribe, name, query)) : undefined}
        only={store}
        screen="world"
        state={state}
        stores={stores}
        tribe={tribe}
      />
    </S.Inventory>
  );
};

export default StorePanel;
