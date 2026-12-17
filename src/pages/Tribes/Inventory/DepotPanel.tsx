// The form that sends goods to another country, for showing where the shipping depot opens on the map. It is the one
// place goods leave the country from: out of the player's pack, or out of the country's warehouse or food store. A
// link can hand it the goods to start with, as a stack does when the player asks to send it abroad.

import {useEffect, useMemo, useState} from 'react';

import {TribesPanelProps} from 'types/tribes';

import {closedReason, firstSelection, goods, Selection} from './model';
import * as S from './Styles';
import Transfer from './Transfer';

const DepotPanel = ({
  act,
  busy,
  canPlay,
  now,
  start,
  state,
  tribe,
}: TribesPanelProps & {
  // The goods the form opens on, and where they are taken from
  start?: Selection;
}) => {
  const list = useMemo(() => goods(state, tribe), [state, tribe]);
  const [selection, setSelection] = useState<Selection>(() => start ?? firstSelection(list));
  // Goods handed over start a fresh amount of them and take the player to it
  const request = useMemo(() => (start ? {from: start.from, id: 0} : null), [start]);

  // Other goods handed over while the depot is open take the form's place
  useEffect(() => {
    if (start) setSelection(start);
  }, [start]);

  if (!state.viewer || !tribe) return null;

  // The form lays itself out by the width of this container, as the stores do
  return (
    <S.Inventory>
      <Transfer
        act={act}
        busy={busy}
        closed={closedReason(state, tribe, canPlay, now)}
        goods={list}
        key={state.viewer.has_asset_access === false ? 'pack' : 'all'}
        onSelect={setSelection}
        request={request}
        selection={selection}
        state={state}
        tribe={tribe}
      />
    </S.Inventory>
  );
};

export default DepotPanel;
