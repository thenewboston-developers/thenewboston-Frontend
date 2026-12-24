/* eslint-disable no-bitwise */

/**
 * A sky grows one star at a time from its seed, so everyone who flies it meets the same stars, coins and dark holes.
 *
 * The server grows the same sky to check every flight (`thenewboston/cometline/sky.py`). Both sides must draw the
 * same random numbers in the same order and use only + - * / and square roots, which every machine rounds alike.
 * Sines, cosines and powers are not, so they never appear here.
 */

export const PI = 3.141592653589793;
export const WIDTH = 360;
// The nearest a star's center comes to either edge of the sky
const MARGIN = 72;

export interface Star {
  // How far the star drifts to either side of its place, and in how many ticks it comes back
  amplitude: number;
  // The ticks before the star burns out and lets go. The first star never does.
  fuse: number;
  // The ticks one trip around the star takes
  lap: number;
  period: number;
  phase: number;
  radius: number;
  x: number;
  y: number;
}

export interface Coin {
  value: number;
  x: number;
  y: number;
}

export interface Hole {
  radius: number;
  x: number;
  y: number;
}

// Whatever lies between a star and the one before it
export interface Gap {
  coins: Coin[];
  holes: Hole[];
}

/** Where a drifting star's center is after a number of ticks: a swing that slows down before it turns around. */
export const starX = (star: Star, tick: number): number => {
  if (star.amplitude === 0) return star.x;
  const place = ((tick + star.phase) % star.period) / star.period;
  const swing = place < 0.5 ? 4 * place - 1 : 3 - 4 * place;
  return star.x + star.amplitude * swing * (1.5 - 0.5 * swing * swing);
};

export class Sky {
  readonly gaps: Gap[] = [{coins: [], holes: []}];
  readonly stars: Star[] = [];
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0 || 1;
    // Small seeds start with small numbers: let them mix first
    for (let round = 0; round < 12; round += 1) this.random();
    this.stars.push({amplitude: 0, fuse: 0, lap: 150, period: 1, phase: 0, radius: 56, x: WIDTH / 2, y: 0});
  }

  /** Make sure the sky reaches at least this star. */
  growTo(index: number) {
    while (this.stars.length <= index) this.grow();
  }

  private addCoins(previous: Star, star: Star, index: number) {
    const gap = this.gaps[index];
    const kind = this.random();
    if (kind < 0.5) {
      // A trail of coins along a line the comet can really fly: off one side of the last star, toward the next.
      // Half of them end at the very edge of the next star, so taking them all means grazing it.
      const side = this.random() < 0.5 ? -1 : 1;
      const bend = this.random() < 0.5 ? 0 : 0.86;
      const wanted = 3 + Math.floor(this.random() * 3);
      const dx = star.x - previous.x;
      const dy = star.y - previous.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const startX = previous.x + (side * previous.radius * dy) / distance;
      const startY = previous.y - (side * previous.radius * dx) / distance;
      const endX = star.x + (side * bend * star.radius * dy) / distance;
      const endY = star.y - (side * bend * star.radius * dx) / distance;
      const lineX = endX - startX;
      const lineY = endY - startY;
      const length = Math.sqrt(lineX * lineX + lineY * lineY);
      const room = length - 24 - star.radius * Math.sqrt(1 - bend * bend) - 10;
      const count = Math.min(wanted, Math.floor(room / 21) + 1);
      if (room > 0) {
        for (let coin = 0; coin < count; coin += 1) {
          const along = (24 + coin * 21) / length;
          gap.coins.push({value: 1, x: startX + lineX * along, y: startY + lineY * along});
        }
      }
    } else if (kind < 0.72 && index >= 5) {
      // A big coin halfway along the shortcut that skips the last star, where that star leaves the way open
      const origin = this.stars[index - 2];
      const dx = star.x - origin.x;
      const dy = star.y - origin.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const offset = Math.abs((previous.x - origin.x) * dy - (previous.y - origin.y) * dx) / distance;
      if (offset > previous.radius + previous.amplitude + 6 && distance < 370) {
        gap.coins.push({value: 5, x: origin.x + dx / 2, y: origin.y + dy / 2});
      }
    }
  }

  private addHole(previous: Star, star: Star, index: number, depth: number) {
    if (this.random() >= 0.24 + 0.26 * depth) return;
    const along = 0.36 + this.random() * 0.28;
    const side = this.random() < 0.5 ? -1 : 1;
    const radius = 10 + this.random() * 4;
    const dx = star.x - previous.x;
    const dy = star.y - previous.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const aside = side * (star.radius * 0.6 + 22 + this.random() * 24);
    const x = previous.x + dx * along + (aside * dy) / distance;
    const y = previous.y + dy * along - (aside * dx) / distance;
    if (x < 14 || x > WIDTH - 14) return;
    // A hole never touches a ring, so circling a star is always safe
    const isClear = [previous, star].every((near) => {
      const nearX = x - near.x;
      const nearY = y - near.y;
      const reach = near.radius + near.amplitude + radius + 8;
      return nearX * nearX + nearY * nearY > reach * reach;
    });
    if (isClear) this.gaps[index].holes.push({radius, x, y});
  }

  private grow() {
    const index = this.stars.length;
    const previous = this.stars[index - 1];
    // How deep into the sky this star is: 0 at the start, halfway at 40 stars, never quite 1
    const depth = index / (index + 40);
    const radius = 56 - 32 * depth + (this.random() - 0.5) * 8;
    const distance = Math.max(128 + 80 * depth + (this.random() - 0.5) * 28, previous.radius + radius + 22);
    const reach = distance * 0.8;
    const low = Math.max(MARGIN, previous.x - reach);
    const high = Math.min(WIDTH - MARGIN, previous.x + reach);
    const x = low + this.random() * (high - low);
    const y = previous.y + Math.sqrt(distance * distance - (x - previous.x) * (x - previous.x));

    let amplitude = 0;
    let period = 1;
    let phase = 0;
    if (index >= 8 && this.random() < 0.2 + 0.25 * depth) {
      amplitude = Math.min(18 + this.random() * 30, x - 46, WIDTH - 46 - x);
      period = 230 + Math.floor(this.random() * 110);
      phase = Math.floor(this.random() * period);
    }

    // The last star turns at the speed that leaves this many ticks to let go and still reach this one
    const ticksToLetGo = 4 + 17 / (1 + index / 20);
    previous.lap = Math.min(210, Math.max(76, Math.floor((ticksToLetGo * PI * distance) / radius)));
    if (index > 1) previous.fuse = Math.floor(previous.lap * (4 - 2.4 * depth));

    const star = {amplitude, fuse: 0, lap: 150, period, phase, radius, x, y};
    this.stars.push(star);
    this.gaps.push({coins: [], holes: []});
    if (index >= 2) this.addCoins(previous, star, index);
    if (index >= 16) this.addHole(previous, star, index, depth);
  }

  private random(): number {
    let {state} = this;
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    this.state = state >>> 0;
    return this.state / 4294967296;
  }
}
