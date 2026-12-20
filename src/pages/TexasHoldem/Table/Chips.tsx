import {memo} from 'react';

// Chip colors by value, the way most card rooms use them
const DENOMINATIONS: [number, string, string][] = [
  [1000, '#3f7fe6', '#214a96'],
  [500, '#8b5fe0', '#553498'],
  [100, '#2a2f38', '#0f1216'],
  [25, '#2fae73', '#1b6f48'],
  [5, '#e5484d', '#97252c'],
  [1, '#f4f1e6', '#b9b4a2'],
];
const MAX_CHIPS = 6;
const STEP = 3.1;

/** The chips that make an amount, largest at the bottom, cut down to a short stack that still shows its size. */
export const chipsFor = (amount: number): number[] => {
  const chips: number[] = [];
  let rest = Math.max(0, Math.floor(amount));
  DENOMINATIONS.forEach(([value]) => {
    while (rest >= value && chips.length < 24) {
      chips.push(value);
      rest -= value;
    }
  });
  if (chips.length <= MAX_CHIPS) return chips;
  // Keep the largest chips and one of the smallest, so a big bet still looks different from a small one
  return [...chips.slice(0, MAX_CHIPS - 1), chips[chips.length - 1]];
};

/** A short stack of chips seen from just above the felt. */
const Chips = memo(({amount, className}: {amount: number; className?: string}) => {
  const chips = chipsFor(amount);
  const count = Math.max(chips.length, 1);
  const height = 11 + STEP * (count - 1) + 3;
  return (
    <svg aria-hidden className={className} viewBox={`0 0 22 ${height}`}>
      {(chips.length ? chips : [5]).map((value, level) => {
        const [, face, edge] = DENOMINATIONS.find(([denomination]) => denomination === value)!;
        const y = height - 7.6 - level * STEP;
        return (
          // Chips are told apart by their place in the stack
          // eslint-disable-next-line react/no-array-index-key
          <g key={level}>
            <ellipse cx="11" cy={y + 2.6} fill={edge} rx="10.4" ry="4.7" />
            <rect fill={edge} height="2.6" width="20.8" x="0.6" y={y} />
            <ellipse cx="11" cy={y} fill={face} rx="10.4" ry="4.7" />
            <ellipse
              cx="11"
              cy={y}
              fill="none"
              opacity="0.8"
              rx="8"
              ry="3.3"
              stroke="#ffffff"
              strokeDasharray="2.6 3.2"
              strokeWidth="1.1"
            />
          </g>
        );
      })}
    </svg>
  );
});

Chips.displayName = 'Chips';

export default Chips;
