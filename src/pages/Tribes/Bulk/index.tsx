// The bar that says what is chosen together and what can be done with all of it at once: the spots for several of the
// same building before any is built, or several things that stand on a plot. Whatever it offers names only what the
// server would accept, so its buttons say how many that is.

import {KeyboardEvent, ReactNode, Ref, useEffect, useRef, useState} from 'react';
import {Hammer, Move, Trash2, X} from 'lucide-react';

import {TribesAccount, TribesBuilding, TribesPanelProps, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, date, duration, plural} from '../common';
import {goodsName, tally} from '../Inventory/model';
import {Cell} from '../mapGeometry';
import {recipeSeconds} from '../Workers/model';
import {PlanRoom, schedule} from '../World/Build';

import {canDemolish, canMove, mixesSeaAndLand, ownSites, refundText, workAt} from './model';
import * as B from './Styles';

// What is selected, named by kind
export const selectedText = (catalog: TribesState['catalog'], items: string[]) =>
  items.length ? `${tally(catalog, items)} selected` : 'Nothing selected yet';

// The bar itself: what is chosen, a line about it, and the buttons
export const BulkBar = ({
  barRef,
  children,
  label,
  note,
  text,
}: {
  barRef?: Ref<HTMLDivElement>;
  // The buttons
  children: ReactNode;
  label: string;
  note?: ReactNode;
  text: string;
}) => (
  <B.Bar aria-label={label} data-tribes-bar ref={barRef} role="group" tabIndex={-1}>
    <B.BarMain>
      <B.BarText role="status">
        <strong>{text}</strong>
        {note && <span>{note}</span>}
      </B.BarText>
      <B.BarActions>{children}</B.BarActions>
    </B.BarMain>
  </B.Bar>
);

// The spots chosen for several of the same thing: what they cost and take together, and the button that builds them
export const PlanBar = ({
  busy,
  item,
  now,
  onBuild,
  onClear,
  plan,
  room,
  source,
  state,
}: {
  busy: boolean;
  item: string;
  now: number;
  onBuild: () => void;
  onClear: () => void;
  plan: Cell[];
  // How many can be built now, and what keeps more from being built
  room: PlanRoom;
  source: TribesAccount;
  state: TribesState;
}) => {
  const {catalog} = state;
  const country = state.tribes.find((entry) => entry.id === state.viewer?.tribe_id);
  const seconds = recipeSeconds(catalog, country, item) * plan.length;
  const {finish} = schedule(state, now, seconds);
  const needs = Object.entries(catalog.recipes[item]?.inputs ?? {});
  const total = tally(
    catalog,
    plan.map(() => item),
  );
  return (
    <BulkBar
      label="Spots chosen together"
      note={
        plan.length ? (
          <>
            {needs.map(([good, amount]) => (
              <B.BarCost key={good}>
                <ItemIcon item={good} size={15} /> {goodsName(good, amount * plan.length)}
              </B.BarCost>
            ))}
            <span>
              {duration(seconds)} of work, done around {date(new Date(finish).toISOString())}
            </span>
            {plan.length >= room.most && <span>{room.text}</span>}
          </>
        ) : (
          <>
            <span>Choose spots on the plot one by one, or drag across it.</span>
            <span>{room.text}</span>
          </>
        )
      }
      text={
        plan.length ? `${total} from ${source === 'personal' ? 'your pack' : 'the warehouse'}` : 'No spots chosen yet'
      }
    >
      <B.BarButton disabled={busy || !plan.length} onClick={onClear} type="button">
        Clear
      </B.BarButton>
      <B.BarButton
        $tone="go"
        disabled={busy || !plan.length || plan.length > room.most}
        onClick={onBuild}
        type="button"
      >
        <Hammer aria-hidden size={16} /> Build {plan.length > 0 && count(plan.length)}
      </B.BarButton>
    </BulkBar>
  );
};

// Several things selected on one of the country's own plots. A citizen cancels the constructions they started; the
// leader also moves the weapons and has the rest demolished.
export const GroupBar = ({
  act,
  buildings,
  busy,
  leader,
  limit,
  onClear,
  onDone,
  onMove,
  plotId,
  state,
}: Pick<TribesPanelProps, 'act' | 'busy' | 'state'> & {
  // What is selected
  buildings: TribesBuilding[];
  leader: boolean;
  // The most that can be selected together
  limit: number;
  onClear: () => void;
  // These are gone from the plot: constructions that were cancelled or buildings that were demolished
  onDone: (ids: number[]) => void;
  // Takes the weapons to the Military page, in hand
  onMove?: (unitIds: number[]) => void;
  plotId: number;
}) => {
  const [confirming, setConfirming] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const keepButton = useRef<HTMLButtonElement>(null);
  const {catalog} = state;
  const ids = new Set(buildings.map((building) => building.id));
  const doomed = leader
    ? buildings.filter((building) => canDemolish(state, building) && !workAt(state, building.id).length)
    : [];
  const sites = ownSites(state, buildings);
  // Defenses are among the units as well, and they never move
  const weapons = leader
    ? state.units.filter((unit) => ids.has(unit.id) && !!catalog.units[unit.item] && canMove(unit))
    : [];
  const mixed = mixesSeaAndLand(weapons);
  const doomedKey = doomed.map((building) => building.id).join(',');
  const refund = refundText(state, sites);

  // What cancelling gives back, and what cannot be done with the selection where its buttons leave that unsaid
  const noteFor = () => {
    if (!buildings.length) return 'Choose things on the map or in the list, or drag a box round them.';
    if (buildings.length >= limit || doomed.length || sites.length || weapons.length)
      return [
        buildings.length >= limit ? `${count(limit)} is the most at a time.` : '',
        mixed ? 'Ships and land weapons move separately.' : '',
        refund ? `Cancelling gives back ${refund}.` : '',
      ]
        .filter(Boolean)
        .join(' ');
    return leader
      ? 'Nothing here can be moved, cancelled or demolished.'
      : 'You can cancel construction you started. Only the leader moves weapons and demolishes.';
  };

  const handleCancelSites = async () => {
    const done = sites.flatMap((job) => job.building_id ?? []);
    if (await act('cancel_builds', {job_ids: sites.map((job) => job.id)})) onDone(done);
  };

  const handleConfirmKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape') return;
    // Escape answers the question and leaves the selection as it is
    event.stopPropagation();
    handleKeep();
  };

  const handleDemolish = async () => {
    const done = doomed.map((building) => building.id);
    if (await act('demolish_buildings', {building_ids: done, plot_id: plotId})) onDone(done);
  };

  // The question closes and the focus stays on the bar, rather than going back to the top of the page
  const handleKeep = () => {
    setConfirming(false);
    bar.current?.focus({preventScroll: true});
  };

  // The question takes the focus, so a keyboard player answers it straight away, and the safe answer comes first
  useEffect(() => {
    if (confirming) keepButton.current?.focus({preventScroll: true});
  }, [confirming]);

  // The question names what would go, so it is asked again once that changes
  useEffect(() => setConfirming(false), [doomedKey]);

  if (confirming && doomed.length) {
    return (
      <div onKeyDown={handleConfirmKeyDown} style={{display: 'contents'}}>
        <BulkBar
          barRef={bar}
          label="Confirm demolition"
          note="This cannot be undone, and nothing is refunded."
          text={`Demolish ${tally(
            catalog,
            doomed.map((building) => building.item),
          )}?`}
        >
          <B.BarButton onClick={handleKeep} ref={keepButton} type="button">
            Keep {doomed.length === 1 ? 'it' : 'them'}
          </B.BarButton>
          <B.BarButton $tone="danger" disabled={busy} onClick={handleDemolish} type="button">
            <Trash2 aria-hidden size={16} /> Demolish {count(doomed.length)}
          </B.BarButton>
        </BulkBar>
      </div>
    );
  }

  return (
    <BulkBar
      barRef={bar}
      label="Selected together"
      note={noteFor()}
      text={selectedText(
        catalog,
        buildings.map((building) => building.item),
      )}
    >
      {sites.length > 0 && (
        <B.BarButton disabled={busy} onClick={handleCancelSites} type="button">
          <X aria-hidden size={16} /> Cancel {plural(sites.length, 'construction')}
        </B.BarButton>
      )}
      {weapons.length > 0 && onMove && (
        <B.BarButton disabled={busy || mixed} onClick={() => onMove(weapons.map((unit) => unit.id))} type="button">
          <Move aria-hidden size={16} /> Move {plural(weapons.length, 'weapon')}
        </B.BarButton>
      )}
      {doomed.length > 0 && (
        <B.BarButton disabled={busy} onClick={() => setConfirming(true)} type="button">
          <Trash2 aria-hidden size={16} /> Demolish {count(doomed.length)}
        </B.BarButton>
      )}
      <B.BarButton onClick={onClear} type="button">
        Done
      </B.BarButton>
    </BulkBar>
  );
};
