import {
  CSSProperties,
  KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {Lock, Package} from 'lucide-react';

import {Tribe, TribesAction, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count} from '../common';
import Flag from '../components/Flag';
import {useAlert} from '../notices';

import {
  CountryStore,
  Good,
  GoodKind,
  goodsName,
  holds,
  KIND_ORDER,
  KIND_TITLES,
  moveAmount,
  otherSide,
  ownMove,
  Place,
  PLACE_NAMES,
  pocketCount,
  Stack,
  stackKey,
  StoreSummary,
  transferData,
} from './model';
import MovePanel, {Anchor} from './MovePanel';
import Spot from './Spot';
import {PlaceFoot, PlaceHead} from './Storage';
import * as S from './Styles';
import {useStackDrag} from './useStackDrag';

interface Flight {
  delay: number;
  dx: number;
  dy: number;
  id: number;
  item: string;
  left: number;
  lift: number;
  top: number;
}

const FLIGHT_SIZE = 40;

const KIND_NOTES: Record<GoodKind, string> = {
  food: 'Kept here, but not eaten',
  material: 'Crafted from raw resources',
  meal: 'What citizens eat',
  resource: 'Gathered from the land',
  tool: "Help only from a gatherer's own pack",
};

const ROOF_COLORS = {dark: '#2f4855', light: '#7f9aa8', main: '#55707f'};
const DOME_COLORS = {dark: '#7d5710', light: '#e9c77a', main: '#a8761c'};

const capitalize = (text: string) => text.replace(/^./, (char) => char.toUpperCase());

// The player's pack beside their country's warehouse and silo, each drawn as the thing it is, with every good shown in
// the place that holds it. A stack is picked to open its move panel, carried across with a mouse, or sent across whole
// with the arrow that shows on it. Goods that move fly to where they went.
const Stores = ({
  act,
  busy,
  closed,
  days,
  goods,
  onFind,
  onMarket,
  onSend,
  state,
  stores,
  tribe,
}: {
  act: TribesAction;
  busy: boolean;
  closed: string | null;
  days: number | null;
  goods: Good[];
  onFind?: () => void;
  onMarket?: () => void;
  onSend: (stack: Stack) => void;
  state: TribesState;
  stores: Record<Place, StoreSummary | null>;
  tribe?: Tribe;
}) => {
  const [aboutOpen, setAboutOpen] = useState(false);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [flights, setFlights] = useState<Flight[]>([]);
  const [picked, setPicked] = useState<Stack | null>(null);
  const alert = useAlert();
  const area = useRef<HTMLDivElement>(null);
  const byItem = useMemo(() => new Map(goods.map((good) => [good.item, good])), [goods]);
  const ghost = useRef<HTMLSpanElement>(null);
  const id = useId();
  const packed = goods.filter((good) => holds(good, 'pack'));
  const panel = useRef<HTMLDivElement>(null);
  const pickedGood = picked ? byItem.get(picked.item) : undefined;
  const sequence = useRef(0);
  const timers = useRef<number[]>([]);

  const destinationOf = (stack: Stack) => {
    const good = byItem.get(stack.item);
    return stack.side === 'pack' ? `the ${PLACE_NAMES[good?.store ?? 'warehouse'].toLowerCase()}` : 'your pack';
  };

  // Puts the move panel under the stack it belongs to, kept inside the page's own width
  const handleAnchor = useCallback(() => {
    const root = area.current;
    const element = panel.current;
    if (!root || !element || !picked) return;
    const tile = root.querySelector(`[data-slot="${stackKey(picked)}"]`);
    if (!tile) return;
    const origin = root.getBoundingClientRect();
    const rect = tile.getBoundingClientRect();
    const width = element.offsetWidth;
    const center = rect.left + rect.width / 2 - origin.left;
    const left = Math.max(0, Math.min(origin.width - width, center - width / 2));
    const next = {arrow: Math.max(22, Math.min(width - 22, center - left)), left, top: rect.bottom - origin.top + 12};
    setAnchor((value) =>
      value && value.arrow === next.arrow && value.left === next.left && value.top === next.top ? value : next,
    );
  }, [picked]);

  // Closing the panel puts the player back on the stack it belongs to
  const handleClose = () => {
    if (picked)
      area.current
        ?.querySelector<HTMLElement>(`[data-slot="${stackKey(picked)}"] button`)
        ?.focus({preventScroll: true});
    setPicked(null);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || !picked) return;
    event.stopPropagation();
    handleClose();
  };

  // Sends a few copies of a good flying from the stack it left to the place it went
  const handleLaunch = useCallback((stack: Stack, quantity: number) => {
    const root = area.current;
    if (!root || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const to = otherSide(stack.side);
    const origin = root.getBoundingClientRect();
    const source = root.querySelector(`[data-slot="${stackKey(stack)}"]`)?.getBoundingClientRect();
    // Goods new to the pack land in its first spare pocket
    const target = (
      root.querySelector(`[data-slot="${stackKey({item: stack.item, side: to})}"]`) ??
      (to === 'pack' ? root.querySelector('[data-pocket]') : null) ??
      root.querySelector(`[data-side="${to}"]`)
    )?.getBoundingClientRect();
    if (!source || !target || !source.width) return;
    const dx = target.left + target.width / 2 - (source.left + source.width / 2);
    const dy = target.top + Math.min(target.height, 90) / 2 - (source.top + source.height / 2);
    const pieces = Math.min(5, Math.max(1, Math.ceil(Math.log2(quantity + 1))));
    const batch = Array.from({length: pieces}, (_, index) => {
      sequence.current += 1;
      return {
        delay: index * 85,
        dx,
        dy,
        id: sequence.current,
        item: stack.item,
        left: source.left + source.width / 2 - FLIGHT_SIZE / 2 - origin.left,
        lift: 44 + Math.abs(dx) * 0.08,
        top: source.top + source.height / 2 - FLIGHT_SIZE / 2 - origin.top,
      };
    });
    setFlights((value) => [...value, ...batch]);
    const timer = window.setTimeout(
      () => {
        setFlights((value) => value.filter((flight) => !batch.includes(flight)));
        timers.current = timers.current.filter((entry) => entry !== timer);
      },
      900 + pieces * 85,
    );
    timers.current.push(timer);
  }, []);

  const handleMove = useCallback(
    async (stack: Stack, quantity: number) => {
      const success = await act(
        'transfer_items',
        transferData({from: stack.side, item: stack.item, quantity, to: otherSide(stack.side)}),
      );
      if (success) handleLaunch(stack, quantity);
      return success;
    },
    [act, handleLaunch],
  );

  // A stack dropped on the other side, or sent with its arrow, moves whole, or as far as the other side has room
  const handleCarry = (stack: Stack) => {
    const good = byItem.get(stack.item);
    if (!good || busy) return;
    if (closed) {
      alert(closed);
      return;
    }
    const {available, limit} = ownMove(state, tribe, good, stack.side);
    if (!available) return;
    if (!limit) {
      alert(`${capitalize(destinationOf(stack))} is full. Make room there first.`);
      return;
    }
    setPicked(null);
    handleMove(stack, limit);
  };

  const drag = useStackDrag({area, enabled: !closed && !busy, ghost, onDrop: handleCarry});
  const carriedGood = drag.carried ? byItem.get(drag.carried.item) : undefined;

  const handlePick = (stack: Stack) => {
    if (drag.wasDragged()) return;
    setPicked((value) => (value && stackKey(value) === stackKey(stack) ? null : stack));
  };

  const handleSend = (stack: Stack) => {
    setPicked(null);
    onSend(stack);
  };

  // What the arrow on a stack does, or null when the stack cannot go across right now
  const quickOf = (good: Good, side: Stack['side']) => {
    if (closed || !tribe) return null;
    const {available, limit} = ownMove(state, tribe, good, side);
    if (!limit) return null;
    const amount = moveAmount(good.item, limit, available);
    return side === 'pack'
      ? `Store ${amount} in the ${PLACE_NAMES[good.store].toLowerCase()}`
      : `Take ${amount} into my pack`;
  };

  // The place a carried stack would land in
  const targetPlace = (place: Place) => {
    if (!drag.carried || !carriedGood) return false;
    return drag.carried.side === 'pack' ? place === carriedGood.store : place === 'pack';
  };

  useLayoutEffect(() => {
    if (!picked) {
      setAnchor(null);
      return undefined;
    }
    handleAnchor();
    window.addEventListener('resize', handleAnchor);
    window.addEventListener('scroll', handleAnchor, {passive: true});
    return () => {
      window.removeEventListener('resize', handleAnchor);
      window.removeEventListener('scroll', handleAnchor);
    };
  }, [aboutOpen, goods, handleAnchor, picked]);

  // A press anywhere outside the panel and the stacks puts the picked stack back
  useEffect(() => {
    if (!picked) return undefined;
    const handlePress = (event: PointerEvent) => {
      if (!(event.target instanceof Element) || event.target.closest('[data-panel], [data-slot]')) return;
      setPicked(null);
    };
    document.addEventListener('pointerdown', handlePress);
    return () => document.removeEventListener('pointerdown', handlePress);
  }, [picked]);

  // The panel opens below its stack, which may be below the edge of the window
  useEffect(() => {
    if (!picked || !anchor) return;
    panel.current?.scrollIntoView?.({behavior: 'smooth', block: 'nearest'});
    // Only when a stack is picked: the panel follows its stack without pulling the page along
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked, !!anchor]);

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
    },
    [],
  );

  const renderCountryStore = (place: CountryStore) => {
    const store = stores[place];
    if (!store || !tribe) return null;
    return (
      <S.PlaceFrame
        $over={targetPlace(place) && drag.over === 'country'}
        $place={place}
        $target={targetPlace(place)}
        aria-labelledby={`${id}-${place}`}
      >
        {renderRoof(place)}
        <PlaceHead id={`${id}-${place}`} store={store} tribe={tribe} />
        <S.PlaceInside $place={place}>
          {renderDropHint(place)}
          {renderShelves(place)}
        </S.PlaceInside>
        <PlaceFoot days={days} store={store} tribe={tribe} />
      </S.PlaceFrame>
    );
  };

  const renderDropHint = (place: Place) => {
    if (!targetPlace(place) || !drag.carried || !carriedGood) return null;
    const {available, limit} = ownMove(state, tribe, carriedGood, drag.carried.side);
    let text = `Drop to ${place === 'pack' ? 'take' : 'store'} ${goodsName(carriedGood.item, limit)}`;
    if (!limit) text = `${capitalize(destinationOf(drag.carried))} is full`;
    else if (limit < available) text = `Room for ${count(limit)} of ${count(available)}. Drop to move them.`;
    return <S.DropHint>{text}</S.DropHint>;
  };

  const renderPack = () => {
    const store = stores.pack;
    if (!store) return null;
    const spare = pocketCount(packed.length) - packed.length;
    return (
      <S.PlaceFrame
        $over={targetPlace('pack') && drag.over === 'pack'}
        $place="pack"
        $target={targetPlace('pack')}
        aria-labelledby={`${id}-pack`}
        data-side="pack"
      >
        <PlaceHead id={`${id}-pack`} store={store} />
        <S.PlaceInside $place="pack">
          {renderDropHint('pack')}
          <S.Spots $place="pack">
            {packed.map((good) => renderSpot(good, 'pack'))}
            {Array.from({length: spare}, (_, index) => (
              <S.Spot aria-hidden data-pocket key={`spare-${index}`}>
                <S.TileBox $empty $place="pack" />
              </S.Spot>
            ))}
          </S.Spots>
          {!packed.length && (
            <S.EmptyNote $place="pack">
              Your pack is empty. Goods you gather or buy for yourself land here
              {tribe ? ', and you can take anything out of the warehouse or silo.' : '.'}
            </S.EmptyNote>
          )}
        </S.PlaceInside>
        <PlaceFoot days={null} store={store} />
      </S.PlaceFrame>
    );
  };

  // The slate roof of the warehouse, with the country's flag on its ridge, or the dome of the silo
  const renderRoof = (place: CountryStore) => (
    <S.Roof $place={place} aria-hidden>
      {place === 'warehouse' ? (
        <svg preserveAspectRatio="none" viewBox="0 0 400 46">
          <path d="M0 40L200 3L400 40V46H0Z" fill={ROOF_COLORS.main} />
          <path d="M200 3L400 40V46H200Z" fill={ROOF_COLORS.dark} opacity="0.5" />
          <path
            d="M0 40L200 3L400 40"
            fill="none"
            stroke={ROOF_COLORS.light}
            strokeLinejoin="round"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
          />
          <rect fill={ROOF_COLORS.dark} height="6" width="400" y="40" />
        </svg>
      ) : (
        <svg preserveAspectRatio="none" viewBox="0 0 400 40">
          <path d="M0 40C40 6 360 6 400 40Z" fill={DOME_COLORS.main} />
          <path d="M200 14.5C290 14.5 370 24 400 40H200Z" fill={DOME_COLORS.dark} opacity="0.4" />
          <path
            d="M0 40C40 6 360 6 400 40"
            fill="none"
            stroke={DOME_COLORS.light}
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}
      {place === 'warehouse' && tribe && (
        <S.RoofCrest>
          <Flag code={tribe.country_code} decorative size={30} />
        </S.RoofCrest>
      )}
    </S.Roof>
  );

  const renderShelves = (place: CountryStore) =>
    KIND_ORDER.map((kind) => {
      const rows = goods.filter((good) => good.kind === kind && good.store === place);
      if (!rows.length) return null;
      return (
        <S.Shelf aria-labelledby={`${id}-${kind}`} key={kind}>
          <S.ShelfTitle $place={place} id={`${id}-${kind}`}>
            {KIND_TITLES[kind]}
            <small>{KIND_NOTES[kind]}</small>
          </S.ShelfTitle>
          <S.Spots $place={place}>{rows.map((good) => renderSpot(good, place))}</S.Spots>
        </S.Shelf>
      );
    });

  const renderSpot = (good: Good, place: Place) => {
    const side = place === 'pack' ? 'pack' : 'country';
    const stack = {item: good.item, side} as Stack;
    return (
      <Spot
        carried={!!drag.carried && stackKey(drag.carried) === stackKey(stack)}
        good={good}
        key={good.item}
        onPick={handlePick}
        onPress={drag.handlePress}
        onQuick={handleCarry}
        picked={!!picked && stackKey(picked) === stackKey(stack)}
        place={place}
        quick={quickOf(good, side)}
        side={side}
      />
    );
  };

  return (
    <S.Stage $carrying={!!drag.carried} onKeyDown={handleKeyDown} ref={area}>
      <S.StageHead>
        <S.Eyebrow>
          <Package aria-hidden size={14} /> Inventory
        </S.Eyebrow>
        <h2 id="inventory-title">{tribe ? "Your pack and your country's storage" : 'Your pack'}</h2>
        <S.Muted>
          {tribe ? (
            <>
              Pick a stack to move it between your pack and <Flag code={tribe.country_code} decorative size={16} />{' '}
              <strong>{tribe.name}</strong>
              <S.MouseOnly>, or drag it across</S.MouseOnly>. Goods listed for sale or set aside for work stay where
              they are and still take space.
            </>
          ) : (
            'Your pack is yours alone. Join a country to share its warehouse, silo and treasury with its citizens.'
          )}
        </S.Muted>
        {closed && (
          <S.Closed>
            <Lock aria-hidden size={15} />
            {closed}
          </S.Closed>
        )}
      </S.StageHead>
      <S.Places>
        {renderPack()}
        {tribe ? (
          <S.Country data-side="country">
            {renderCountryStore('warehouse')}
            {renderCountryStore('silo')}
          </S.Country>
        ) : (
          <S.PlaceFrame $place="warehouse" aria-labelledby={`${id}-locked`}>
            {renderRoof('warehouse')}
            <S.PlaceInside $place="warehouse">
              <S.Locked>
                <Lock aria-hidden size={24} />
                <strong id={`${id}-locked`}>Warehouse and silo</strong>
                <span>Join a country to store materials and food with its citizens and draw on its treasury.</span>
                {onFind && (
                  <S.Button $secondary $size="small" onClick={onFind} type="button">
                    Find a country
                  </S.Button>
                )}
              </S.Locked>
            </S.PlaceInside>
          </S.PlaceFrame>
        )}
      </S.Places>
      {picked && pickedGood && (
        <MovePanel
          aboutOpen={aboutOpen}
          anchor={anchor}
          busy={busy}
          closed={closed}
          good={pickedGood}
          key={stackKey(picked)}
          onAbout={() => setAboutOpen((value) => !value)}
          onClose={handleClose}
          onMarket={onMarket}
          onMove={handleMove}
          onSend={handleSend}
          panel={panel}
          stack={picked}
          state={state}
          tribe={tribe}
        />
      )}
      {drag.carried && carriedGood && (
        <S.DragGhost aria-hidden ref={ghost}>
          <ItemIcon item={drag.carried.item} size={40} />
          {count(drag.carried.side === 'pack' ? carriedGood.pack : carriedGood.country)}
        </S.DragGhost>
      )}
      {flights.map((flight) => (
        <S.Flight
          aria-hidden
          key={flight.id}
          style={
            {
              '--dx': `${flight.dx}px`,
              '--dy': `${flight.dy}px`,
              '--lift': `${flight.lift}px`,
              animationDelay: `${flight.delay}ms`,
              left: flight.left,
              top: flight.top,
            } as CSSProperties
          }
        >
          <span>
            <ItemIcon item={flight.item} size={FLIGHT_SIZE} />
          </span>
        </S.Flight>
      ))}
    </S.Stage>
  );
};

export default Stores;
