import {CasinoBet} from 'types/casino';
import {getPlinkoRules, PLINKO_RULES} from 'utils/plinkoRules';

export const MULTIPLIERS = PLINKO_RULES[1].multipliers;
export const EXIT_WEIGHTS = PLINKO_RULES[1].weights;
export const BEAM_DURATION = 2400;
export const MAX_BEAMS = 8;

export interface Point {
  x: number;
  y: number;
}

export const CENTER = 350;
export const EXIT_RADIUS = 305;

export const isPlinkoResult = (bet: CasinoBet | null): bet is CasinoBet & {result: {path: number[]; slot: number}} =>
  !!bet &&
  bet.game === 'plinko' &&
  !!getPlinkoRules(bet.rules_version) &&
  bet.status === 'settled' &&
  bet.result.path?.length === getPlinkoRules(bet.rules_version).rows &&
  bet.result.path.every((direction) => direction === 0 || direction === 1) &&
  bet.result.slot === bet.result.path.reduce<number>((sum, direction) => sum + direction, 0) &&
  bet.result.multiplier === getPlinkoRules(bet.rules_version).multipliers[bet.result.slot];

export const crystalRadius = (turns: number, ring: number) => 28 + (232 * ring) / turns;

// Every clockwise turn moves the beam one exit farther around the rim than a counterclockwise turn.
// The angle depends on the total number of turns, so older receipts keep their own lattice.
export const crystalPoint = (
  turns: number,
  ring: number,
  clockwise: number,
  radius = crystalRadius(turns, ring),
): Point => {
  const angle = ((2 * clockwise - ring) * Math.PI) / (turns + 1);
  return {x: CENTER + radius * Math.sin(angle), y: CENTER - radius * Math.cos(angle)};
};

export const pathPoints = (path: number[]): Point[] => {
  let clockwise = 0;
  const points = [{x: CENTER, y: CENTER}, crystalPoint(path.length, 0, 0)];
  path.forEach((direction, index) => {
    clockwise += direction;
    points.push(crystalPoint(path.length, index + 1, clockwise));
  });
  return points;
};

export const beamPosition = (points: Point[], progress: number): Point => {
  const step = Math.max(0, Math.min(1, progress)) * (points.length - 1);
  const index = Math.min(Math.floor(step), points.length - 2);
  const fraction = step - index;
  const from = points[index];
  const to = points[index + 1];
  return {x: from.x + (to.x - from.x) * fraction, y: from.y + (to.y - from.y) * fraction};
};

export const exitColor = (multiplier: number) => {
  if (multiplier >= 18) return '#ff93d5';
  if (multiplier >= 3) return '#b9a5ff';
  if (multiplier >= 1) return '#5fe7ff';
  return '#334071';
};
