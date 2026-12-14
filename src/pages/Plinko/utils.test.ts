import {beamPosition, CENTER, EXIT_WEIGHTS, MULTIPLIERS, pathPoints} from './utils';

it.each([12, 16])('routes every possible %i-turn path to its recorded exit on the rim', (turns) => {
  const angles = Array.from({length: turns + 1}, (_, slot) => ((slot - turns / 2) * 2 * Math.PI) / (turns + 1));
  let maximumError = 0;
  for (let draw = 0; draw < 2 ** turns; draw += 1) {
    const path = Array.from({length: turns}, (_, index) => Math.floor(draw / 2 ** (turns - 1 - index)) % 2);
    const slot = path.reduce((sum, direction) => sum + direction, 0);
    const points = pathPoints(path);
    const {x, y} = beamPosition(points, 1);
    maximumError = Math.max(maximumError, Math.abs(Math.atan2(x - CENTER, CENTER - y) - angles[slot]));
  }
  expect(maximumError).toBeLessThan(1e-10);
});

it('begins at the source and turns clockwise on a one, counterclockwise on a zero', () => {
  const points = pathPoints([1, 0, 0, 1, 1, 0, 0, 1]);
  expect(beamPosition(points, 0)).toEqual({x: CENTER, y: CENTER});
  expect(points[2].x).toBeGreaterThan(CENTER);
  expect(points[3].x).toBe(CENTER);
  expect(points[4].x).toBeLessThan(CENTER);
  expect(beamPosition(points, 1)).toEqual({x: CENTER, y: CENTER - 260});
});

it('discloses the exact binomial probabilities and expected whole-TNB payout', () => {
  expect(EXIT_WEIGHTS.reduce((sum, weight) => sum + weight, 0)).toBe(4096);
  expect(MULTIPLIERS.reduce((sum, multiplier, slot) => sum + multiplier * EXIT_WEIGHTS[slot], 0)).toBe(3898);
});
