// What opens under the plot map when a player clicks one of their own country's places. The warehouse and the food
// store open their shelves with the player's pack beside them. The treasury opens the form that deposits and
// withdraws TNB. The shipping depot opens the form that sends goods to another country. The furnace and the workshop
// open what is made at them, and the workshop also lists the weapons and defenses it lets the country build, each of
// which can be picked up and placed from here.
//
// Two places are whole pages, and open for anyone who clicks them. A marketplace opens the market, which is the same
// one in every country. A town hall opens its country's government to a citizen, and the country's card to a visitor,
// who can join there. Either way it opens with the country's capital: the health it has left and, for a rival's
// leader, the plan of an attack on it.

import {MouseEvent, useEffect, useRef} from 'react';
import {X} from 'lucide-react';

import {Tribe, TribesAccount, TribesBuilding, TribesPanelProps, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {isCapital} from '../Combat/capital';
import CapitalCard from '../Combat/CapitalCard';
import {count, isFacility, isStore, isTown, label, plural} from '../common';
import Coins from '../Inventory/Coins';
import DepotPanel from '../Inventory/DepotPanel';
import {closedReason, Selection} from '../Inventory/model';
import StorePanel from '../Inventory/StorePanel';
import {SEA_ITEMS} from '../IsoMap/placement';
import {prefersReducedMotion} from '../IsoMap/support';
import Market from '../Market';
import {usePickInput} from '../PlotMap/usePickInput';
import Research from '../Research';
import Government from '../Rosters/Government';
import Visit from '../Rosters/Visit';
import * as S from '../Styles';
import useBlockerTracking from '../useBlockerTracking';
import Craft from '../Workers/Craft';
import Standing from '../Workers/Standing';

import {buildBlockerConditions, buildProblem} from './Build';
import * as W from './Styles';

type Catalog = TribesState['catalog'];

const NOTES: Record<string, string> = {
  food_store: 'The country’s wheat, fish and meals. Citizens eat only the meals kept here.',
  furnace:
    'Iron ingots are made here. Any number of citizens can work at it at once, and it can keep making them by itself.',
  marketplace:
    'Buy, sell and list goods and weapons. Every country’s marketplace opens the same market, with every listing in the world.',
  shipping_depot: 'Send goods to another country from here.',
  treasury: 'Citizens with access can deposit, spend or withdraw the country’s TNB.',
  town_hall: 'Where your country is governed. See its citizens, elections and invitations.',
  warehouse: 'The country’s materials and tools.',
  workshop:
    'Tools are made here. Any number of citizens can work at it at once, and it can keep making them by itself.',
};

// The places that are whole pages. They open below the plot's card instead of inside it, and they open in any
// country: a marketplace for everyone, a town hall for its citizens and for visitors.
const PAGES = ['marketplace', 'town_hall'];

export const isPage = (item: string) => PAGES.includes(item);

// Whether clicking a building opens something: a country's own warehouse, food store, treasury, shipping depot,
// furnace and workshop do, once they stand. So do a marketplace and a town hall, in any country.
export const opensPlace = (catalog: Catalog, building: TribesBuilding, own: boolean) =>
  building.status !== 'constructing' &&
  (own || isPage(building.item)) &&
  (isTown(catalog, building.item) || isFacility(catalog, building.item));

// What a facility lets the country build: the weapons and defenses whose recipes name it
export const unlockedBy = (catalog: Catalog, facility: string) =>
  [...Object.keys(catalog.defenses), ...Object.keys(catalog.units)].filter(
    (entry) =>
      catalog.recipes[entry]?.facility === facility ||
      (facility === 'factory' && catalog.recipes[entry]?.facility === 'workshop'),
  );

const Place = ({
  building,
  choices,
  goods,
  onClose,
  onHold,
  owner,
  plotId,
  source,
  ...panel
}: TribesPanelProps & {
  building: TribesBuilding;
  // What can be built on the open plot
  choices: string[];
  // The goods a link handed to the shipping depot to start with
  goods?: Selection;
  onClose: () => void;
  // Puts something the workshop unlocks in the player's hand, with what picked it, to be placed on the open plot
  onHold: (item: string, input: string) => void;
  // The country the place belongs to
  owner?: Tribe;
  // The plot the place stands on
  plotId: number;
  // Where the build menu takes its materials from
  source: TribesAccount;
}) => {
  const {act, busy, canPlay, now, state, tribe} = panel;
  const {catalog} = state;
  const {item} = building;
  const name = label(item).toLowerCase();
  // The viewer is a citizen of the country the place belongs to
  const own = !!owner && owner.id === tribe?.id;
  const page = isPage(item);
  const pickInput = usePickInput();
  const section = useRef<HTMLElement>(null);
  const shared = state.viewer?.has_asset_access !== false;
  const unlocks = shared ? unlockedBy(catalog, item) : [];

  const unlocked = unlocks.filter((entry) => choices.includes(entry));
  useBlockerTracking({
    action: 'queue_job',
    conditions: buildBlockerConditions({choices: unlocked, now, source, state}),
    screen: 'world',
    scope: `${state.viewer?.id}:${building.id}:${unlocked.join(',')}`,
    tournamentId: state.tournament.id,
    visible: !isTown(catalog, item) && unlocks.length > 0,
    workKind: 'build',
  });

  const handleHold = (event: MouseEvent<HTMLButtonElement>, entry: string, blocked: boolean) => {
    if (!blocked) onHold(entry, pickInput.inputOf(event));
  };

  // Why something the workshop unlocks cannot be picked up here: the open plot is the wrong kind of ground for it, or
  // it cannot be built right now
  const problemOf = (entry: string) => {
    if (!choices.includes(entry)) return SEA_ITEMS.includes(entry) ? 'Built on a sea plot.' : 'Built on a land plot.';
    return buildProblem({item: entry, now, source, state})?.text ?? null;
  };

  // The place opens under the map the player clicked on, so it is brought into view when it lies below the screen
  useEffect(() => {
    section.current?.scrollIntoView?.({behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest'});
  }, []);

  const renderUnlock = (entry: string) => {
    const problem = problemOf(entry);
    const weapon = catalog.units[entry];
    const what = weapon
      ? `${count(weapon.damage)} damage, reaching ${weapon.unlimited_range ? 'anywhere' : plural(weapon.range, 'plot')}`
      : `Adds ${count(catalog.defenses[entry])} defense`;
    return (
      <W.Unlock
        $blocked={!!problem}
        aria-disabled={!!problem}
        aria-label={`${label(entry)}: ${what}.${problem ? ` ${problem}` : ''}`}
        key={entry}
        onClick={(event) => handleHold(event, entry, !!problem)}
        type="button"
      >
        <ItemIcon item={entry} size={30} />
        <W.EntityMain>
          {label(entry)}
          <small>{problem ?? what}</small>
        </W.EntityMain>
      </W.Unlock>
    );
  };

  const renderBody = () => {
    if (item === 'school') return <Research {...panel} canPlay={canPlay && shared} />;
    if (item === 'treasury')
      return (
        <Coins act={act} busy={busy} closed={closedReason(state, tribe, canPlay, now)} state={state} tribe={tribe} />
      );
    if (item === 'marketplace') return <Market {...panel} />;
    if (item === 'town_hall') {
      if (!owner) return null;
      return (
        <>
          {isCapital(catalog, item) && (
            <CapitalCard
              {...panel}
              hall={building}
              owner={owner}
              plot={state.plots.find((entry) => entry.id === plotId)}
            />
          )}
          {own ? <Government {...panel} tribe={owner} /> : <Visit {...panel} country={owner} />}
        </>
      );
    }
    if (item === 'shipping_depot') return <DepotPanel {...panel} start={goods} />;
    if (isStore(item)) return <StorePanel {...panel} store={item} />;
    if (isTown(catalog, item)) return null;
    return (
      <>
        {own && shared && building.status !== 'constructing' && (
          <Standing
            act={act}
            building={building}
            busy={busy}
            canPlay={canPlay}
            plotId={plotId}
            state={state}
            tribe={tribe}
          />
        )}
        {canPlay && <Craft {...panel} facility={item} />}
        {unlocks.length > 0 && (
          <div>
            <h4>Built with the {name}</h4>
            <S.Hint>
              These need a finished {name}, and each is built on its own tile. Pick one to place it on this plot.
            </S.Hint>
            <W.Unlocks onPointerDownCapture={pickInput.onPointerDownCapture}>{unlocks.map(renderUnlock)}</W.Unlocks>
          </div>
        )}
      </>
    );
  };

  // Visitors can see a country's leadership and citizens before joining.
  const note =
    item === 'town_hall' && !own
      ? `Where ${owner?.name ?? 'this country'} is governed. See its leader, its citizens and how to join.`
      : NOTES[item];

  return (
    <W.Place $page={page} aria-label={label(item)} ref={section}>
      <W.PlaceHead $bar={page}>
        <ItemIcon item={item} size={page ? 40 : 34} />
        <div>
          <h3>{label(item)}</h3>
          <S.Hint>{note}</S.Hint>
        </div>
        <S.Button $secondary $size="small" onClick={onClose} type="button">
          <X size={14} /> Close
        </S.Button>
      </W.PlaceHead>
      {renderBody()}
    </W.Place>
  );
};

export default Place;
