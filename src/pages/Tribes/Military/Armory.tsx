// The armory: the country's finished weapons and defenses that stand nowhere yet, as cards. Picking a card puts one of
// its kind in the leader's hand, and the plot map takes it from there, the way the build menu hands over a building.

import {MouseEvent, useId} from 'react';

import {TribesState, TribesUnit} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, label, plural} from '../common';
import {footprintLabel, footprintText} from '../PlotMap/model';
import {usePickInput} from '../PlotMap/usePickInput';
import * as S from '../Styles';
import * as W from '../World/Styles';

import {ArmoryGroup} from './model';

type Catalog = TribesState['catalog'];

// What a weapon or defense does, in the few words a card has room for
export const strength = (catalog: Catalog, item: string) => {
  const weapon = catalog.units[item];
  if (!weapon) return `${count(catalog.defenses[item] ?? 0)} defense`;
  return `${count(weapon.damage)} damage, range ${plural(weapon.range, 'plot')}`;
};

const Armory = ({
  blockers,
  groups,
  held,
  onPick,
  state,
}: {
  // Why a kind cannot be placed anywhere right now, by item. A kind missing from it can be.
  blockers: Record<string, string>;
  groups: ArmoryGroup[];
  // The weapon or defense in the leader's hand
  held?: TribesUnit;
  // A card was picked, with what picked it: 'key', 'mouse', 'pen' or 'touch'. Picking the card in hand puts it back.
  onPick: (unit: TribesUnit, input: string) => void;
  state: TribesState;
}) => {
  const {catalog} = state;
  const headingId = useId();
  const pickInput = usePickInput();

  const handlePick = (event: MouseEvent<HTMLButtonElement>, group: ArmoryGroup, blocked: boolean) => {
    if (blocked) return;
    // The one in hand, so that picking its card again puts it back, or else the first that waits
    const unit = group.units.find((entry) => entry.id === held?.id) ?? group.units[0];
    onPick(unit, pickInput.inputOf(event));
  };

  const renderGroup = (group: ArmoryGroup) => {
    const {item, units} = group;
    const blocker = blockers[item];
    const [{size}] = units;
    const weapon = catalog.units[item];
    const purpose = weapon
      ? `Reaches ${plural(weapon.range, 'plot')} over land and sea.`
      : 'Blocks incoming damage in the Great War.';
    return (
      <W.Slot key={item}>
        <W.Option
          $blocked={!!blocker}
          aria-disabled={!!blocker}
          aria-label={`${label(item)}: ${footprintText(size)}, ${strength(catalog, item)}. ${count(
            units.length,
          )} in the armory.${blocker ? ` ${blocker}` : ''}`}
          aria-pressed={units.some((entry) => entry.id === held?.id)}
          onClick={(event) => handlePick(event, group, !!blocker)}
          type="button"
        >
          <W.OptionTop>
            <ItemIcon item={item} size={34} />
            <W.OptionName>
              <strong>
                {label(item)}
                {units.length > 1 ? ` × ${count(units.length)}` : ''}
              </strong>
              <small>
                {footprintLabel(size)} ·{' '}
                {weapon ? `${count(weapon.damage)} damage` : `${count(catalog.defenses[item] ?? 0)} defense`}
              </small>
            </W.OptionName>
          </W.OptionTop>
          <W.OptionNote>{blocker ? <W.OptionProblem>{blocker}</W.OptionProblem> : purpose}</W.OptionNote>
        </W.Option>
      </W.Slot>
    );
  };

  return (
    <W.Menu aria-labelledby={headingId} data-armory>
      <h3 id={headingId}>Armory</h3>
      <S.Hint>Pick a weapon or defense, then choose its spot on the plot. It can be moved again later.</S.Hint>
      <W.Shelf aria-labelledby={headingId} onPointerDownCapture={pickInput.onPointerDownCapture} role="group">
        {groups.map(renderGroup)}
      </W.Shelf>
    </W.Menu>
  );
};

export default Armory;
