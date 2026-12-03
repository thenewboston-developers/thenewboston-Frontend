import {group, ModelBuilder, pennant, roller} from './kit';
import {barrel, crate, flags, tuft} from './parts';

// A tidy stack of crates and a barrel on a few flagstones, for anything the catalog adds before it has its own model
export const fallback: ModelBuilder = ({color, seed, size}) => {
  const mid = size / 2;
  const big = Math.min(0.62, size * 0.36);
  return group(
    flags(mid - big * 0.9, mid, mid + big * 0.9, mid, big * 1.7, seed + 3),
    crate(big, mid - big * 0.28, 0.02, mid - big * 0.12, 0.06, seed + 1),
    crate(big * 0.72, mid - big * 0.3, 0.02 + big, mid - big * 0.1, -0.2, seed + 2),
    crate(big * 0.62, mid + big * 0.5, 0.02, mid + big * 0.5, 0.5, seed + 4),
    ...barrel(mid + big * 0.52, 0, mid - big * 0.42, {size: big * 2.7}),
    roller(big * 0.2, big * 0.5, 'canvas', mid - big * 0.35, 0.02 + big * 0.2, mid + big * 0.62, 'x', 8),
    tuft(mid + big * 0.95, mid + big * 0.1, seed + 5),
    pennant(color, mid + big * 0.98, 0, mid - big * 0.75, 0.62),
  );
};
