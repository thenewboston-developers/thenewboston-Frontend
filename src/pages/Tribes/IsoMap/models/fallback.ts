import {box, group, ModelBuilder, pennant} from './kit';

// A tidy stack of crates for anything the catalog adds before it has its own model
export const fallback: ModelBuilder = ({color, size}) =>
  group(
    box(size * 0.5, 0.36, size * 0.5, 'plank', size / 2, 0, size / 2),
    box(size * 0.3, 0.26, size * 0.3, 'woodLight', size / 2 - 0.05, 0.36, size / 2 + 0.04),
    pennant(color, size / 2 + size * 0.28, 0, size / 2 - size * 0.2, 0.6),
  );
