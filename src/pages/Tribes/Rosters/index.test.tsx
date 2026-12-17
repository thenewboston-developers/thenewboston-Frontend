import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {checkTribesRemoval} from 'api/tribes';
import {TribesJob, TribesRemoval, TribesRemovalCheck, TribesState} from 'types/tribes';

import {NoticeContext} from '../notices';
import {testState} from '../testState';

import Rosters from './index';

jest.mock('api/tribes', () => ({checkTribesRemoval: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let modalRoot: HTMLDivElement;
let root: Root;
let state: TribesState;
const action = jest.fn();
const alert = jest.fn();
const go = jest.fn();

const job = (changes: Partial<TribesJob> = {}): TribesJob => ({
  id: 5,
  user_id: 2,
  tribe_id: 1,
  kind: 'craft',
  item: 'bread',
  quantity: 10,
  completed: 2,
  plot_id: null,
  start_at: '2026-12-10T12:00:00Z',
  end_at: '2026-12-10T12:30:00Z',
  status: 'working',
  source: 'tribe',
  destination: 'tribe',
  ...changes,
});

// Bread from country wheat, a house from alex's own pack and a claim paid for by the country
const answer = (changes: Partial<TribesRemoval> = {}): TribesRemoval => ({
  detail: null,
  lost: {stone: 20, timber: 20},
  member: {id: 2, username: 'alex'},
  ok: true,
  returned: {bread: 10, wheat: 32},
  returned_tnb: 30,
  work: [
    {...job(), lost: {}, outcome: 'stopped', returned: {wheat: 32}, returned_tnb: 0},
    {
      ...job({building_id: 9, completed: 0, destination: null, id: 6, item: 'house', kind: 'build', plot_id: 1}),
      lost: {stone: 20, timber: 20},
      outcome: 'site_cleared',
      returned: {},
      returned_tnb: 0,
      source: 'personal',
      status: 'queued',
    },
    {
      ...job({completed: 0, destination: null, id: 7, item: 'land', kind: 'settle', plot_id: 2, status: 'queued'}),
      lost: {},
      outcome: 'claim_dropped',
      returned: {bread: 10},
      returned_tnb: 30,
    },
  ],
  ...changes,
});

const click = async (element: HTMLElement) => act(async () => element.click());
const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
const dialogButton = (name: string) =>
  Array.from(dialog()!.querySelectorAll('button')).find((button) => button.textContent?.trim() === name)!;
const removeButton = (name: string) =>
  container.querySelector<HTMLButtonElement>(`button[aria-label="Remove ${name}"]`)!;
const render = async (address = '/') =>
  act(async () => {
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[address]}>
        <NoticeContext.Provider value={alert}>
          <Rosters
            act={action}
            busy={false}
            canPlay
            go={go}
            now={Date.parse(state.server_time)}
            state={state}
            tribe={state.tribes[0]}
          />
        </NoticeContext.Provider>
      </MemoryRouter>,
    );
  });

beforeEach(() => {
  action.mockReset().mockResolvedValue(true);
  alert.mockReset();
  go.mockReset();
  jest.mocked(checkTribesRemoval).mockReset().mockResolvedValue(answer());
  state = testState();
  state.tribes[0].members.push({id: 4, username: 'noor'});
  state.jobs = [job()];
  container = document.createElement('div');
  modalRoot = document.createElement('div');
  modalRoot.id = 'modal-root';
  document.body.append(container, modalRoot);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  modalRoot.remove();
});

test('a link from the overview brings the invite card into view, ready for a name', async () => {
  const frame = async () =>
    act(async () => {
      await new Promise<void>((resolve) => {
        window.requestAnimationFrame(() => resolve());
      });
    });
  const field = () => container.querySelector('[role="combobox"]');
  await render();
  await frame();
  expect(field()).not.toBeNull();
  expect(field()).not.toHaveFocus();

  await act(async () => root.unmount());
  root = createRoot(container);
  await render('/tribes/tournaments/1/rosters?invite=1');
  await frame();
  expect(field()).toHaveFocus();
});

// Each citizen of the town hall's list, as [profile address, what the row says]
const citizens = () =>
  Array.from(container.querySelectorAll('[aria-label="Citizens of United States"] > li'), (row) => {
    const link = row.querySelector('a')!;
    return [link.getAttribute('href'), link.textContent];
  });

test('the leader can confirm access for new citizens even while voting is open', async () => {
  const country = state.tribes[0];
  country.members[1].has_asset_access = false;
  country.elections = [{id: 1, closed: false, opens_at: '2026-12-09T00:00:00Z', closes_at: '2026-12-11T00:00:00Z'}];
  await render();
  const grant = () => container.querySelector<HTMLButtonElement>('[aria-label="Grant access to alex"]');
  expect(container).toHaveTextContent('They can withdraw shared goods and TNB');
  expect(removeButton('alex')).toBeDisabled();
  await click(grant()!);
  expect(action).not.toHaveBeenCalled();
  await click(
    Array.from(container.querySelectorAll('button')).find(
      (element) => element.textContent === 'Confirm access for alex',
    )!,
  );
  expect(action).toHaveBeenCalledWith('grant_asset_access', {user_id: 2});
  country.members[1].has_asset_access = true;
  await render();
  expect(grant()).toBeNull();
  country.members[1].has_asset_access = false;
  country.leader_id = 4;
  await render();
  expect(grant()).toBeNull();
});

test('puts each citizen on a row that opens their profile, with the TNB they hold now', async () => {
  state.tribes[0].members = [
    {id: 2, username: 'alex', wallet_balance: 1250},
    {id: 4, username: 'noor', wallet_balance: 0},
    {id: 1, username: 'maya', wallet_balance: 40},
  ];
  await render();
  // The leader leads, marked, and the viewer is told which row is theirs; the avatar shows each initial
  expect(citizens()).toEqual([
    ['/profile/1', 'mmayaLeader · You40 TNB'],
    ['/profile/2', 'aalex1,250 TNB'],
    ['/profile/4', 'nnoor0 TNB'],
  ]);
  // The leader's button to remove a citizen sits beside the row, never inside the link to the profile
  const rows = container.querySelectorAll('[aria-label="Citizens of United States"] > li');
  expect(rows[1]).toContainElement(removeButton('alex'));
  expect(rows[1].querySelector('a')).not.toContainElement(removeButton('alex'));
  expect(rows[0].querySelector('button')).toBeNull();
});

test('leaves the TNB column out when the server does not say what citizens hold', async () => {
  await render();
  expect(citizens()).toEqual([
    ['/profile/1', 'mmayaLeader · You'],
    ['/profile/2', 'aalex'],
    ['/profile/4', 'nnoor'],
  ]);
  expect(container.querySelector('[aria-label="Citizens of United States"]')!.parentElement).not.toHaveTextContent(
    'TNB',
  );
});

test('a removal is put to the leader with what stops, returns and is lost before anyone is removed', async () => {
  await render();
  await click(removeButton('alex'));

  expect(checkTribesRemoval).toHaveBeenCalledWith(1, 2);
  expect(action).not.toHaveBeenCalled();
  expect(dialog()).toHaveTextContent('Remove alex?');
  expect(dialog()).toHaveTextContent('3 jobs that stop');
  expect(dialog()).toHaveTextContent('Crafting stops at 2 of 10. What is made is kept.');
  expect(dialog()).toHaveTextContent('The unfinished house on Capital is cleared away.');
  expect(dialog()).toHaveTextContent('The claim is dropped. The plot stays unclaimed.');
  const [work, returned, lost, effects] = Array.from(dialog()!.querySelectorAll('section'));
  expect(Array.from(work.querySelectorAll('li')).map((row) => row.lastElementChild?.textContent)).toEqual([
    'Materials return',
    'Materials lost',
    'Materials and TNB return',
  ]);
  expect(returned).toHaveTextContent('Returns to United States');
  expect(Array.from(returned.querySelectorAll('li')).map((row) => row.textContent)).toEqual([
    '32 Wheat',
    '10 Bread',
    '30 TNB',
  ]);
  expect(lost).toHaveTextContent('Lost for good');
  expect(Array.from(lost.querySelectorAll('li')).map((row) => row.textContent)).toEqual(['20 Timber', '20 Stone']);
  expect(effects).toHaveTextContent('Also changes for United States');
  expect(effects).not.toHaveTextContent('Fee to join');
  expect(document.activeElement).toBe(dialogButton('Keep alex'));

  await click(dialogButton('Remove alex'));
  expect(action).toHaveBeenCalledTimes(1);
  expect(action).toHaveBeenCalledWith('remove_member', {user_id: 2});
  expect(dialog()).toBeNull();
});

test('keeping the citizen closes the question and removes nobody', async () => {
  await render();
  await click(removeButton('alex'));
  await click(dialogButton('Keep alex'));
  expect(dialog()).toBeNull();
  expect(action).not.toHaveBeenCalled();
});

test('the button waits in place while the server is asked, and no other removal can start', async () => {
  let finish: (value: TribesRemovalCheck) => void = () => undefined;
  jest.mocked(checkTribesRemoval).mockReturnValue(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  await render();
  await click(removeButton('alex'));
  expect(removeButton('alex')).toHaveAttribute('aria-busy', 'true');
  expect(removeButton('alex')).toBeDisabled();
  expect(removeButton('noor')).toBeDisabled();
  expect(dialog()).toBeNull();

  await act(async () => finish(answer()));
  expect(dialog()).toHaveTextContent('Remove alex?');
  expect(removeButton('alex')).toHaveAttribute('aria-busy', 'false');
});

test('a removal the server refuses is said by the page and no question opens', async () => {
  jest
    .mocked(checkTribesRemoval)
    .mockResolvedValue({detail: 'Members cannot be removed while voting is open.', ok: false});
  await render();
  await click(removeButton('alex'));
  expect(alert).toHaveBeenCalledWith('Members cannot be removed while voting is open.');
  expect(dialog()).toBeNull();
  expect(removeButton('alex')).toBeEnabled();
  expect(action).not.toHaveBeenCalled();
});

test('the rules are given when the amounts cannot be fetched, and the leader can still remove', async () => {
  jest.mocked(checkTribesRemoval).mockRejectedValue(new Error('offline'));
  await render();
  await click(removeButton('alex'));
  expect(alert).not.toHaveBeenCalled();
  expect(dialog()).toHaveTextContent('The exact amounts could not be worked out right now.');
  expect(dialog()).toHaveTextContent('Materials from alex’s own pack that were set aside for that work are lost');
  expect(dialog()).not.toHaveTextContent('Returns to United States');
  expect(dialog()).toHaveTextContent('Also changes for United States');

  await click(dialogButton('Remove alex'));
  expect(action).toHaveBeenCalledWith('remove_member', {user_id: 2});
});

test('a citizen without unfinished work costs the country nothing', async () => {
  jest
    .mocked(checkTribesRemoval)
    .mockResolvedValue(answer({lost: {}, member: {id: 4, username: 'noor'}, returned: {}, returned_tnb: 0, work: []}));
  await render();
  await click(removeButton('noor'));
  expect(checkTribesRemoval).toHaveBeenCalledWith(1, 4);
  expect(dialog()).toHaveTextContent(
    'noor has no unfinished work, so nothing is returned to United States and nothing is lost.',
  );
  expect(dialog()).not.toHaveTextContent('Lost for good');
  expect(dialog()).not.toHaveTextContent('Returns to United States');
});

test('work that holds nothing says so in both lists', async () => {
  const gather = job({completed: 0, id: 8, item: 'timber', kind: 'gather'});
  jest.mocked(checkTribesRemoval).mockResolvedValue(
    answer({
      lost: {},
      returned: {},
      returned_tnb: 0,
      work: [{...gather, lost: {}, outcome: 'stopped', returned: {}, returned_tnb: 0}],
    }),
  );
  await render();
  await click(removeButton('alex'));
  expect(dialog()).toHaveTextContent('1 job that stops');
  expect(dialog()).toHaveTextContent('Gathering stops before anything is gathered.');
  expect(dialog()).toHaveTextContent('Nothing. None of that work was holding country materials or TNB.');
  expect(dialog()).toHaveTextContent('Nothing. None of that work was using materials from alex’s own pack.');
});

test('the amounts are asked for again when the work moves on while the question is open', async () => {
  await render();
  await click(removeButton('alex'));
  expect(checkTribesRemoval).toHaveBeenCalledTimes(1);

  // The same work in a fresh snapshot changes nothing
  state = {...state, jobs: [job()], server_time: '2026-12-10T12:00:15Z'};
  await render();
  expect(checkTribesRemoval).toHaveBeenCalledTimes(1);

  const next = answer({returned: {bread: 10, wheat: 28}});
  next.work[0] = {...next.work[0], completed: 3, returned: {wheat: 28}};
  jest.mocked(checkTribesRemoval).mockResolvedValue(next);
  state = {...state, jobs: [job({completed: 3})]};
  await render();
  expect(checkTribesRemoval).toHaveBeenCalledTimes(2);
  expect(dialog()).toHaveTextContent('Crafting stops at 3 of 10. What is made is kept.');
  expect(dialog()).toHaveTextContent('28 Wheat');
  expect(dialog()).not.toHaveTextContent('32 Wheat');
});

test('the question closes when a fresh check refuses the removal', async () => {
  await render();
  await click(removeButton('alex'));
  jest
    .mocked(checkTribesRemoval)
    .mockResolvedValue({detail: 'Members cannot be removed while voting is open.', ok: false});
  state = {...state, jobs: [job({completed: 3})]};
  await render();
  expect(alert).toHaveBeenCalledWith('Members cannot be removed while voting is open.');
  expect(dialog()).toBeNull();
});

test('the question closes when the citizen is gone before the leader answers', async () => {
  await render();
  await click(removeButton('alex'));
  const [country] = state.tribes;
  const left = {...country, members: country.members.filter((member) => member.id !== 2)};
  state = {...state, jobs: [], tribes: [left, ...state.tribes.slice(1)]};
  await render();
  expect(dialog()).toBeNull();
  expect(action).not.toHaveBeenCalled();
});

test('the question stays open while the removal is sent, and closes even when it is refused', async () => {
  let finish: (value: boolean) => void = () => undefined;
  action.mockReturnValue(
    new Promise<boolean>((resolve) => {
      finish = resolve;
    }),
  );
  await render();
  await click(removeButton('alex'));
  await click(dialogButton('Remove alex'));
  expect(dialog()).not.toBeNull();

  await act(async () => finish(false));
  expect(dialog()).toBeNull();
  expect(action).toHaveBeenCalledTimes(1);
});

test('keeps teammates and their TNB on the countries page after the town hall is founded', async () => {
  state.tribes[0].sites = {town_hall: {id: 10, level: 1, plot_id: 1, status: 'standing', x: 0, y: 0}};
  state.tribes[0].members = [
    {id: 2, username: 'alex', wallet_balance: 1250},
    {id: 4, username: 'noor', wallet_balance: 0},
    {id: 1, username: 'maya', wallet_balance: 40},
  ];
  await render();
  expect(container).toHaveTextContent('Teammates');
  expect(citizens()).toEqual([
    ['/profile/1', 'mmayaLeader · You40 TNB'],
    ['/profile/2', 'aalex1,250 TNB'],
    ['/profile/4', 'nnoor0 TNB'],
  ]);
  // Country management still opens at the town hall, while the roster remains visible here.
  expect(removeButton('alex')).toBeNull();
  const hall = Array.from(container.querySelectorAll('button')).find((button) =>
    button.textContent?.includes('Open the town hall'),
  )!;
  await click(hall);
  expect(go).toHaveBeenCalledWith('world?plot=1&place=town_hall');
});

test('offers the competitor’s named capital from its country card and the standings', async () => {
  state.tournament.id = 5;
  state.tribes[1].capital_id = 5;
  state.plots.push(
    {id: 3, x: 2, y: 0, terrain: 'land', tribe_id: 2, country_code: 'IN', price: 0, buildings: []},
    {id: 4, x: 3, y: 0, terrain: 'land', tribe_id: 2, country_code: 'IN', price: 0, buildings: []},
    {id: 5, x: 4, y: 0, terrain: 'land', tribe_id: 2, country_code: 'IN', price: 0, buildings: ['town_hall']},
  );
  await render();
  const links = container.querySelectorAll('a[aria-label="Visit India’s capital"]');
  expect(links).toHaveLength(2);
  links.forEach((link) => expect(link).toHaveAttribute('href', '/tribes/tournaments/5/world?plot=5'));
  expect(Array.from(links).map((link) => link.textContent?.trim())).toEqual(['India', 'Visit capital']);
});

test('omits capital links while the map is closed before kickoff', async () => {
  state.tournament.status = 'upcoming';
  state.tribes[1].capital_id = 3;
  state.plots.push({id: 3, x: 2, y: 0, terrain: 'land', tribe_id: 2, price: 0, buildings: []});
  await render();
  expect(container.querySelector('a[aria-label$="capital"]')).toBeNull();
  expect(container).toHaveTextContent('India');
});

test('omits a competitor’s capital link when it has no plot to visit', async () => {
  state.tribes[1].capital_id = 99;
  await render();
  expect(container.querySelector('a[aria-label="Visit India’s capital"]')).toBeNull();
  expect(container).toHaveTextContent('India');
});
