// What opens under the plot map when a player clicks one of their own country's places. The warehouse and the food
// store open their shelves with the player's pack beside them. The treasury opens the form that deposits and
// withdraws TNB. The shipping depot opens the form that sends goods to another country. The furnace and the workshop
// open what is made at them, and the workshop also lists the weapons and defenses it lets the country build, each of
// which can be picked up and placed from here.

import {MouseEvent, useEffect, useRef} from 'react';
import {X} from 'lucide-react';

import {TribesAccount, TribesBuilding, TribesPanelProps, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, isFacility, isStore, isTown, label, plural} from '../common';
import Coins from '../Inventory/Coins';
import DepotPanel from '../Inventory/DepotPanel';
import {closedReason, Selection} from '../Inventory/model';
import StorePanel from '../Inventory/StorePanel';
import {SEA_ITEMS} from '../IsoMap/placement';
import {prefersReducedMotion} from '../IsoMap/support';
import {usePickInput} from '../PlotMap/usePickInput';
import * as S from '../Styles';
import Craft from '../Workers/Craft';

import {buildProblem} from './Build';
import * as W from './Styles';

type Catalog = TribesState['catalog'];

const NOTES: Record<string, string> = {
  food_store:
    'The country’s wheat, fish and meals. Citizens eat only the meals kept here. Move goods between it and your pack.',
  furnace: 'Iron ingots are made here. Any number of citizens can work at it at once.',
  shipping_depot:
    'Goods sent to another country leave from here, out of your pack or out of the warehouse or the food store.',
  treasury: 'The country’s TNB. Every citizen can deposit into it, and spend or withdraw what it holds.',
  warehouse: 'The country’s materials and tools. Move goods between it and your pack.',
  workshop: 'Tools are made here. Any number of citizens can work at it at once.',
};

// Whether clicking a building opens something: a country's own warehouse, food store, treasury, shipping depot,
// furnace and workshop do, once they stand
export const opensPlace = (catalog: Catalog, building: TribesBuilding) =>
  building.status !== 'constructing' && (isTown(catalog, building.item) || isFacility(catalog, building.item));

// What a facility lets the country build: the weapons and defenses whose recipes name it
export const unlockedBy = (catalog: Catalog, facility: string) =>
  [...Object.keys(catalog.defenses), ...Object.keys(catalog.units)].filter(
    (entry) => catalog.recipes[entry]?.facility === facility,
  );

const Place = ({
  building,
  choices,
  goods,
  onClose,
  onHold,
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
  // Where the build menu takes its materials from
  source: TribesAccount;
}) => {
  const {act, busy, canPlay, now, state, tribe} = panel;
  const {catalog} = state;
  const {item} = building;
  const name = label(item).toLowerCase();
  const pickInput = usePickInput();
  const section = useRef<HTMLElement>(null);
  const unlocks = unlockedBy(catalog, item);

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
      ? `${count(weapon.damage)} damage, reaching ${plural(weapon.range, 'plot')}`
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
    if (item === 'treasury')
      return (
        <Coins act={act} busy={busy} closed={closedReason(state, tribe, canPlay, now)} state={state} tribe={tribe} />
      );
    if (item === 'shipping_depot') return <DepotPanel {...panel} start={goods} />;
    if (isStore(item)) return <StorePanel {...panel} store={item} />;
    if (isTown(catalog, item)) return null;
    return (
      <>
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

  return (
    <W.Place aria-label={label(item)} ref={section}>
      <W.PlaceHead>
        <ItemIcon item={item} size={34} />
        <div>
          <h3>{label(item)}</h3>
          <S.Hint>{NOTES[item]}</S.Hint>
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
