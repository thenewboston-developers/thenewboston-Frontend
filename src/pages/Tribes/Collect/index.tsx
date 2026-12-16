// "Collect" in the game's navigation: shown on every page while goods wait in the country's production buildings. It
// shows what waits and lets a citizen collect one resource across buildings or everything in one go.

import {FormEvent, useEffect, useId, useRef, useState} from 'react';
import {ArrowDownToLine, ArrowRight, TriangleAlert, X} from 'lucide-react';

import {Tribe, TribesAction, TribesState} from 'types/tribes';

import {pluralOf} from '../Activity/describe';
import ItemIcon from '../art/ItemIcon';
import {count, label} from '../common';
import {goodsName, PLACE_NAMES} from '../Inventory/model';

import {ReadyGood, ReadyStore, readyToCollect} from './ready';
import * as S from './Styles';

// Where each good came from: "in 2 lumber camps"
const source = (good: ReadyGood) => {
  if (!good.building) return `in ${count(good.buildings)} buildings`;
  const name = label(good.building).toLowerCase();
  return good.buildings === 1 ? `in one ${name}` : `in ${count(good.buildings)} ${pluralOf(good.building)}`;
};

// What a store can take of what waits for it, said only when that is not all of it
const roomNote = ({room, store, waiting}: ReadyStore) => {
  const name = `The ${PLACE_NAMES[store].toLowerCase()}`;
  if (room <= 0) return `${name} is full, so its goods stay in the buildings. Use or sell goods to make room.`;
  if (room < waiting) return `${name} has room for ${count(room)} of the ${count(waiting)} waiting for it.`;
  return null;
};

type ResourceSelection = {
  item: string;
  quantity: number;
};

const ResourceRow = ({
  busy,
  good,
  onCollect,
  room,
}: {
  busy: boolean;
  good: ReadyGood;
  onCollect: (selection: ResourceSelection) => void;
  room: number;
}) => {
  // Follow live production until the player types. Always send the number shown, even if more arrives in transit.
  const [draft, setDraft] = useState<string | null>(null);
  const limit = Math.min(good.quantity, room);
  const name = goodsName(good.item);
  const quantity = Number(draft ?? limit);
  const valid = Number.isInteger(quantity) && quantity >= 1 && quantity <= limit;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!busy && valid) onCollect({item: good.item, quantity});
  };

  return (
    <li>
      <ItemIcon item={good.item} size={30} />
      <div>
        <strong>{goodsName(good.item, good.quantity)}</strong>
        <small>
          {source(good)}
          <ArrowRight aria-hidden size={11} />
          <span className="sr-only">into the</span>
          {PLACE_NAMES[good.store].toLowerCase()}
        </small>
      </div>
      {good.full > 0 && (
        <S.Stopped>
          <TriangleAlert aria-hidden size={11} />
          {good.full === good.buildings ? 'Stopped' : `${count(good.full)} stopped`}
        </S.Stopped>
      )}
      {limit > 0 && (
        <S.Quantity onSubmit={handleSubmit}>
          <S.Amount
            aria-invalid={!valid}
            aria-label={`Quantity of ${name}`}
            disabled={busy}
            inputMode="numeric"
            max={limit}
            min={1}
            onChange={(event) => setDraft(event.target.value)}
            onFocus={(event) => event.target.select()}
            required
            step={1}
            type="number"
            value={draft ?? limit}
          />
          <S.Button
            $size="small"
            $variant="ghost"
            aria-label={`Set maximum for ${name}, ${count(limit)}`}
            disabled={busy}
            onClick={() => setDraft(null)}
            type="button"
          >
            Max {count(limit)}
          </S.Button>
          <S.Button $secondary aria-label={`Collect ${name}`} disabled={busy || !valid} type="submit">
            Collect
          </S.Button>
        </S.Quantity>
      )}
    </li>
  );
};

const Collect = ({
  act,
  busy,
  go,
  state,
  tribe,
}: {
  act: TribesAction;
  busy: boolean;
  go?: (section: string) => void;
  state: TribesState;
  tribe: Tribe;
}) => {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const heading = useId();
  const panelId = useId();
  const ready = readyToCollect(state, tribe);
  const notes = ready.stores.map(roomNote).filter(Boolean);
  const root = useRef<HTMLDivElement>(null);

  // The panel closes on a press anywhere else, or on Escape, which gives the focus back to the button
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (!ready.total) return null;

  const handleCollect = async (selection?: ResourceSelection) => {
    const success = selection ? await act('collect_resource', selection) : await act('collect_all');
    if (success) {
      setOpen(false);
      button.current?.focus();
    }
  };

  const handleStores = () => {
    setOpen(false);
    go?.('inventory');
  };

  return (
    <S.Collect ref={root}>
      <S.Trigger
        $stopped={ready.full > 0}
        aria-controls={panelId}
        aria-expanded={open}
        aria-label={`Collect: ${count(ready.total)} goods waiting in your buildings`}
        onClick={() => setOpen(!open)}
        ref={button}
        type="button"
      >
        <ArrowDownToLine aria-hidden size={16} />
        <span>Collect</span>
        <S.Count aria-hidden>{count(ready.total)}</S.Count>
      </S.Trigger>
      {open && (
        <S.CollectPanel aria-labelledby={heading} id={panelId} role="dialog">
          <S.PanelHead>
            <h3 id={heading}>Ready to collect</h3>
            <S.Close aria-label="Close" onClick={() => setOpen(false)} type="button">
              <X aria-hidden size={15} />
            </S.Close>
          </S.PanelHead>
          <S.Explain>
            Choose how much of one resource to collect across all buildings. The fullest buildings empty first.
          </S.Explain>
          <S.Button $block disabled={busy || ready.blocked} onClick={() => handleCollect()} type="button">
            <ArrowDownToLine aria-hidden size={15} />
            Collect everything
          </S.Button>
          {notes.map((note) => (
            <S.Room key={note}>{note}</S.Room>
          ))}
          <S.Goods>
            {ready.goods.map((good) => (
              <ResourceRow
                busy={busy}
                good={good}
                key={good.item}
                onCollect={handleCollect}
                room={ready.stores.find(({store}) => store === good.store)?.room ?? 0}
              />
            ))}
          </S.Goods>
          {go && (
            <S.Button $block $secondary onClick={handleStores} type="button">
              Warehouse and food store
            </S.Button>
          )}
        </S.CollectPanel>
      )}
    </S.Collect>
  );
};

export default Collect;
