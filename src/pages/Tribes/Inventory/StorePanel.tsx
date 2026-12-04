// One of the country's two stores with the player's pack beside it, for showing outside the Inventory page: the map
// opens it when the warehouse or the food store is clicked. It is the same stage the Inventory page shows, with the
// same stacks, move panel, level line and collect button, kept to the pack and that one store. Sending goods to
// someone else stays on the Inventory page, so a stack here does not offer it.

import {useMemo} from 'react';

import {TribesPanelProps, TribesStore} from 'types/tribes';

import {closedReason, goods, mealDays, storeSummaries} from './model';
import Stores from './Stores';
import * as S from './Styles';

const StorePanel = ({act, busy, canPlay, go, now, state, store, tribe}: TribesPanelProps & {store: TribesStore}) => {
  const list = useMemo(() => goods(state, tribe), [state, tribe]);
  const stores = useMemo(() => storeSummaries(state, tribe), [state, tribe]);

  if (!state.viewer || !tribe) return null;

  // The stage lays itself out by the width of this container, as it does on the Inventory page
  return (
    <S.Inventory>
      <Stores
        act={act}
        busy={busy}
        closed={closedReason(state, tribe, canPlay, now)}
        days={mealDays(state, tribe)}
        goods={list}
        onMarket={go ? () => go('market') : undefined}
        only={store}
        state={state}
        stores={stores}
        tribe={tribe}
      />
    </S.Inventory>
  );
};

export default StorePanel;
