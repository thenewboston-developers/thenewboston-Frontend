import {TribesPlot} from 'types/tribes';

import {groundOf, outline, SEA, squares} from './terrain';

const plot = (x: number, y: number, terrain: string): TribesPlot => ({
  buildings: [],
  id: y * 100 + x + 1,
  price: 0,
  terrain,
  tribe_id: null,
  x,
  y,
});

test('cells fill as one strip per run of neighbours in a row', () => {
  const cells = [
    {x: 1, y: 0},
    {x: 0, y: 0},
    {x: 3, y: 0},
    {x: 0, y: 1},
  ];
  expect(squares(cells)).toBe('M0 0h2v1h-2zM3 0h1v1h-1zM0 1h1v1h-1z');
});

test('an outline traces only the edges facing out, joined along each line', () => {
  const cells = [
    {x: 0, y: 0},
    {x: 1, y: 0},
  ];
  const inside = (x: number, y: number) => cells.some((cell) => cell.x === x && cell.y === y);
  expect(outline(cells, inside)).toBe('M0 0H2M0 1H2M0 0V1M2 0V1');
  // A neighbour counted as inside, such as the world beyond its edge, leaves that side open
  expect(outline(cells, (x, y) => x < 0 || inside(x, y))).toBe('M0 0H2M0 1H2M2 0V1');
});

test('the sea is shallowest beside land and deepest far from it', () => {
  const ground = groundOf(Array.from({length: 7}, (_, x) => plot(x, 0, x === 0 ? 'land' : 'sea')));
  expect(ground[0].sea).toBe(false);
  expect(ground.slice(1).every((cell) => cell.sea)).toBe(true);
  expect(ground[1].color).toBe(SEA[2]);
  expect(ground[2].color).toBe(SEA[1]);
  expect(ground[6].color).toBe(SEA[0]);
});
