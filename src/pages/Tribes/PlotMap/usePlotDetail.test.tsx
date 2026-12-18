import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {getTribesPlot} from 'api/tribes';
import {TribesPlotDetail, TribesState} from 'types/tribes';

import {testState} from '../testState';

import {usePlotDetail} from './usePlotDetail';

jest.mock('api/tribes', () => ({getTribesPlot: jest.fn()}));
jest.mock('../useTribes', () => ({errorMessage: () => 'Could not load plot.'}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const OpenPlot = ({plotId = 1, state}: {plotId?: number; state: TribesState}) => {
  const {detail, loading, reload} = usePlotDetail({plotId, state});
  return (
    <button aria-busy={loading} onClick={reload}>
      {detail?.plot.id} {detail?.buildings[0]?.health}
    </button>
  );
};
const render = async (state: TribesState, plotId = 1) =>
  act(async () => root.render(<OpenPlot plotId={plotId} state={state} />));
const signal = (index: number) => jest.mocked(getTribesPlot).mock.calls[index][2]!;
const wait = async (milliseconds: number) =>
  act(async () => {
    jest.advanceTimersByTime(milliseconds);
  });
const detailFor = (state: TribesState): TribesPlotDetail => ({
  buildings: [],
  plot: state.plots[0],
  tile_size: 16,
  tiles: [],
});

const slowRead = (state: TribesState, milliseconds: number) => () =>
  new Promise<TribesPlotDetail>((resolve) => {
    setTimeout(() => resolve(detailFor(state)), milliseconds);
  });

beforeEach(() => {
  jest.useFakeTimers();
  container = document.createElement('div');
  root = createRoot(container);
  jest.mocked(getTribesPlot).mockReset();
});
afterEach(async () => {
  await act(async () => root.unmount());
  jest.useRealTimers();
});

test('refreshes health and target pins immediately within the same server minute', async () => {
  const state = testState();
  state.units = [
    {
      armed: true,
      controller_id: 1,
      health: 80,
      id: 21,
      item: 'catapult',
      max_health: 80,
      plot_id: 1,
      quantity: 1,
      size: 3,
      tribe_id: 1,
      x: 0,
      y: 0,
    },
  ];
  const detail: TribesPlotDetail = {
    buildings: [
      {
        capacity: 0,
        health: 80,
        id: 21,
        item: 'catapult',
        level: 1,
        max_health: 80,
        rate: 0,
        size: 3,
        status: 'ready',
        x: 0,
        y: 0,
      },
    ],
    plot: state.plots[0],
    tile_size: 16,
    tiles: [],
  };
  jest.mocked(getTribesPlot).mockResolvedValue(detail);
  await act(async () => root.render(<OpenPlot state={state} />));
  expect(container).toHaveTextContent('80');
  state.units[0] = {...state.units[0], health: 0, targeted: true};
  jest.mocked(getTribesPlot).mockResolvedValue({...detail, buildings: [{...detail.buildings[0], health: 0}]});
  await act(async () => root.render(<OpenPlot state={{...state, server_time: '2026-12-10T12:00:15Z'}} />));
  expect(getTribesPlot).toHaveBeenCalledTimes(2);
  expect(container).toHaveTextContent('0');
});

test('an unchanged minute tick lets a slow plot finish and the next minute refreshes it normally', async () => {
  const state = testState();
  jest.mocked(getTribesPlot).mockImplementation(slowRead(state, 4000));
  await render({...state, server_time: '2026-12-10T12:00:57Z'});
  await wait(3000);
  await render({...state, server_time: '2026-12-10T12:01:00Z'});
  expect(signal(0).aborted).toBe(false);
  expect(getTribesPlot).toHaveBeenCalledTimes(1);
  await wait(1000);
  expect(container).toHaveTextContent('1');
  expect(container.firstChild).toHaveAttribute('aria-busy', 'false');
  await wait(59000);
  await render({...state, server_time: '2026-12-10T12:02:00Z'});
  expect(getTribesPlot).toHaveBeenCalledTimes(2);
});

test('a request stalled for a full refresh interval can be replaced', async () => {
  const state = testState();
  jest
    .mocked(getTribesPlot)
    .mockImplementationOnce(() => new Promise(() => {}))
    .mockResolvedValue(detailFor(state));
  await render(state);
  await wait(60000);
  await render({...state, server_time: '2026-12-10T12:01:00Z'});
  expect(signal(0).aborted).toBe(true);
  expect(getTribesPlot).toHaveBeenCalledTimes(2);
  expect(container).toHaveTextContent('1');
});

test('a change, manual reload and another selection supersede the pending read immediately', async () => {
  const state = testState();
  jest.mocked(getTribesPlot).mockImplementation(slowRead(state, 1000));
  await render(state);
  state.plots[0].buildings.push('farm');
  await render(state);
  expect(signal(0).aborted).toBe(true);
  await act(async () => container.querySelector('button')!.click());
  expect(signal(1).aborted).toBe(true);
  await wait(500);
  await render(state, 2);
  expect(signal(2).aborted).toBe(true);
  await wait(500);
  // The three obsolete responses cannot clear the new request or publish stale data.
  await render({...state, server_time: '2026-12-10T12:01:00Z'}, 2);
  expect(getTribesPlot).toHaveBeenCalledTimes(4);
  expect(container.firstChild).toHaveAttribute('aria-busy', 'true');
  expect(container).not.toHaveTextContent('1');
  await act(async () => root.render(null));
  expect(signal(3).aborted).toBe(true);
});

test('a change of country, viewer, access or tournament invalidates the previous reading', async () => {
  const state = testState();
  jest
    .mocked(getTribesPlot)
    .mockResolvedValueOnce(detailFor(state))
    .mockImplementation(() => new Promise(() => {}));
  await render(state);
  expect(container).toHaveTextContent('1');
  await act(async () => container.querySelector('button')!.click());
  state.viewer!.tribe_id = 2;
  await render(state);
  expect(signal(1).aborted).toBe(true);
  expect(container).not.toHaveTextContent('1');
  state.viewer!.id = 3;
  await render(state);
  expect(signal(2).aborted).toBe(true);
  state.viewer!.has_asset_access = false;
  await render(state);
  expect(signal(3).aborted).toBe(true);
  await render({...state, tournament: {...state.tournament, id: 2}});
  expect(signal(4).aborted).toBe(true);
  expect(getTribesPlot).toHaveBeenLastCalledWith(2, 1, expect.any(AbortSignal));
});
