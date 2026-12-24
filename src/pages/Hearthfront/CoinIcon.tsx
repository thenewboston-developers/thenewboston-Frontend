import {createLucideIcon} from 'lucide-react';

// Lucide Coins geometry (ISC), with the denomination strokes omitted.
export const CoinIcon = createLucideIcon('Coins', [
  ['circle', {cx: '8', cy: '8', r: '6', key: 'front-coin'}],
  ['path', {d: 'M18.09 10.37A6 6 0 1 1 10.34 18', key: 'back-coin'}],
]);
