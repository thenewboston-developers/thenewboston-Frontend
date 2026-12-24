import {Flight, getMultiplier, replay} from './flight';
import flights from './flights.json';
import {Sky, starX, WIDTH} from './sky';

// The backend keeps the same file and flies the same taps, so both copies of the rules must give these numbers
it.each(flights.map((flown) => [flown.seed, flown] as const))(
  'flies the recorded flight in sky %s exactly as the server does',
  (seed, {taps, ...expected}) => {
    const {bestChain, coins, score, stars, tick, x, y} = replay(seed, taps);
    expect({best_chain: bestChain, coins, score, seed, stars, ticks: tick, x, y}).toEqual(expected);
  },
);

it('makes the same sky for everyone and keeps its stars inside it', () => {
  const sky = new Sky(20261224);
  const again = new Sky(20261224);
  sky.growTo(80);
  again.growTo(80);
  expect(again.stars).toEqual(sky.stars);
  sky.stars.slice(1).forEach((star, index) => {
    expect(star.y).toBeGreaterThan(sky.stars[index].y);
    expect(starX(star, 100)).toBeGreaterThan(star.radius / 2);
    expect(starX(star, 100)).toBeLessThan(WIDTH - star.radius / 2);
  });
});

it('raises the multiplier every four stars, up to five', () => {
  expect([0, 3, 4, 8, 16, 40].map(getMultiplier)).toEqual([1, 1, 2, 3, 5, 5]);
});

it('keeps the clock still until the comet leaves the first star', () => {
  const flight = new Flight(7);
  for (let index = 0; index < 500; index += 1) flight.step(false);
  expect(flight.tick).toBe(0);
  expect(flight.over).toBe(false);
});
