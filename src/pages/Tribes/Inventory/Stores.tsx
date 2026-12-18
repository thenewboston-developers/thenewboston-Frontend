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
import {Lock} from 'lucide-react';

import {Tribe, TribesAction, TribesSiteName, TribesState, TribesStore} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, label} from '../common';
import Flag from '../components/Flag';
import {useAlert} from '../notices';

import {
  Good,
  GoodKind,
  goodsName,
  holds,
  KIND_ORDER,
  KIND_TITLES,
  moveAmount,
  otherSide,
  ownMove,
  packLevel,
  packMeals,
  Place,
  PLACE_NAMES,
  pocketCount,
  Stack,
  stackKey,
  storeLevel,
  StoreSummary,
  transferData,
} from './model';
import MovePanel, {Anchor} from './MovePanel';
import PackUpgrade from './PackUpgrade';
import Spot from './Spot';
import {Collect, PlaceFoot, PlaceHead, PlaceLevel} from './Storage';
import * as S from './Styles';
import Town from './Town';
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

// The warehouse's roof in the blues its shingles have on the map, over the timber it rests on
const ROOF_COLORS = {
  beam: '#6b4226',
  dark: '#2c4658',
  light: '#8fb0c2',
  shingles: ['#587d95', '#4f7289', '#648aa1', '#486a81'],
  under: '#2a4253',
};
// The roof is drawn 400 wide and 46 tall: its ridge at 3, its eave at 40, and the beam under the eave below that
const SHINGLE_COURSES = 4;
const SHINGLE_TALL = 37 / SHINGLE_COURSES;
const SHINGLE_WIDE = 12;
const THATCH_COLORS = {beam: '#6b4226', dark: '#8a6420', light: '#f0d99a', main: '#c9a04a'};

const capitalize = (text: string) => text.replace(/^./, (char) => char.toUpperCase());

const destinationOf = (stack: Stack, good: Good) =>
  stack.side === 'pack' ? `the ${PLACE_NAMES[good.store].toLowerCase()}` : 'your pack';

// The warehouse's shingles, laid as they are on the map: in courses from the ridge down, every other course shifted
// by half a shingle, each shingle in one of the roof's blues and rounded at its foot. The dark under them shows in
// the joints. Returns one outline per blue.
const shingles = () => {
  const outlines = ROOF_COLORS.shingles.map(() => '');
  for (let course = 0; course < SHINGLE_COURSES; course += 1) {
    const top = 3 + course * SHINGLE_TALL;
    const foot = top + SHINGLE_TALL - 0.9;
    // How far the roof reaches from its middle at the foot of this course
    const reach = (200 * (course + 1)) / SHINGLE_COURSES;
    for (let index = 0; index <= 400 / SHINGLE_WIDE; index += 1) {
      const left = index * SHINGLE_WIDE - (course % 2 ? SHINGLE_WIDE / 2 : 0);
      const right = left + SHINGLE_WIDE - 0.8;
      if (right > 200 - reach && left < 200 + reach) {
        outlines[(index * 7 + course * 3 + ((index * index + course) % 5)) % outlines.length] +=
          `M${left} ${top}H${right}V${foot - 2.6}Q${right} ${foot} ${right - 2.2} ${foot}H${left + 2.2}` +
          `Q${left} ${foot} ${left} ${foot - 2.6}Z`;
      }
    }
  }
  return outlines;
};

// The straw at the eave of the food store's roof hangs in tufts, drawn from right to left
const tufts = (amount: number) => 'q-8 7-16 0'.repeat(amount);

// The same roof on every warehouse, so it is laid once
const SHINGLES = shingles();

// The player's pack, drawn as the thing it is, with every good in it shown as a stack. Beside one of the country's
// stores, as when the warehouse or the food store is opened on the map, that store is drawn too: a stack is picked to
// open its move panel, carried across with a mouse, or sent across whole with the arrow that shows on it, and goods
// that move fly to where they went. The store also says what level it has reached and collects what waits in the
// buildings that feed it. The inventory page shows both stores together, with links to the country's buildings.
const Stores = ({
  act,
  busy,
  closed,
  days,
  goods,
  onCraft,
  onFind,
  onMarket,
  onOpen,
  only,
  screen = 'inventory',
  state,
  stores,
  tribe,
}: {
  act: TribesAction;
  busy: boolean;
  closed: string | null;
  days: number | null;
  goods: Good[];
  // Opens the Work tab on crafting a good, as the leather the pack's next level is paid in
  onCraft?: (item: string) => void;
  onFind?: () => void;
  onMarket?: () => void;
  // Opens one of the country's own buildings on the map. `query` adds what it should open with.
  onOpen?: (name: TribesSiteName, query?: string) => void;
  // One store, both stores on the inventory page, or the pack on its own
  only: TribesStore | 'all' | 'pack';
  screen?: 'inventory' | 'world';
  state: TribesState;
  stores: Record<Place, StoreSummary | null>;
  tribe?: Tribe;
}) => {
  const [aboutOpen, setAboutOpen] = useState(false);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [flights, setFlights] = useState<Flight[]>([]);
  const [picked, setPicked] = useState<Stack | null>(null);
  const alert = useAlert();
  const alone = only === 'pack' || !tribe;
  const area = useRef<HTMLDivElement>(null);
  const byItem = useMemo(() => new Map(goods.map((good) => [good.item, good])), [goods]);
  const ghost = useRef<HTMLSpanElement>(null);
  const id = useId();
  const meals = packMeals(goods);
  const pack = useMemo(() => packLevel(state), [state]);
  const packed = goods.filter((good) => holds(good, 'pack'));
  const panel = useRef<HTMLDivElement>(null);
  const pickedGood = picked ? byItem.get(picked.item) : undefined;
  const pockets = pocketCount(packed.length, pack?.level);
  // The pockets the pack was drawn with before it last grew. The ones an upgrade adds past them pop in.
  const pocketsBefore = useRef(pockets);
  const restricted = state.viewer?.has_asset_access === false;
  // The outline the shingles are cut to. A page can show more than one roof, so each names its own.
  const roofId = `${id.replace(/[^\w-]/g, '')}-roof`;
  const sequence = useRef(0);
  const shown = (['warehouse', 'food_store'] as const).filter((store) => only === 'all' || only === store);
  const timers = useRef<number[]>([]);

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

  // Sends a few copies of a good flying from the stack it left to the place it went. Nothing flies toward a store that
  // is not on the page.
  const handleLaunch = useCallback(
    (stack: Stack, quantity: number) => {
      const root = area.current;
      if (!root || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
      const to = otherSide(stack.side);
      const origin = root.getBoundingClientRect();
      const source = root.querySelector(`[data-slot="${stackKey(stack)}"]`)?.getBoundingClientRect();
      // Goods new to the pack land in its first spare pocket, and goods new to a store land on its shelves
      const target = (
        root.querySelector(`[data-slot="${stackKey({item: stack.item, side: to})}"]`) ??
        root.querySelector(to === 'pack' ? '[data-pocket]' : `[data-store="${byItem.get(stack.item)?.store}"]`) ??
        (to === 'pack' ? root.querySelector('[data-side="pack"]') : null)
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
    },
    [byItem],
  );

  const handleMove = useCallback(
    async (stack: Stack, quantity: number) => {
      if (restricted && stack.side === 'country') return false;
      const success = await act(
        'transfer_items',
        transferData({from: stack.side, item: stack.item, quantity, to: otherSide(stack.side)}),
      );
      if (success) handleLaunch(stack, quantity);
      return success;
    },
    [act, handleLaunch, restricted],
  );

  // A stack dropped on the other side, or sent with its arrow, moves whole, or as far as the other side has room
  const handleCarry = useCallback(
    (stack: Stack) => {
      const good = byItem.get(stack.item);
      if (!good || busy || (restricted && stack.side === 'country')) return;
      if (closed) {
        alert(closed);
        return;
      }
      const {available, limit} = ownMove(state, tribe, good, stack.side);
      if (!available) return;
      if (!limit) {
        alert(`${capitalize(destinationOf(stack, good))} is full. Make room there first.`);
        return;
      }
      setPicked(null);
      handleMove(stack, limit);
    },
    [alert, busy, byItem, closed, handleMove, restricted, state, tribe],
  );

  // A stack let go of over the country's side. Beside one store alone, a good kept in the other store stays put, so a
  // drop never sends goods somewhere the player cannot see.
  const handleDrop = (stack: Stack) => {
    const good = byItem.get(stack.item);
    if (good && stack.side === 'pack' && !shown.includes(good.store)) {
      alert(`${label(good.item)} is kept in the ${PLACE_NAMES[good.store].toLowerCase()}. Pick the stack to send it.`);
      return;
    }
    handleCarry(stack);
  };

  const drag = useStackDrag({area, enabled: !alone && !closed && !busy, ghost, onDrop: handleDrop});
  const carriedGood = drag.carried ? byItem.get(drag.carried.item) : undefined;

  const {wasDragged} = drag;
  const handlePick = useCallback(
    (stack: Stack) => {
      if (wasDragged()) return;
      setPicked((value) => (value && stackKey(value) === stackKey(stack) ? null : stack));
    },
    [wasDragged],
  );

  // Goods leave for another country from the shipping depot, which opens on the stack that asked
  const handleSend = (stack: Stack) => {
    setPicked(null);
    onOpen?.('shipping_depot', `&item=${stack.item}&from=${stack.side}`);
  };

  // What the arrow on a stack does, or null when the stack cannot go across right now. With no store beside the pack
  // there is nowhere for it to go.
  const quickOf = (good: Good, side: Stack['side']) => {
    if (alone || closed || !tribe) return null;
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

  // Once the pockets an upgrade added have arrived they are pockets like any other
  useEffect(() => {
    const timer = window.setTimeout(() => {
      pocketsBefore.current = pockets;
    }, 900);
    return () => window.clearTimeout(timer);
  }, [pockets]);

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
    },
    [],
  );

  const renderCountryStore = (place: TribesStore) => {
    const store = stores[place];
    if (!store || !tribe) return null;
    const level = storeLevel(state, tribe, place);
    return (
      <S.PlaceFrame
        $over={targetPlace(place) && drag.over === 'country'}
        $place={place}
        $target={targetPlace(place)}
        aria-labelledby={`${id}-${place}`}
        data-store={place}
        key={place}
      >
        {renderRoof(place)}
        <PlaceHead id={`${id}-${place}`} store={store} tribe={tribe} />
        <S.PlaceInside $place={place}>
          {renderDropHint(place)}
          {renderShelves(place)}
        </S.PlaceInside>
        <PlaceFoot days={days} level={level} store={store} tribe={tribe}>
          {level && <PlaceLevel level={level} />}
          {!closed && !restricted && <Collect act={act} busy={busy} free={store.free} store={place} tribe={tribe} />}
        </PlaceFoot>
      </S.PlaceFrame>
    );
  };

  const renderDropHint = (place: Place) => {
    if (!targetPlace(place) || !drag.carried || !carriedGood) return null;
    const {available, limit} = ownMove(state, tribe, carriedGood, drag.carried.side);
    let text = `Drop to ${place === 'pack' ? 'take' : 'store'} ${goodsName(carriedGood.item, limit)}`;
    if (!limit) text = `${capitalize(destinationOf(drag.carried, carriedGood))} is full`;
    else if (limit < available) text = `Room for ${count(limit)} of ${count(available)}. Drop to move them.`;
    return <S.DropHint>{text}</S.DropHint>;
  };

  // What the page shows, in a line. Beside a store the place that embeds this names the store, so the line only says
  // how to move a stack.
  const renderGuide = () => {
    if (!tribe) return 'Your pack is yours alone. Join a country to contribute goods to its warehouse and food store.';
    if (restricted)
      return 'You can store goods from your pack. Ask your leader for access before taking goods from shared storage.';
    if (alone)
      return (
        "What you carry. Goods move in and out of your pack at your country's buildings on the map. Pick a stack to " +
        'see what it is for and where it goes.'
      );
    return (
      <>
        Pick a stack to move it between your pack and the{' '}
        {only === 'all' ? 'warehouse or food store' : PLACE_NAMES[only].toLowerCase()}
        <S.MouseOnly>, or drag it across</S.MouseOnly>.
      </>
    );
  };

  const renderPack = () => {
    const store = stores.pack;
    if (!store) return null;
    // Where the pack is three pockets wide, the last pockets of a count that does not fill its rows are left out
    const loose = pockets % 3;
    const spare = pockets - packed.length;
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
            {Array.from({length: spare}, (_, index) => {
              const position = packed.length + index;
              return (
                <S.Spot
                  $fresh={position >= pocketsBefore.current}
                  $loose={index >= spare - loose}
                  aria-hidden
                  data-pocket
                  key={`spare-${position}`}
                  style={{animationDelay: `${Math.max(0, position - pocketsBefore.current) * 70}ms`}}
                >
                  <S.TileBox $empty $place="pack" />
                </S.Spot>
              );
            })}
          </S.Spots>
          {!packed.length && (
            <S.EmptyNote $place="pack">
              Your pack is empty. Goods you gather or buy for yourself land here
              {tribe && !restricted ? ', and you can take goods from the warehouse or food store.' : '.'}
            </S.EmptyNote>
          )}
        </S.PlaceInside>
        <PlaceFoot days={null} meals={meals} store={store} tribe={tribe}>
          {pack && (
            <PackUpgrade
              act={act}
              busy={busy}
              closed={closed}
              onCraft={onCraft}
              pack={pack}
              screen={screen}
              state={state}
              tribe={tribe}
            />
          )}
        </PlaceFoot>
      </S.PlaceFrame>
    );
  };

  // The warehouse's roof of blue shingles, the one it has on the map, with the country's flag in its gable, or the
  // thatched roof of the food store, with a painted loaf hanging in its gable. The shingles lie in courses over a
  // timber beam, with a lighter cap along the ridge; the thatch has a soft ridge, courses of straw and a ragged eave
  // over the beam that carries it.
  const renderRoof = (place: TribesStore) => (
    <S.Roof aria-hidden>
      {place === 'warehouse' ? (
        <svg preserveAspectRatio="none" viewBox="0 0 400 46">
          <clipPath id={roofId}>
            <path d="M0 40L200 3L400 40Z" />
          </clipPath>
          <rect fill={ROOF_COLORS.beam} height="6" width="390" x="5" y="40" />
          <path d="M0 40L200 3L400 40Z" fill={ROOF_COLORS.under} />
          <g clipPath={`url(#${roofId})`}>
            {SHINGLES.map((outline, index) => (
              <path d={outline} fill={ROOF_COLORS.shingles[index]} key={ROOF_COLORS.shingles[index]} />
            ))}
          </g>
          <path d="M200 3L400 40H200Z" fill={ROOF_COLORS.dark} opacity="0.28" />
          <path
            d="M0 40L200 3L400 40"
            fill="none"
            stroke={ROOF_COLORS.light}
            strokeLinejoin="round"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      ) : (
        <svg preserveAspectRatio="none" viewBox="0 0 400 46">
          <rect fill={THATCH_COLORS.beam} height="6" width="392" x="4" y="40" />
          <path d={`M0 39L186 7Q200 3 214 7L400 39${tufts(25)}Z`} fill={THATCH_COLORS.main} />
          <path d={`M200 5Q207 5 214 7L400 39${tufts(12)}q-4 3.5-8 3.5Z`} fill={THATCH_COLORS.dark} opacity="0.3" />
          <path
            d="M52 38L188 15Q200 12 212 15L348 38M112 38L192 24.5Q200 22.5 208 24.5L288 38"
            fill="none"
            stroke={THATCH_COLORS.dark}
            strokeOpacity="0.55"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M0 39L186 7Q200 3 214 7L400 39"
            fill="none"
            stroke={THATCH_COLORS.light}
            strokeLinejoin="round"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M160 11.5L186 7Q200 3 214 7L240 11.5"
            fill="none"
            stroke={THATCH_COLORS.dark}
            strokeLinecap="round"
            strokeWidth="5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}
      {place === 'warehouse' && tribe && (
        <S.RoofCrest>
          <Flag code={tribe.country_code} decorative size={30} />
        </S.RoofCrest>
      )}
      {place === 'food_store' && (
        <S.RoofSign>
          <ItemIcon item="bread" size={20} />
        </S.RoofSign>
      )}
    </S.Roof>
  );

  const renderShelves = (place: TribesStore) =>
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
        onPress={restricted && side === 'country' ? undefined : drag.handlePress}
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
        {screen === 'inventory' && <h2 id="inventory-title">Your inventory</h2>}
        <S.Muted>{renderGuide()}</S.Muted>
        {closed && (
          <S.Closed>
            <Lock aria-hidden size={15} />
            {closed}
          </S.Closed>
        )}
      </S.StageHead>
      <S.Places $all={only === 'all' && !alone} $alone={alone}>
        {renderPack()}
        {alone ? (
          <Town days={days} onFind={onFind} onOpen={onOpen} stores={stores} tribe={tribe} />
        ) : (
          <S.Country $all={only === 'all'} data-side="country">
            {shown.map(renderCountryStore)}
          </S.Country>
        )}
      </S.Places>
      {only === 'all' && !alone && <Town days={days} onFind={onFind} onOpen={onOpen} stores={stores} tribe={tribe} />}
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
          onOpen={alone && onOpen ? onOpen : undefined}
          onSend={onOpen && tribe?.sites?.shipping_depot ? handleSend : undefined}
          panel={panel}
          screen={screen}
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
