import {useMemo, useState} from 'react';
import {Lock, Package} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import EmptyState from '../components/EmptyState';
import Flag from '../components/Flag';

import Coins from './Coins';
import Goods from './Goods';
import {closedReason, firstSelection, goods, mealDays, Selection, Side, storeSummaries} from './model';
import {NoCountry, StoreTile} from './Storage';
import * as S from './Styles';
import Transfer from './Transfer';

export {Capacity} from './Storage';

// What the player and their country hold, how much room is left, and the forms that move goods and TNB. The player's
// own places (pack, wallet) are drawn in leather, the country's (warehouse, silo, treasury) in slate and wheat.
const Inventory = ({act, busy, canPlay, go, now, state, tribe}: TribesPanelProps) => {
  const [request, setRequest] = useState<{from: Side; id: number} | null>(null);
  const [selection, setSelection] = useState<Selection>(() => firstSelection(goods(state, tribe)));
  const closed = closedReason(state, tribe, canPlay, now);
  const days = tribe ? mealDays(state, tribe) : null;
  const list = useMemo(() => goods(state, tribe), [state, tribe]);
  const stores = useMemo(() => storeSummaries(state, tribe), [state, tribe]);

  // A row of the goods list hands one of its goods to the move form
  const handleMove = (item: string, from: Side) => {
    setSelection({from, item});
    setRequest((value) => ({from, id: (value?.id ?? 0) + 1}));
  };

  if (!state.viewer)
    return (
      <S.Card>
        <EmptyState scene="camp" title="Sign in to see your inventory">
          Your pack, your country's warehouse and silo, and your TNB appear here once you sign in.
        </EmptyState>
      </S.Card>
    );

  return (
    <S.Inventory>
      <S.Card aria-labelledby="inventory-title">
        <S.Lead>
          <div>
            <S.Eyebrow>
              <Package aria-hidden size={14} /> Inventory
            </S.Eyebrow>
            <h2 id="inventory-title">{tribe ? "Your pack and your country's storage" : 'Your pack'}</h2>
            <S.Muted>
              {tribe ? (
                <>
                  Your pack is yours alone and stays with you if you change countries. The warehouse and silo belong to{' '}
                  <Flag code={tribe.country_code} decorative size={16} /> <strong>{tribe.name}</strong>, and every
                  member can use them. Goods listed for sale or set aside for work still take space. TNB never does.
                </>
              ) : (
                'Your pack is yours alone. Join a country to share its warehouse, silo and treasury with its members.'
              )}
            </S.Muted>
          </div>
        </S.Lead>
        {closed && (
          <S.Closed>
            <Lock aria-hidden size={15} />
            {closed}
          </S.Closed>
        )}
        <S.Stores>
          {stores.pack && <StoreTile days={null} store={stores.pack} />}
          {tribe && stores.warehouse && <StoreTile days={days} store={stores.warehouse} tribe={tribe} />}
          {tribe && stores.silo && <StoreTile days={days} store={stores.silo} tribe={tribe} />}
          {!tribe && <NoCountry onFind={go ? () => go('rosters') : undefined} />}
        </S.Stores>
      </S.Card>
      <S.Layout>
        <Goods
          closed={closed}
          goods={list}
          onMarket={go ? () => go('market') : undefined}
          onMove={handleMove}
          state={state}
          tribe={tribe}
        />
        <S.Aside>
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
          <Coins act={act} busy={busy} closed={closed} state={state} tribe={tribe} />
        </S.Aside>
      </S.Layout>
    </S.Inventory>
  );
};

export default Inventory;
