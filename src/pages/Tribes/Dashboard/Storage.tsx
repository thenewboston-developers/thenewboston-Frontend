import {useId} from 'react';
import {ArrowRight, Package, UserRound} from 'lucide-react';

import {Tribe, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, siteLink} from '../common';
import AnimatedNumber from '../components/AnimatedNumber';
import Flag from '../components/Flag';
import {fullness, PLACE_NAMES, storeLevel, storeSummaries, StoreSummary} from '../Inventory/model';
import {StorageMeter} from '../Inventory/Storage';

import * as S from './Styles';

// One storage place at a glance, with the way to it: a country store is opened on the map, where it stands, and the
// pack on the Inventory page. A country store also says its level, since its level is where all of its room comes
// from.
const Store = ({
  go,
  state,
  store,
  tribe,
}: {
  go?: (section: string) => void;
  state: TribesState;
  store: StoreSummary;
  tribe: Tribe;
}) => {
  const id = useId();
  const level = fullness(store);
  const name = PLACE_NAMES[store.place];
  const reached = store.place === 'pack' ? null : storeLevel(state, tribe, store.place);
  const section = store.place === 'pack' ? 'inventory' : siteLink(tribe, store.place);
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
                {tribe.name} · shared{reached && ` · level ${reached.level}`}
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
      {go && (
        <S.StoreAction>
          <S.Button $secondary $size="small" onClick={() => go(section)} type="button">
            {store.place === 'pack' ? 'Open inventory' : `Open the ${name.toLowerCase()}`} <ArrowRight size={14} />
          </S.Button>
        </S.StoreAction>
      )}
    </S.Store>
  );
};

// How much room is left in the country's warehouse and food store and in the player's own pack
const Storage = ({go, state, tribe}: {go?: (section: string) => void; state: TribesState; tribe: Tribe}) => {
  const summaries = storeSummaries(state, tribe);
  const stores = [summaries.warehouse, summaries.food_store, summaries.pack].filter(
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
            A full pack stops your gathering. A full warehouse or food store takes nothing more from buildings or packs.
            Goods listed for sale or set aside for work still take space.
          </S.Muted>
        </div>
      </S.StorageHead>
      <S.StoreStrip>
        {stores.map((store) => (
          <Store go={go} key={store.place} state={state} store={store} tribe={tribe} />
        ))}
      </S.StoreStrip>
    </S.Card>
  );
};

export default Storage;
