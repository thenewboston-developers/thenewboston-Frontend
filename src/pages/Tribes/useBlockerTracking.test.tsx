import {act, StrictMode} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {captureAnalyticsEvent} from 'utils/analytics';

import useBlockerTracking, {BlockerReason} from './useBlockerTracking';

jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const events = () => (captureAnalyticsEvent as jest.Mock).mock.calls;
const Control = ({
  conditions,
  scope = 'recipe',
  tournamentId = 1,
  visible = true,
}: {
  conditions: Partial<Record<BlockerReason, boolean>>;
  scope?: string;
  tournamentId?: number;
  visible?: boolean;
}) => {
  const remedy = useBlockerTracking({action: 'queue_job', conditions, screen: 'work', scope, tournamentId, visible});
  return (
    <button onClick={() => remedy('pack_full', 'open_storage')} type="button">
      Make room
    </button>
  );
};
const render = async (props: Parameters<typeof Control>[0]) => {
  await act(async () =>
    root.render(
      <StrictMode>
        <Control {...props} />
      </StrictMode>,
    ),
  );
};

beforeEach(() => {
  jest.clearAllMocks();
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

it('deduplicates polling, rerenders and StrictMode; each cleared then recurring condition starts a new episode', async () => {
  await render({conditions: {pack_full: true, queue_full: true}});
  await render({conditions: {pack_full: true, queue_full: true}});
  expect(events()).toHaveLength(2);
  await render({conditions: {pack_full: false, queue_full: true}});
  await render({conditions: {pack_full: false, queue_full: true}});
  expect(events()).toHaveLength(3);
  expect(events()[2]).toEqual([
    'game_blocker_resolved',
    {
      activity_type: 'observation',
      action: 'queue_job',
      game: 'tribes',
      reason: 'pack_full',
      screen: 'work',
      tournament_id: 1,
    },
  ]);
  await render({conditions: {pack_full: true, queue_full: true}});
  expect(events().filter(([name]) => name === 'game_blocker_presented')).toHaveLength(3);
});

it('does not resolve on hidden conditions, selection changes, tournament changes, navigation or unmount', async () => {
  await render({conditions: {pack_full: true}});
  await render({conditions: {}});
  await render({conditions: {pack_full: false}, scope: 'different-recipe'});
  await render({conditions: {pack_full: true}});
  await render({conditions: {pack_full: false}, tournamentId: 2});
  await render({conditions: {pack_full: true}});
  await render({conditions: {pack_full: false}, visible: false});
  await render({conditions: {pack_full: true}});
  await act(async () => root.render(null));
  expect(events().every(([name]) => name === 'game_blocker_presented')).toBe(true);
});

it('deduplicates a selected remedy within an episode and allows it again only in a new episode', async () => {
  await render({conditions: {pack_full: true}});
  await act(async () => {
    container.querySelector('button')!.click();
    container.querySelector('button')!.click();
  });
  expect(events().filter(([name]) => name === 'game_blocker_remedy_clicked')).toHaveLength(1);
  expect(events()[1][1]).toMatchObject({
    activity_type: 'player',
    remedy: 'open_storage',
    reason: 'pack_full',
    tournament_id: 1,
  });
  await render({conditions: {pack_full: false}});
  await act(async () => container.querySelector('button')!.click());
  expect(events()).toHaveLength(3);
  await render({conditions: {pack_full: true}});
  await act(async () => container.querySelector('button')!.click());
  expect(events().filter(([name]) => name === 'game_blocker_remedy_clicked')).toHaveLength(2);
});
