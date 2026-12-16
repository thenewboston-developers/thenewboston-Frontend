// "Collect" in the game's navigation: shown on every page while goods wait in the country's production buildings. It
// opens a short account of what waits, where it goes and why it matters, and collects everything in one go.

import {useEffect, useId, useRef, useState} from 'react';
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

  // Every building is collected from, each into the store it feeds
  const handleCollect = async () => {
    if (await act('collect_all')) {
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
            Production buildings make goods by themselves and keep them until a citizen collects them into the warehouse
            or the food store. A full building stops making more until it is collected from.
          </S.Explain>
          <S.Goods>
            {ready.goods.map((good) => (
              <li key={good.item}>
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
              </li>
            ))}
          </S.Goods>
          {notes.map((note) => (
            <S.Room key={note}>{note}</S.Room>
          ))}
          <S.PanelActions>
            <S.Button disabled={busy || ready.blocked} onClick={handleCollect} type="button">
              <ArrowDownToLine aria-hidden size={15} />
              Collect everything
            </S.Button>
            {go && (
              <S.Button $secondary onClick={handleStores} type="button">
                Warehouse and food store
              </S.Button>
            )}
          </S.PanelActions>
        </S.CollectPanel>
      )}
    </S.Collect>
  );
};

export default Collect;
