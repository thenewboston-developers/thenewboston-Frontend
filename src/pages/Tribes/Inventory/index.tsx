import {useMemo, useState} from 'react';

import {TribesPanelProps} from 'types/tribes';

import EmptyState from '../components/EmptyState';

import Coins from './Coins';
import {closedReason, firstSelection, goods, mealDays, Selection, Side, Stack, storeSummaries} from './model';
import Stores from './Stores';
import * as S from './Styles';
import Transfer from './Transfer';

// What the player and their country hold, drawn as the places that hold it: the player's leather pack beside the
// country's warehouse and food store. Goods move between them on the stacks themselves. Under them are the form that
// sends goods to a fellow citizen or another country, and the player's wallet beside the country's treasury.
const Inventory = ({act, busy, canPlay, go, now, state, tribe}: TribesPanelProps) => {
  const [request, setRequest] = useState<{from: Side; id: number} | null>(null);
  const [selection, setSelection] = useState<Selection>(() => firstSelection(goods(state, tribe)));
  const closed = closedReason(state, tribe, canPlay, now);
  const days = tribe ? mealDays(state, tribe) : null;
  const list = useMemo(() => goods(state, tribe), [state, tribe]);
  const stores = useMemo(() => storeSummaries(state, tribe), [state, tribe]);

  // A stack hands itself to the form that sends goods to a fellow citizen or another country
  const handleSend = (stack: Stack) => {
    setSelection({from: stack.side, item: stack.item});
    setRequest((value) => ({from: stack.side, id: (value?.id ?? 0) + 1}));
  };

  if (!state.viewer)
    return (
      <S.Card>
        <EmptyState scene="camp" title="Sign in to see your inventory">
          Your pack, your country&apos;s warehouse and food store, and your TNB appear here once you sign in.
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
        onFind={go ? () => go('rosters') : undefined}
        onMap={go ? (plotId) => go(`world?plot=${plotId}`) : undefined}
        onMarket={go ? () => go('market') : undefined}
        onSend={handleSend}
        state={state}
        stores={stores}
        tribe={tribe}
      />
      <S.Lower>
        <Transfer
          act={act}
          busy={busy}
          closed={closed}
          goods={list}
          onSelect={setSelection}
          request={request}
          selection={selection}
          state={state}
          tribe={tribe}
        />
        <Coins act={act} busy={busy} closed={closed} go={go} state={state} tribe={tribe} />
      </S.Lower>
    </S.Inventory>
  );
};

export default Inventory;
