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
const OpenPlot = ({state}: {state: TribesState}) => {
  const {detail} = usePlotDetail({plotId: 1, state});
  return <span>{detail?.buildings[0]?.health}</span>;
};
beforeEach(() => {
  container = document.createElement('div');
  root = createRoot(container);
  jest.mocked(getTribesPlot).mockReset();
});
afterEach(async () => {
  await act(async () => root.unmount());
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
