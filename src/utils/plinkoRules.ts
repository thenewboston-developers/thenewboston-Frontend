// Published immutable rules used to validate the catalog, render boards and replay old receipts.
const LEGACY_MULTIPLIERS = [50, 18, 8, 3, 1, 0, 0, 0, 1, 3, 8, 18, 50];
const STANDARD_MULTIPLIERS = [1000, 130, 26, 9, 4, 2, 0.2, 0.2, 0.2, 0.2, 0.2, 2, 4, 9, 26, 130, 1000];

const makeRules = (version: number, multipliers: number[], betIncrement: number) => {
  const rows = multipliers.length - 1;
  const bound = 2 ** rows;
  const weights = [1];
  for (let slot = 1; slot <= rows; slot += 1) weights.push((weights[slot - 1] * (rows - slot + 1)) / slot);
  const returnFifths = multipliers.reduce(
    (sum, multiplier, slot) => sum + Math.round(multiplier * 5) * weights[slot],
    0,
  );
  return {betIncrement, bound, multipliers, returnFifths, rows, rtp: returnFifths / (bound * 5), version, weights};
};

export const PLINKO_RULES = {1: makeRules(1, LEGACY_MULTIPLIERS, 1), 2: makeRules(2, STANDARD_MULTIPLIERS, 5)};
export const getPlinkoRules = (version: number) => PLINKO_RULES[version as keyof typeof PLINKO_RULES];
