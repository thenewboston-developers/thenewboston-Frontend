// A compass that lies flat on the plot's ground, drawn the way the map's camera sees it. Its needle and letters turn
// with the view, and its two axes run the way the plot's sides do, so each letter stands where the side of the plot it
// names does: the needle's gold end points at the north side.

import {COMPASS_PLATE, compassPoint, SIDE_LETTERS, SIDES} from './compass';
import {Rotation} from './projection';
import * as S from './Styles';

// The dial's radius on the ground, in pixels; the camera draws it half as tall as wide
const DIAL = 21;
// How far from the middle a letter stands, and how far the needle reaches
const LETTER = 32;
const NEEDLE = 16;
// Half the needle's width at its middle
const WAIST = 4.5;
// The plate, measured from its middle
const VIEW_BOX = [-COMPASS_PLATE.width / 2, -COMPASS_PLATE.height / 2, COMPASS_PLATE.width, COMPASS_PLATE.height];

const CompassRose = ({rotation}: {rotation: Rotation}) => {
  const east = compassPoint('east', rotation);
  const north = compassPoint('north', rotation);
  // One half of the needle: from the middle's waist out to its point
  const half = (reach: number) =>
    [
      [north.x * reach, north.y * reach],
      [east.x * WAIST, east.y * WAIST],
      [-east.x * WAIST, -east.y * WAIST],
    ]
      .map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`)
      .join(' ');

  return (
    <S.Compass aria-hidden viewBox={VIEW_BOX.join(' ')}>
      <S.CompassDial cx={0} cy={0} rx={DIAL} ry={DIAL / 2} />
      <S.CompassNeedle $north={false} points={half(-NEEDLE)} />
      <S.CompassNeedle $north points={half(NEEDLE)} />
      {SIDES.map((side) => {
        const at = compassPoint(side, rotation);
        return (
          <S.CompassLetter
            $north={side === 'north'}
            dominantBaseline="central"
            key={side}
            textAnchor="middle"
            x={(at.x * LETTER).toFixed(2)}
            y={(at.y * LETTER).toFixed(2)}
          >
            {SIDE_LETTERS[side]}
          </S.CompassLetter>
        );
      })}
    </S.Compass>
  );
};

export default CompassRose;
