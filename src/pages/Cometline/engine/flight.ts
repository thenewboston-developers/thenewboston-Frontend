/* eslint-disable no-bitwise */

import {PI, Sky, Star, starX, WIDTH} from './sky';

/**
 * One flight, a tick at a time (60 a second). The whole game is a single button: a tap lets go of the star the comet
 * circles, and in open sky it spends a spark to turn to the nearest star ahead.
 *
 * A flight is fully described by its sky and the ticks between its taps. The server replays exactly that
 * (`thenewboston/cometline/flight.py`) to work out the score and the coins, so any change here must be made there too.
 */

export const TICKS_PER_SECOND = 60;
export const SPEED = 6.5;
export const COINS_PER_SPARK = 10;
export const MAX_SPARKS = 3;
export const MAX_TICKS = 108000;
// How near the edge of a ring a comet has to come in for it to count as a graze
export const GRAZE = 0.75;
export const CHAIN_STEP = 4;
export const MAX_MULTIPLIER = 5;
const COIN_REACH = 17;
const FLIGHT_LIMIT = 62;
// A second tap right after letting go is a slip of the finger, not a decision
const SPARK_DELAY = 6;
const POINTS = 10;
const COIN_POINTS = 5;

export type FlightEvent =
  | {kind: 'burnout' | 'launch'; star: number}
  | {
      chain: number;
      graze: boolean;
      kind: 'catch';
      multiplier: number;
      points: number;
      // How many new stars this catch added: more than one means the comet flew past some
      stars: number;
      star: number;
    }
  | {coin: number; gap: number; kind: 'coin'; value: number; x: number; y: number}
  | {kind: 'spark'; star: number}
  | {kind: 'sparkEarned'}
  | {kind: 'over'; reason: 'hole' | 'lost' | 'time'};

export const getMultiplier = (chain: number) => Math.min(MAX_MULTIPLIER, 1 + Math.floor(chain / CHAIN_STEP));

/** The direction from a star's center after circling it for a number of ticks. */
export const turn = (x: number, y: number, direction: number, lap: number, ticks: number): [number, number] => {
  const half = PI / lap;
  let cosine = (1 - half * half) / (1 + half * half);
  let sine = (2 * half) / (1 + half * half);
  let turnX = 1;
  let turnY = 0;
  for (let left = ticks; left > 0; left >>= 1) {
    if (left & 1) {
      const nextX = turnX * cosine - turnY * sine;
      turnY = turnX * sine + turnY * cosine;
      turnX = nextX;
    }
    const nextCosine = cosine * cosine - sine * sine;
    sine *= 2 * cosine;
    cosine = nextCosine;
  }
  turnY *= direction;
  return [x * turnX - y * turnY, x * turnY + y * turnX];
};

export class Flight {
  bestChain = 0;
  chain = 0;
  coins = 0;
  direction = 1;
  events: FlightEvent[] = [];
  flown = 0;
  grazes = 0;
  orbited = 0;
  over = false;
  phase: 'flying' | 'orbiting' = 'orbiting';
  score = 0;
  readonly sky: Sky;
  skipped = 0;
  sparks = 1;
  // The star the comet circles, or the one it just left
  star = 0;
  // The highest star reached, which is also how many stars the flight has caught or passed
  stars = 0;
  // Coins already picked up, as `gap:coin`
  readonly taken = new Set<string>();
  readonly taps: number[] = [];
  // The clock starts when the comet leaves the first star, so everyone's drifting stars line up
  tick = 0;
  vx = 0;
  vy = 0;
  x = 0;
  y = 0;
  private headingX = 0;
  private headingY = -1;
  private nextSpark = COINS_PER_SPARK;
  private sinceTap = 0;

  constructor(seed: number) {
    this.sky = new Sky(seed);
    this.sky.growTo(6);
    this.place();
  }

  get canSpark() {
    return this.phase === 'flying' && this.sparks > 0 && this.flown >= SPARK_DELAY;
  }

  get started() {
    return this.taps.length > 0;
  }

  /** Whether staying longer has already cost the comet its chain. */
  get lingering() {
    return this.phase === 'orbiting' && this.star > 0 && this.orbited > this.sky.stars[this.star].lap;
  }

  /** The star this comet reaches if it lets go now, or keeps flying as it is, and how it gets there. */
  preview(): {end: [number, number]; hole: boolean; star: number | null} {
    let {vx, vy, x, y} = this;
    let flown = 0;
    if (this.phase === 'orbiting') [vx, vy] = this.launchVelocity();
    else flown = this.flown;
    for (let ahead = 1; flown + ahead <= FLIGHT_LIMIT; ahead += 1) {
      x += vx;
      y += vy;
      if (this.hitsHole(x, y)) return {end: [x, y], hole: true, star: null};
      const star = this.starAt(x, y, this.tick + ahead);
      if (star !== null) return {end: [x, y], hole: false, star};
    }
    return {end: [x, y], hole: false, star: null};
  }

  /** Move one tick, tapping first if asked to. Taps that would do nothing are left out of the record. */
  step(tap = false) {
    if (this.over) return;
    if (tap && this.act()) {
      this.taps.push(this.sinceTap);
      this.sinceTap = 0;
    }
    this.sinceTap += 1;
    if (this.phase === 'orbiting') {
      this.orbited += 1;
      if (this.star > 0) this.tick += 1;
      this.place();
      if (this.star > 0 && this.orbited >= this.sky.stars[this.star].fuse) {
        this.events.push({kind: 'burnout', star: this.star});
        this.launch();
        return;
      }
    } else {
      this.tick += 1;
      this.fly();
    }
    if (this.tick >= MAX_TICKS && !this.over) this.finish('time');
  }

  private act(): boolean {
    if (this.phase === 'orbiting') {
      this.launch();
      return true;
    }
    if (!this.canSpark) return false;
    let nearest = this.star + 1;
    let nearestSquare = Infinity;
    for (let index = this.star + 1; index <= this.star + 5; index += 1) {
      const star = this.sky.stars[index];
      const dx = starX(star, this.tick) - this.x;
      const dy = star.y - this.y;
      const square = dx * dx + dy * dy;
      if (square < nearestSquare) {
        nearest = index;
        nearestSquare = square;
      }
    }
    const star = this.sky.stars[nearest];
    const distance = Math.sqrt(nearestSquare);
    this.vx = (SPEED * (starX(star, this.tick) - this.x)) / distance;
    this.vy = (SPEED * (star.y - this.y)) / distance;
    this.flown = 0;
    this.sparks -= 1;
    this.events.push({kind: 'spark', star: nearest});
    return true;
  }

  private catchStar(index: number) {
    const star = this.sky.stars[index];
    const dx = this.x - starX(star, this.tick);
    const dy = this.y - star.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const cross = dx * this.vy - dy * this.vx;
    const graze = Math.abs(cross) / SPEED >= GRAZE * star.radius;
    const stars = Math.max(0, index - this.stars);
    this.chain = stars > 0 ? this.chain + 1 : 0;
    this.bestChain = Math.max(this.bestChain, this.chain);
    const multiplier = getMultiplier(this.chain);
    // Every star flown past counts twice, and a graze is worth one more star
    const points = stars > 0 ? POINTS * multiplier * (2 * stars - 1 + (graze ? 1 : 0)) : 0;
    this.score += points;
    if (stars > 0) {
      this.stars = index;
      this.skipped += stars - 1;
      if (graze) this.grazes += 1;
    }
    this.direction = cross >= 0 ? 1 : -1;
    this.headingX = dx / distance;
    this.headingY = dy / distance;
    this.orbited = 0;
    this.phase = 'orbiting';
    this.star = index;
    this.sky.growTo(index + 6);
    this.events.push({
      chain: this.chain,
      graze: graze && stars > 0,
      kind: 'catch',
      multiplier,
      points,
      star: index,
      stars,
    });
    this.place();
  }

  private finish(reason: 'hole' | 'lost' | 'time') {
    this.over = true;
    this.events.push({kind: 'over', reason});
  }

  private fly() {
    this.x += this.vx;
    this.y += this.vy;
    this.flown += 1;
    this.takeCoins();
    if (this.hitsHole(this.x, this.y)) {
      this.finish('hole');
      return;
    }
    const star = this.starAt(this.x, this.y, this.tick);
    if (star !== null) this.catchStar(star);
    else if (this.flown >= FLIGHT_LIMIT || this.x < -40 || this.x > WIDTH + 40) this.finish('lost');
  }

  private hitsHole(x: number, y: number): boolean {
    for (let gap = Math.max(0, this.star - 1); gap <= this.star + 5; gap += 1) {
      for (const hole of this.sky.gaps[gap].holes) {
        const dx = x - hole.x;
        const dy = y - hole.y;
        const reach = hole.radius + 5;
        if (dx * dx + dy * dy < reach * reach) return true;
      }
    }
    return false;
  }

  private launch() {
    [this.vx, this.vy] = this.launchVelocity();
    if (this.lingering) this.chain = 0;
    this.flown = 0;
    this.phase = 'flying';
    this.events.push({kind: 'launch', star: this.star});
  }

  private launchVelocity(): [number, number] {
    const [x, y] = this.outward(this.sky.stars[this.star]);
    return [-(SPEED * this.direction * y), SPEED * this.direction * x];
  }

  private outward(star: Star) {
    return turn(this.headingX, this.headingY, this.direction, star.lap, this.orbited);
  }

  private place() {
    const star = this.sky.stars[this.star];
    const [x, y] = this.outward(star);
    this.x = starX(star, this.tick) + star.radius * x;
    this.y = star.y + star.radius * y;
  }

  private starAt(x: number, y: number, tick: number): number | null {
    for (let index = Math.max(0, this.star - 1); index <= this.star + 5; index += 1) {
      if (index !== this.star) {
        const star = this.sky.stars[index];
        const dx = x - starX(star, tick);
        const dy = y - star.y;
        if (dx * dx + dy * dy < star.radius * star.radius) return index;
      }
    }
    return null;
  }

  private takeCoins() {
    for (let gap = Math.max(0, this.star - 1); gap <= this.star + 5; gap += 1) {
      this.sky.gaps[gap].coins.forEach((coin, index) => {
        const dx = this.x - coin.x;
        const dy = this.y - coin.y;
        const key = `${gap}:${index}`;
        if (dx * dx + dy * dy >= COIN_REACH * COIN_REACH || this.taken.has(key)) return;
        this.taken.add(key);
        this.coins += coin.value;
        this.score += COIN_POINTS * coin.value;
        this.events.push({coin: index, gap, kind: 'coin', value: coin.value, x: coin.x, y: coin.y});
        while (this.coins >= this.nextSpark) {
          this.nextSpark += COINS_PER_SPARK;
          if (this.sparks < MAX_SPARKS) {
            this.sparks += 1;
            this.events.push({kind: 'sparkEarned'});
          }
        }
      });
    }
  }
}

/** Fly a recorded flight to its end. */
export const replay = (seed: number, taps: number[]): Flight => {
  const flight = new Flight(seed);
  // The step a tap falls on also moves the comet, so it counts toward the next wait
  let waited = 0;
  for (const wait of taps) {
    for (; waited < wait && !flight.over; waited += 1) flight.step();
    if (flight.over) return flight;
    flight.step(true);
    waited = 1;
  }
  while (!flight.over && flight.started) flight.step();
  return flight;
};
