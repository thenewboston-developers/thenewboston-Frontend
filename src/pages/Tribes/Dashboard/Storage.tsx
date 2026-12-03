import {useId} from 'react';
import {ArrowRight, Package, UserRound} from 'lucide-react';

import {Tribe, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count} from '../common';
import AnimatedNumber from '../components/AnimatedNumber';
import Flag from '../components/Flag';
import {fullness, PLACE_NAMES, storeSummaries, StoreSummary} from '../Inventory/model';
import {StorageMeter} from '../Inventory/Storage';

import * as S from './Styles';

// One storage place at a glance. It is drawn like its tile on the Inventory page, which adds what fills it.
const Store = ({store, tribe}: {store: StoreSummary; tribe: Tribe}) => {
  const id = useId();
  const level = fullness(store);
  const name = PLACE_NAMES[store.place];
  return (
    <S.Store $place={store.place} aria-labelledby={id}>
      <S.StoreHead>
        <S.StoreIcon $place={store.place}>
          <ItemIcon item={store.place} size={32} />
        </S.StoreIcon>
        <div>
          <S.StoreName>
            <h3 id={id}>{name}</h3>
            {level !== 'ok' && <S.Level $level={level}>{level === 'full' ? 'Full' : 'Nearly full'}</S.Level>}
          </S.StoreName>
          <S.Owner $place={store.place}>
            {store.place === 'pack' ? (
              <>
                <UserRound aria-hidden size={12} />
                Yours alone
              </>
            ) : (
              <>
                <Flag code={tribe.country_code} decorative size={16} />
                {tribe.name} · shared
              </>
            )}
          </S.Owner>
        </div>
      </S.StoreHead>
      <S.StoreCount>
        <span>
          <strong>
            <AnimatedNumber value={store.free} />
          </strong>{' '}
          free
        </span>
        <span>
          {count(store.used)} of {count(store.capacity)} used
        </span>
      </S.StoreCount>
      <StorageMeter label={`${name} space`} store={store} />
    </S.Store>
  );
};

// How much room is left in the country's warehouse and silo and in the player's own pack
const Storage = ({go, state, tribe}: {go?: (section: string) => void; state: TribesState; tribe: Tribe}) => {
  const summaries = storeSummaries(state, tribe);
  const stores = [summaries.warehouse, summaries.silo, summaries.pack].filter(
    (store): store is StoreSummary => !!store,
  );
  if (!stores.length) return null;
  return (
    <S.Card>
      <S.StorageHead>
        <div>
          <S.Eyebrow>
            <Package size={14} /> Storage
          </S.Eyebrow>
          <h2>Room for goods</h2>
          <S.Muted>
            Work that finishes with nowhere to put its goods loses them. Goods listed for sale or set aside for work
            still take space.
          </S.Muted>
        </div>
        {go && (
          <S.Button $secondary $size="small" onClick={() => go('inventory')} type="button">
            Open inventory <ArrowRight size={14} />
          </S.Button>
        )}
      </S.StorageHead>
      <S.StoreStrip>
        {stores.map((store) => (
          <Store key={store.place} store={store} tribe={tribe} />
        ))}
      </S.StoreStrip>
    </S.Card>
  );
};

export default Storage;
