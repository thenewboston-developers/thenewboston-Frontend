// The way from the Inventory page to the country's own buildings. Goods and TNB move at the building that keeps them:
// the warehouse, the food store, the treasury and the shipping depot all stand on the map, and each opens there. So
// does the marketplace, where goods are bought and sold. This card says what each one is for and how it stands, and
// its buttons open them.

import {useId} from 'react';
import {ArrowRight, Lock, MapPin} from 'lucide-react';

import {Tribe, TribesSiteName} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, label} from '../common';

import {daysText, fullness, Place, StoreSummary} from './model';
import * as S from './Styles';

const NOTES: Record<string, string> = {
  food_store: 'Wheat, fish and meals',
  marketplace: 'Buys and sells goods for TNB',
  shipping_depot: 'Sends goods to another country',
  treasury: 'The TNB every citizen shares',
  warehouse: 'Materials and tools',
};

const ORDER: TribesSiteName[] = ['warehouse', 'food_store', 'treasury', 'shipping_depot', 'marketplace'];

const Town = ({
  days,
  onFind,
  onOpen,
  stores,
  tribe,
}: {
  // How long the meals in the food store last
  days: number | null;
  onFind?: () => void;
  onOpen?: (name: TribesSiteName) => void;
  stores: Record<Place, StoreSummary | null>;
  tribe?: Tribe;
}) => {
  const id = useId();

  if (!tribe)
    return (
      <S.Town aria-labelledby={id}>
        <S.TownLocked>
          <Lock aria-hidden size={22} />
          <h3 id={id}>Warehouse, food store and treasury</h3>
          <p>Join a country to store materials and food with its citizens and draw on its treasury.</p>
          {onFind && (
            <S.Button $secondary $size="small" onClick={onFind} type="button">
              Find a country
            </S.Button>
          )}
        </S.TownLocked>
      </S.Town>
    );

  // How a building stands right now, after what it is for
  const standing = (name: TribesSiteName) => {
    const store = name === 'warehouse' || name === 'food_store' ? stores[name] : null;
    if (store) {
      const room = `${count(store.free)} of ${count(store.capacity)} spaces free`;
      if (name !== 'food_store') return room;
      if (tribe.hungry) return `${room} · no meals left`;
      return days === null ? room : `${room} · meals for ${daysText(days)}`;
    }
    return name === 'treasury' ? `${count(tribe.treasury)} TNB` : null;
  };

  // A full store takes nothing more, and a nearly full one soon will not
  const levelOf = (name: TribesSiteName) => {
    const store = name === 'warehouse' || name === 'food_store' ? stores[name] : null;
    return store ? fullness(store) : 'ok';
  };

  const places = ORDER.filter((name) => tribe.sites?.[name]);

  return (
    <S.Town aria-labelledby={id}>
      <S.Eyebrow>
        <MapPin aria-hidden size={14} /> On the map
      </S.Eyebrow>
      <h3 id={id}>Your country&apos;s buildings</h3>
      <S.Muted>
        Goods and TNB move in and out at the building that keeps them. Each stands on the map: open it from here, or
        click it there.
      </S.Muted>
      <S.TownList>
        {places.map((name) => {
          const level = levelOf(name);
          const now = standing(name);
          return (
            <li key={name}>
              <ItemIcon item={name} size={38} />
              <S.TownText>
                <strong>
                  {label(name)}
                  {level !== 'ok' && <S.Level $level={level}>{level === 'full' ? 'Full' : 'Nearly full'}</S.Level>}
                </strong>
                <span>
                  {NOTES[name]}
                  {now && ` · ${now}`}
                </span>
              </S.TownText>
              {onOpen && (
                <S.Button $secondary $size="small" onClick={() => onOpen(name)} type="button">
                  Open the {label(name).toLowerCase()} <ArrowRight aria-hidden size={14} />
                </S.Button>
              )}
            </li>
          );
        })}
      </S.TownList>
    </S.Town>
  );
};

export default Town;
