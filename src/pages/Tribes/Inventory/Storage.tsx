import {AlertTriangle, Info, Soup, UserRound} from 'lucide-react';

import {Tribe} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, label as itemLabel, plural} from '../common';
import AnimatedNumber from '../components/AnimatedNumber';
import Flag from '../components/Flag';
import useBarTip, {BarPointer} from '../useBarTip';

import {daysText, fullness, PLACE_NAMES, StorePart, StoreSummary} from './model';
import * as S from './Styles';

const PART_LABELS = {available: 'available', listed: 'listed for sale', reserved: 'reserved for work'} as const;
// What each part of a meter means, for the tip shown over it
const PART_NOTES = {
  available: 'Free to use, move or sell',
  listed: 'Takes space until sold or cancelled',
  reserved: 'Takes space until queued work uses it',
} as const;
const PARTS: StorePart[] = ['available', 'listed', 'reserved'];
// The most kinds of goods a meter's tip lists
const TIP_GOODS = 5;

const meterText = (store: StoreSummary) =>
  `${count(store.used)} of ${count(store.capacity)} spaces used, ${count(store.free)} free`;

// The part of a meter that a point along it falls on, going by how much each part holds. Nothing past the last of
// them, where the store is free.
const partAt = (store: StoreSummary, share: number) => {
  let edge = 0;
  return PARTS.find((part) => {
    edge += store[part];
    return store[part] > 0 && share * store.capacity < edge;
  });
};

// How full a pack, warehouse or silo is, split into goods free to use, goods in sell listings and goods set aside
// for work. Each part keeps its place's color, and the parts that hold nothing are left out. Pointing at a part says
// what it is and which goods are in it. On the Inventory page the meter lies on the dark frame of its place.
export const StorageMeter = ({label, onDark, store}: {label: string; onDark?: boolean; store: StoreSummary}) => {
  const tip = useBarTip();
  const full = fullness(store) === 'full';
  const parts = PARTS.filter((part) => store[part] > 0);

  // The part under the pointer decides. The thin gaps between parts belong to no part, so there the pointer's place
  // along the meter does.
  const renderTip = (pointer: BarPointer) => {
    const part = PARTS.find((entry) => entry === pointer.part) ?? partAt(store, pointer.share);
    if (!part)
      return (
        <>
          <S.TipTitle>
            <S.Swatch $onDark={onDark} $part="free" $place={store.place} />
            {count(store.free)} free
          </S.TipTitle>
          <S.TipLine>
            {count(store.used)} of {count(store.capacity)} spaces used
          </S.TipLine>
        </>
      );
    const goods = store.contents[part];
    return (
      <>
        <S.TipTitle>
          <S.Swatch $full={full} $onDark={onDark} $part={part} $place={store.place} />
          {count(store[part])} {PART_LABELS[part]}
        </S.TipTitle>
        <S.TipLine>{PART_NOTES[part]}</S.TipLine>
        {goods.length > 0 && (
          <S.TipList>
            {goods.slice(0, TIP_GOODS).map(([item, amount]) => (
              <li key={item}>
                <ItemIcon item={item} size={16} />
                {itemLabel(item)}
                <b>{count(amount)}</b>
              </li>
            ))}
            {goods.length > TIP_GOODS && <li>and {plural(goods.length - TIP_GOODS, 'more kind')}</li>}
          </S.TipList>
        )}
      </>
    );
  };

  return (
    <S.Meter
      $onDark={onDark}
      {...tip.bar}
      aria-label={label}
      aria-valuemax={store.capacity}
      aria-valuemin={0}
      aria-valuenow={Math.min(store.used, store.capacity)}
      aria-valuetext={meterText(store)}
      role="meter"
    >
      {parts.map((part) => (
        <S.MeterPart
          $full={full}
          $onDark={onDark}
          $part={part}
          $place={store.place}
          data-part={part}
          key={part}
          style={{width: `${store.capacity > 0 ? Math.min(100, (store[part] / store.capacity) * 100) : 100}%`}}
        />
      ))}
      {tip.renderTip(renderTip)}
    </S.Meter>
  );
};

const PlaceNote = ({days, store, tribe}: {days: number | null; store: StoreSummary; tribe?: Tribe}) => {
  const level = fullness(store);
  if (store.place === 'silo' && tribe?.hungry)
    return (
      <S.PlaceNote $tone="alert">
        <AlertTriangle aria-hidden size={14} />
        No meals left. Gathering anything but wheat and fish runs at half speed until the silo holds bread or smoked
        fish.
      </S.PlaceNote>
    );
  if (level === 'full')
    return (
      <S.PlaceNote $tone="alert">
        <AlertTriangle aria-hidden size={14} />
        {store.place === 'pack'
          ? 'Full. Work that delivers here loses whatever does not fit.'
          : 'Full. Work that delivers here puts what does not fit in the worker’s own pack, and loses it only if that is full too.'}
      </S.PlaceNote>
    );
  if (store.place === 'silo' && tribe && days !== null)
    return (
      <S.PlaceNote>
        <Soup aria-hidden size={14} />
        {plural(tribe.food ?? 0, 'meal')} feed {plural(tribe.members.length, 'citizen')} for {daysText(days)}.
      </S.PlaceNote>
    );
  return (
    <S.PlaceNote>
      <Info aria-hidden size={14} />
      {store.place === 'pack'
        ? 'Stays with you if you change countries.'
        : 'Each warehouse level adds 500 spaces. Meals and raw food go to the silo.'}
    </S.PlaceNote>
  );
};

// What fills a place, and what the player should know about it right now
export const PlaceFoot = ({days, store, tribe}: {days: number | null; store: StoreSummary; tribe?: Tribe}) => {
  const level = fullness(store);
  const name = PLACE_NAMES[store.place];
  return (
    <S.PlaceFoot $place={store.place}>
      <S.PlaceLegend>
        <S.Legend aria-label={store.place === 'pack' ? 'What fills your pack' : `What fills the ${name.toLowerCase()}`}>
          {(['available', 'listed', 'reserved'] as const)
            .filter((part) => part === 'available' || store[part] > 0)
            .map((part) => (
              <li key={part}>
                <S.Swatch $full={level === 'full'} $onDark $part={part} $place={store.place} aria-hidden />
                <span>
                  <b>{count(store[part])}</b> {PART_LABELS[part]}
                </span>
              </li>
            ))}
        </S.Legend>
        {level !== 'ok' && <S.Level $level={level}>{level === 'full' ? 'Full' : 'Nearly full'}</S.Level>}
      </S.PlaceLegend>
      <PlaceNote days={days} store={store} tribe={tribe} />
    </S.PlaceFoot>
  );
};

// A place's name, whose it is and how much room it has left. On the pack it is drawn as the flap that closes it.
export const PlaceHead = ({id, store, tribe}: {id: string; store: StoreSummary; tribe?: Tribe}) => {
  const name = PLACE_NAMES[store.place];
  return (
    <S.PlaceHead $flap={store.place === 'pack'}>
      <S.PlaceBadge>
        <ItemIcon item={store.place} size={34} />
      </S.PlaceBadge>
      <div>
        <h3 id={id}>{name}</h3>
        <S.PlaceOwner>
          {store.place === 'pack' || !tribe ? (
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
        </S.PlaceOwner>
      </div>
      <S.PlaceRoom>
        <strong>
          <AnimatedNumber value={store.free} />
        </strong>{' '}
        free
        <small>
          {count(store.used)} of {count(store.capacity)} used
        </small>
      </S.PlaceRoom>
      <StorageMeter label={`${name} space`} onDark store={store} />
      {store.place === 'pack' && <S.Buckle aria-hidden />}
    </S.PlaceHead>
  );
};
