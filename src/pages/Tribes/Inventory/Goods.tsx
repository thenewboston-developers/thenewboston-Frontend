import {KeyboardEvent, useId, useRef, useState} from 'react';
import {Building2, ChevronDown, Factory, Hammer, Info, MapPin, Store, Tag} from 'lucide-react';

import {Tribe, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, ITEM_NOTES, label} from '../common';
import EmptyState from '../components/EmptyState';
import Flag from '../components/Flag';

import {
  Good,
  GoodKind,
  goodsName,
  holds,
  itemFacts,
  KIND_ORDER,
  KIND_TITLES,
  listText,
  Place,
  PLACE_NAMES,
  pluralName,
  purpose,
  Side,
} from './model';
import * as S from './Styles';
import {useDelta} from './useDelta';

const KIND_NOTES: Record<GoodKind, string> = {
  food: 'Kept in the silo, but not eaten',
  material: 'Crafted from raw resources',
  meal: 'What citizens eat',
  resource: 'Gathered from the land',
  tool: "Help only from a gatherer's own pack",
};

const possessive = (name: string) => (name.endsWith('s') ? `${name}'` : `${name}'s`);

// What a good is and what it is good for, in a sentence or two
const about = (state: TribesState, good: Good) => {
  const lines = ITEM_NOTES[good.item] ? [ITEM_NOTES[good.item]] : [];
  const facts = itemFacts(state.catalog, good.item);
  if (good.kind === 'meal')
    lines.push(
      `Citizens eat ${state.catalog.food_per_member_day} meals each a day from the silo. With none left, gathering anything but wheat and fish slows to half speed.`,
    );
  if (good.kind === 'food')
    lines.push(
      `Citizens cannot eat it raw. Make it into ${listText(facts.makes.map((entry) => pluralName(state.catalog, entry.item)))} first.`,
    );
  if (good.kind === 'tool') lines.push('A tool in the warehouse helps no one until a member takes it into their pack.');
  return lines;
};

// A count that briefly shows how much it just changed by, whether the player moved goods or work delivered them. Goods
// in sell listings and goods set aside for work are noted under it.
const Quantity = ({
  amount,
  listed,
  owner,
  place,
  reserved,
}: {
  amount: number | null;
  listed: number;
  owner: string;
  place: Place;
  reserved: number;
}) => {
  const delta = useDelta(amount ?? 0);
  if (amount === null)
    return (
      <S.Qty $place={place} $zero>
        <strong>
          <span className="sr-only">{owner}: </span>–
        </strong>
      </S.Qty>
    );
  return (
    <S.Qty $place={place} $zero={amount === 0}>
      <strong>
        <span className="sr-only">{owner}: </span>
        {count(amount)}
      </strong>
      {listed > 0 && (
        <small>
          <Tag aria-hidden size={10} />+{count(listed)}
          <span> listed</span>
        </small>
      )}
      {reserved > 0 && (
        <small>
          <Hammer aria-hidden size={10} />+{count(reserved)}
          <span> reserved</span>
        </small>
      )}
      {delta && (
        <S.Delta $gain={delta.amount > 0} aria-hidden key={delta.id}>
          {delta.amount > 0 ? '+' : '−'}
          {count(Math.abs(delta.amount))}
        </S.Delta>
      )}
    </S.Qty>
  );
};

const Details = ({
  closed,
  good,
  id,
  onMarket,
  onMove,
  state,
  tribe,
}: {
  closed: string | null;
  good: Good;
  id: string;
  onMarket?: () => void;
  onMove: (item: string, from: Side) => void;
  state: TribesState;
  tribe?: Tribe;
}) => {
  const facts = itemFacts(state.catalog, good.item);
  const held = [
    good.packListed > 0 && `${count(good.packListed)} in your sell listings`,
    good.countryListed > 0 && tribe && `${count(good.countryListed)} in ${possessive(tribe.name)} sell listings`,
    good.packReserved > 0 && `${count(good.packReserved)} set aside for your work`,
    good.countryReserved > 0 && tribe && `${count(good.countryReserved)} set aside for ${possessive(tribe.name)} work`,
  ].filter(Boolean) as string[];
  const lines = about(state, good);
  const name = label(good.item);
  const outside = [
    held.length > 0 && `Also ${listText(held)}.`,
    good.packListed + good.countryListed > 0 &&
      'Listed goods still take space and cannot move until they sell or the listing is cancelled in the Marketplace.',
    good.packReserved + good.countryReserved > 0 &&
      'Goods set aside for work still take space. The work uses them up as it runs, and cancelling it returns what is left.',
  ]
    .filter(Boolean)
    .join(' ');
  const storeName = PLACE_NAMES[good.store].toLowerCase();
  const uses = facts.makes.length > 0 || facts.buildings.amount > 0 || facts.arms.length > 0;

  let blocked: string | null = null;
  if (closed) blocked = closed;
  else if (!good.pack && !good.country)
    blocked = tribe
      ? `Neither your pack nor the ${storeName} has any ${goodsName(good.item)} free to move.`
      : `Your pack has no ${goodsName(good.item)} free to move.`;

  return (
    <S.Details aria-label={`${name} details`} id={id} role="region">
      {lines.length > 0 && (
        <S.About>
          {lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </S.About>
      )}
      {(facts.madeFrom || facts.gatheredOn.length > 0 || facts.producedBy.length > 0) && (
        <S.Facts>
          <b>{facts.madeFrom ? 'Each takes' : 'Comes from'}</b>
          {facts.madeFrom ? (
            <>
              {facts.madeFrom.inputs.map(([input, amount]) => (
                <S.Fact key={input}>
                  <ItemIcon item={input} size={18} />
                  {goodsName(input, amount)}
                </S.Fact>
              ))}
              {facts.madeFrom.facility && (
                <S.Fact>
                  <ItemIcon item={facts.madeFrom.facility} size={18} />
                  At a {label(facts.madeFrom.facility).toLowerCase()}
                </S.Fact>
              )}
            </>
          ) : (
            <>
              {facts.gatheredOn.map((terrain) => (
                <S.Fact key={terrain}>
                  <MapPin aria-hidden size={13} />
                  {label(terrain)} land
                </S.Fact>
              ))}
              {facts.producedBy.map((building) => (
                <S.Fact key={building}>
                  <Factory aria-hidden size={13} />
                  {label(building)}
                </S.Fact>
              ))}
            </>
          )}
        </S.Facts>
      )}
      {uses && (
        <S.Facts>
          <b>Used for</b>
          {facts.makes.map((entry) => (
            <S.Fact key={entry.item}>
              <ItemIcon item={entry.item} size={18} />
              {label(entry.item)} ({entry.amount} each)
            </S.Fact>
          ))}
          {facts.buildings.amount > 0 && (
            <S.Fact>
              <Building2 aria-hidden size={13} />
              {facts.buildings.every ? 'Every building' : 'Buildings'} ({facts.buildings.amount} each)
            </S.Fact>
          )}
          {facts.arms.map((weapon) => (
            <S.Fact key={weapon}>
              <ItemIcon item={weapon} size={18} />
              {label(weapon)} ({state.catalog.recipes[weapon]?.inputs[good.item] ?? 0} each)
            </S.Fact>
          ))}
        </S.Facts>
      )}
      {outside && (
        <S.About>
          <p>{outside}</p>
        </S.About>
      )}
      <S.Actions>
        <S.Button
          $secondary
          $size="small"
          disabled={!!closed || !good.pack}
          onClick={() => onMove(good.item, 'pack')}
          type="button"
        >
          <ItemIcon item="pack" size={18} />
          Move from my pack
        </S.Button>
        {tribe && (
          <S.Button
            $secondary
            $size="small"
            disabled={!!closed || !good.country}
            onClick={() => onMove(good.item, 'country')}
            type="button"
          >
            <ItemIcon item={good.store} size={18} />
            Move from the {storeName}
          </S.Button>
        )}
        {onMarket && (
          <S.Button $size="small" $variant="ghost" onClick={onMarket} type="button">
            <Store aria-hidden size={15} />
            Buy or sell in the Marketplace
          </S.Button>
        )}
      </S.Actions>
      {blocked && (
        <S.Reason>
          <Info aria-hidden size={14} />
          {blocked}
        </S.Reason>
      )}
    </S.Details>
  );
};

const GoodRow = ({
  closed,
  good,
  onMarket,
  onMove,
  onToggle,
  open,
  state,
  tribe,
}: {
  closed: string | null;
  good: Good;
  onMarket?: () => void;
  onMove: (item: string, from: Side) => void;
  onToggle: () => void;
  open: boolean;
  state: TribesState;
  tribe?: Tribe;
}) => {
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  // Escape closes the details from anywhere inside them and puts the player back on the row
  const handleKeyDown = (event: KeyboardEvent<HTMLLIElement>) => {
    if (event.key !== 'Escape' || !open) return;
    event.stopPropagation();
    onToggle();
    button.current?.focus();
  };

  return (
    <S.RowItem $empty={!holds(good)} onKeyDown={handleKeyDown}>
      <S.RowButton
        $open={open}
        aria-controls={open ? id : undefined}
        aria-expanded={open}
        onClick={onToggle}
        ref={button}
        type="button"
      >
        <S.ItemCell>
          <ItemIcon item={good.item} size={34} />
          <S.ItemText>
            <strong>{label(good.item)}</strong>
            <small>{purpose(state.catalog, good.item)}</small>
          </S.ItemText>
        </S.ItemCell>
        <Quantity
          amount={good.pack}
          listed={good.packListed}
          owner="In my pack"
          place="pack"
          reserved={good.packReserved}
        />
        <Quantity
          amount={tribe ? good.country : null}
          listed={good.countryListed}
          owner={`In the ${PLACE_NAMES[good.store].toLowerCase()}`}
          place={good.store}
          reserved={good.countryReserved}
        />
        <S.Chevron $open={open} aria-hidden>
          <ChevronDown size={18} />
        </S.Chevron>
      </S.RowButton>
      {open && (
        <Details closed={closed} good={good} id={id} onMarket={onMarket} onMove={onMove} state={state} tribe={tribe} />
      )}
    </S.RowItem>
  );
};

// Every good the player and their country hold, grouped by what it is, with the player's pack beside the country's
// warehouse or silo. Opening a row tells what the good is for and offers what can be done with it.
const Goods = ({
  closed,
  goods,
  onMarket,
  onMove,
  state,
  tribe,
}: {
  closed: string | null;
  goods: Good[];
  onMarket?: () => void;
  onMove: (item: string, from: Side) => void;
  state: TribesState;
  tribe?: Tribe;
}) => {
  const [open, setOpen] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const held = goods.filter((good) => holds(good));
  const missing = goods.length - held.length;
  const shown = showAll ? goods : held;

  const handleToggle = (item: string) => setOpen((value) => (value === item ? null : item));

  return (
    <S.Card aria-labelledby="inventory-goods">
      <S.LedgerHead>
        <div>
          <h2 id="inventory-goods">Goods</h2>
          <S.Muted>
            Counts are goods free to use or move. Goods in sell listings or set aside for work are noted under them.
          </S.Muted>
        </div>
      </S.LedgerHead>
      {!held.length && !showAll && (
        <EmptyState scene="camp" title="Nothing stored yet">
          {tribe
            ? `Gather or craft from Production, or buy in the Marketplace. Goods land in your pack or ${possessive(tribe.name)} storage.`
            : 'Gather or craft from Production, or buy in the Marketplace. Goods land in your pack.'}
        </EmptyState>
      )}
      {KIND_ORDER.map((kind) => {
        const rows = shown.filter((good) => good.kind === kind);
        if (!rows.length) return null;
        const {store} = rows[0];
        return (
          <S.Section aria-labelledby={`inventory-${kind}`} key={kind}>
            <S.SectionHead>
              <h3 id={`inventory-${kind}`}>
                <span>{KIND_TITLES[kind]}</span>
                <small>{KIND_NOTES[kind]}</small>
              </h3>
              <S.ColumnLabel $place="pack" aria-hidden>
                <ItemIcon item="pack" size={16} />
                <span>My pack</span>
              </S.ColumnLabel>
              <S.ColumnLabel $place={store} aria-hidden>
                {tribe && <Flag code={tribe.country_code} decorative size={16} />}
                <span>{PLACE_NAMES[store]}</span>
              </S.ColumnLabel>
              <span />
            </S.SectionHead>
            <S.Rows>
              {rows.map((good) => (
                <GoodRow
                  closed={closed}
                  good={good}
                  key={good.item}
                  onMarket={onMarket}
                  onMove={onMove}
                  onToggle={() => handleToggle(good.item)}
                  open={open === good.item}
                  state={state}
                  tribe={tribe}
                />
              ))}
            </S.Rows>
          </S.Section>
        );
      })}
      {missing > 0 && (
        <S.MoreToggle aria-pressed={showAll} onClick={() => setShowAll((value) => !value)} type="button">
          <ChevronDown aria-hidden size={16} style={{rotate: showAll ? '180deg' : '0deg'}} />
          {showAll ? 'Show only goods in storage' : `Show all ${goods.length} goods`}
        </S.MoreToggle>
      )}
    </S.Card>
  );
};

export default Goods;
