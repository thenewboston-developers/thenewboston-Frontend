import {memo, PointerEvent} from 'react';
import {ArrowLeft, ArrowRight, Hammer, Tag} from 'lucide-react';

import ItemIcon from '../art/ItemIcon';
import {count, label} from '../common';

import {Good, Place, PLACE_NAMES, Side, Stack, stackCounts, stackKey} from './model';
import * as S from './Styles';
import {useDelta} from './useDelta';

const COMPACT = new Intl.NumberFormat('en', {maximumFractionDigits: 1, notation: 'compact'});

// A count short enough for the corner of a pocket or a crate: "2,030", then "125K"
const short = (value: number) => (value < 100000 ? count(value) : COMPACT.format(value));

// One good in one place: a pocket of the pack, a crate on the warehouse's shelves or a sack in the food store. Its
// count is the goods free to use or move, and goods in sell listings or set aside for work hang on it as tags. A spot
// the place holds nothing in stays on the shelf, so the player sees what could stand there.
const Spot = ({
  carried,
  good,
  onPick,
  onPress,
  onQuick,
  picked,
  place,
  quick,
  side,
}: {
  carried: boolean;
  good: Good;
  onPick: (stack: Stack) => void;
  onPress?: (event: PointerEvent<HTMLElement>, stack: Stack) => void;
  onQuick: (stack: Stack) => void;
  picked: boolean;
  place: Place;
  // What one click on the quick button does, or null when the stack cannot be sent across right now
  quick: string | null;
  side: Side;
}) => {
  const {free, listed, reserved} = stackCounts(good, side);
  const delta = useDelta(free);
  const empty = free + listed + reserved === 0;
  const name = label(good.item);
  const stack: Stack = {item: good.item, side};
  const where = place === 'pack' ? 'my pack' : `the ${PLACE_NAMES[place].toLowerCase()}`;
  const summary = [
    empty ? `none in ${where}` : `${count(free)} in ${where}`,
    listed > 0 && `${count(listed)} listed for sale`,
    reserved > 0 && `${count(reserved)} set aside for work`,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <S.Spot data-slot={stackKey(stack)}>
      <S.Tile
        $carried={carried}
        $place={place}
        aria-expanded={picked}
        aria-haspopup="dialog"
        aria-label={`${name}: ${summary}`}
        onClick={() => onPick(stack)}
        onPointerDown={free > 0 && onPress ? (event) => onPress(event, stack) : undefined}
        type="button"
      >
        <S.TileBox $empty={empty} $picked={picked} $place={place}>
          <S.TileArt $empty={empty} $place={place}>
            <ItemIcon item={good.item} size={place === 'pack' ? 42 : 38} />
          </S.TileArt>
          {!empty && <S.TileCount $none={!free}>{short(free)}</S.TileCount>}
          {listed + reserved > 0 && (
            <S.TileTags $place={place} aria-hidden>
              {listed > 0 && (
                <span data-kind="listed">
                  <Tag size={9} strokeWidth={2.6} />
                  {short(listed)}
                </span>
              )}
              {reserved > 0 && (
                <span data-kind="reserved">
                  <Hammer size={9} strokeWidth={2.6} />
                  {short(reserved)}
                </span>
              )}
            </S.TileTags>
          )}
          {delta && (
            <S.Delta $gain={delta.amount > 0} aria-hidden key={delta.id}>
              {delta.amount > 0 ? '+' : '−'}
              {count(Math.abs(delta.amount))}
            </S.Delta>
          )}
        </S.TileBox>
        <S.TileName $empty={empty} $place={place}>
          {name}
        </S.TileName>
      </S.Tile>
      {quick && (
        <S.Quick aria-label={quick} onClick={() => onQuick(stack)} title={quick} type="button">
          {side === 'pack' ? (
            <ArrowRight aria-hidden size={15} strokeWidth={2.8} />
          ) : (
            <ArrowLeft aria-hidden size={15} strokeWidth={2.8} />
          )}
        </S.Quick>
      )}
    </S.Spot>
  );
};

export default memo(Spot);
