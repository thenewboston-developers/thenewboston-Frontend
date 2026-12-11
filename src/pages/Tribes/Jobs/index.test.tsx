import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {TribesContract, TribesContractLine, TribesPanelProps, TribesState} from 'types/tribes';

import {testState} from '../testState';

import Jobs from './index';

jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let state: TribesState;
const action = jest.fn();
const go = jest.fn();

const line = (values: Partial<TribesContractLine> = {}): TribesContractLine => ({
  delivered: 0,
  item: 'timber',
  paid: 0,
  quantity: 500,
  reward: 250,
  ...values,
});

// sam of India asks for timber, for himself, unless a test says otherwise
const contract = (values: Partial<TribesContract> & {id: number}): TribesContract => {
  const lines = values.lines ?? [line()];
  return {
    account: 'personal',
    avatar: null,
    closed_at: null,
    created_at: '2026-12-10T10:00:00Z',
    paid: lines.reduce((sum, entry) => sum + entry.paid, 0),
    refunded: 0,
    reward: lines.reduce((sum, entry) => sum + entry.reward, 0),
    status: 'open',
    suppliers: [],
    title: 'Supply 500 timber',
    tribe_id: 2,
    user_id: 3,
    username: 'sam',
    ...values,
    lines,
  };
};

const button = (text: string, within: ParentNode = container) =>
  Array.from(within.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === text);
const change = async (element: Element | null, value: string) =>
  act(async () => {
    const prototype = element instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(element, value);
    element!.dispatchEvent(new Event('change', {bubbles: true}));
    element!.dispatchEvent(new Event('input', {bubbles: true}));
  });
const click = async (element: Element | null | undefined) => act(async () => (element as HTMLElement).click());
// The forms open in dialogs drawn over the whole page, outside the board's own element
const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
const field = (selector: string) => dialog()!.querySelector<HTMLInputElement>(selector)!;
// A job on the board, found by its title
const job = (title: string) =>
  Array.from(container.querySelectorAll('li')).find((entry) => entry.querySelector('h3')?.textContent === title)!;
const labelled = (label: string) => document.querySelector(`[aria-label="${label}"]`);
const radio = (name: string, value: string) =>
  document.querySelector<HTMLInputElement>(`[name="${name}"][value="${value}"]`)!;
const submit = async () =>
  act(async () => {
    dialog()!
      .querySelector('form')!
      .dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
  });
const titles = () => Array.from(container.querySelectorAll('li h3')).map((entry) => entry.textContent);
const render = async (props: Partial<TribesPanelProps> = {}, path = '/tribes/tournaments/1/jobs') =>
  act(async () => {
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[path]}>
        <Jobs
          act={action}
          busy={false}
          canPlay
          go={go}
          now={Date.parse(state.server_time)}
          state={state}
          tribe={state.tribes[0]}
          {...props}
        />
      </MemoryRouter>,
    );
  });

beforeEach(() => {
  action.mockReset().mockResolvedValue(true);
  go.mockReset();
  state = testState();
  // maya leads the United States and holds 5 timber, and its warehouse holds 20. sam lives in India.
  state.contracts = [
    contract({
      account: 'tribe',
      id: 1,
      lines: [line({delivered: 120, paid: 60})],
      suppliers: [
        {
          account: 'personal',
          avatar: null,
          item: 'timber',
          paid: 60,
          quantity: 120,
          tribe_id: 1,
          user_id: 2,
          username: 'alex',
        },
      ],
    }),
    contract({
      id: 2,
      lines: [line({item: 'bread', quantity: 100, reward: 180})],
      title: 'Supply 100 bread',
    }),
    contract({
      account: 'tribe',
      id: 3,
      lines: [line({quantity: 40, reward: 80}), line({item: 'wheat', quantity: 30, reward: 30})],
      title: 'Supply materials for university expansion',
      tribe_id: 1,
      user_id: 2,
      username: 'alex',
    }),
    contract({
      closed_at: '2026-12-10T11:00:00Z',
      id: 4,
      lines: [line({delivered: 10, paid: 15, quantity: 30, reward: 45})],
      refunded: 30,
      status: 'cancelled',
      title: 'Supply 30 timber',
      tribe_id: 1,
      user_id: 1,
      username: 'maya',
    }),
  ];
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

test('lists every open job with who posted it, what it pays and how far along it is', async () => {
  await render();
  expect(titles()).toEqual(['Supply materials for university expansion', 'Supply 100 bread', 'Supply 500 timber']);
  expect(radio('jobs-view', 'open').parentElement).toHaveTextContent('Open jobs3');
  expect(radio('jobs-view', 'mine').parentElement).toHaveTextContent('My jobs1');
  expect(radio('jobs-view', 'closed').parentElement).toHaveTextContent('Closed1');

  const government = job('Supply 500 timber');
  expect(government).toHaveTextContent('India government');
  expect(government).toHaveTextContent('posted by sam');
  expect(government).toHaveTextContent('250 TNB');
  expect(government).toHaveTextContent('120/500 delivered');
  expect(government).toHaveTextContent('190 TNBfor 380 more');
  expect(government).toHaveTextContent('Paid so far:');
  expect(government).toHaveTextContent('alex60 TNB');

  const personal = job('Supply 100 bread');
  expect(personal).toHaveTextContent('sam· private job');
  expect(personal).toHaveTextContent('Open contract');
  // maya holds no bread and her country's food store does
  expect(button('Deliver', personal)).toBeDefined();

  // Her own government's job: she may bring timber from her pack, and neither she nor the country has wheat
  const own = job('Supply materials for university expansion');
  expect(own).toHaveTextContent('United States government');
  expect(labelled('Deliver timber for the job Supply materials for university expansion')).not.toBeNull();
  expect(own).toHaveTextContent('You have none');
  expect(labelled('Take down the job Supply materials for university expansion')).not.toBeNull();
  expect(labelled('Take down the job Supply 500 timber')).toBeNull();
});

test('delivers goods from the pack and says what the delivery earns', async () => {
  await render();
  await click(labelled('Deliver timber for the job Supply 500 timber'));
  expect(dialog()).toHaveAttribute('aria-labelledby', 'jobs-deliver-title');
  expect(dialog()).toHaveTextContent('380 more timber wanted');
  expect(dialog()).toHaveTextContent('posted by India government');
  expect(field('[name="quantity"]').value).toBe('');
  expect(radio('source', 'personal').checked).toBe(true);
  expect(dialog()).toHaveTextContent('You are paid—');

  await change(field('[name="quantity"]'), '4');
  expect(dialog()).toHaveTextContent('You are paid2 TNB');
  await change(field('[name="quantity"]'), '6');
  expect(dialog()).toHaveTextContent('Your pack holds only 5 timber.');
  expect(button('Deliver', dialog()!)).toBeDisabled();

  // The warehouse holds 20, and what it delivers is paid to the treasury
  await click(radio('source', 'tribe'));
  expect(dialog()).toHaveTextContent('The treasury is paid3 TNB');
  await click(button('Deliver 20', dialog()!));
  expect(field('[name="quantity"]').value).toBe('20');
  expect(dialog()).toHaveTextContent('The treasury is paid10 TNB');
  await submit();
  expect(action).toHaveBeenCalledWith('deliver_contract', {
    account: 'tribe',
    contract_id: 1,
    item: 'timber',
    quantity: 20,
  });
  expect(dialog()).toBeNull();
});

test('lets a citizen work for their own government from their pack alone', async () => {
  await render();
  await click(labelled('Deliver timber for the job Supply materials for university expansion'));
  expect(document.querySelector('[name="source"]')).toBeNull();
  expect(dialog()).toHaveTextContent('Your country’s own stores cannot fill its job');
  await change(field('[name="quantity"]'), '5');
  expect(dialog()).toHaveTextContent('You are paid10 TNB');
  await submit();
  expect(action).toHaveBeenCalledWith('deliver_contract', {
    account: 'personal',
    contract_id: 3,
    item: 'timber',
    quantity: 5,
  });
});

test('posts a job with the goods wanted, what each pays and who pays for it', async () => {
  await render();
  await click(button('Post a job'));
  expect(dialog()).toHaveAttribute('aria-labelledby', 'jobs-post-title');
  expect(field('[aria-label="Quantity of timber"]').value).toBe('');
  expect(field('[aria-label="Reward in TNB for the timber"]').value).toBe('');
  expect(radio('account', 'personal').checked).toBe(true);
  expect(dialog()).toHaveTextContent('Set aside now—');

  await change(field('[aria-label="Quantity of timber"]'), '50');
  await change(field('[aria-label="Reward in TNB for the timber"]'), '100');
  await click(button('Add another kind of goods', dialog()!));
  // A job lists each kind of goods once, so the second line starts on the next one
  expect(field('[name="item-1"]').value).toBe('wheat');
  expect(Array.from(field('[name="item-1"]').querySelectorAll('option')).map((entry) => entry.value)).toEqual([
    'wheat',
    'bread',
  ]);
  await change(field('[aria-label="Quantity of wheat"]'), '30');
  await change(field('[aria-label="Reward in TNB for the wheat"]'), '150');
  expect(dialog()).toHaveTextContent('Set aside now250 TNB');
  expect(dialog()).toHaveTextContent('1,000 TNB in your wallet.');

  // The treasury holds 200 TNB
  await click(radio('account', 'tribe'));
  expect(dialog()).toHaveTextContent('This needs 50 TNB more than the treasury holds.');
  expect(button('Post job', dialog()!)).toBeDisabled();
  await click(labelled('Remove the wheat'));
  expect(dialog()).toHaveTextContent('Set aside now100 TNB');
  await change(field('input[type="text"]'), '  Timber for the new school ');
  await submit();
  expect(action).toHaveBeenCalledWith('post_contract', {
    account: 'tribe',
    lines: [{item: 'timber', quantity: 50, reward: 100}],
    title: 'Timber for the new school',
  });
  expect(dialog()).toBeNull();
});

test('takes a job down after asking, and says where its TNB returns', async () => {
  await render();
  await click(radio('jobs-view', 'mine'));
  expect(titles()).toEqual(['Supply materials for university expansion']);
  await click(labelled('Take down the job Supply materials for university expansion'));
  const prompt = labelled('Confirm taking the job down')!;
  expect(prompt).toHaveTextContent('The 110 TNB it has not paid out returns to the treasury.');
  expect(button('Keep it')).toHaveFocus();
  await click(button('Keep it'));
  expect(labelled('Confirm taking the job down')).toBeNull();
  expect(action).not.toHaveBeenCalled();

  await click(labelled('Take down the job Supply materials for university expansion'));
  await click(button('Take down job'));
  expect(action).toHaveBeenCalledWith('cancel_contract', {contract_id: 3});
});

test('keeps closed jobs with what each one paid', async () => {
  await render();
  await click(radio('jobs-view', 'closed'));
  expect(titles()).toEqual(['Supply 30 timber']);
  const closed = job('Supply 30 timber');
  expect(closed).toHaveTextContent('Taken down');
  expect(closed).toHaveTextContent('15 TNBpaid of 45');
  expect(button('Deliver', closed)).toBeUndefined();
  expect(button('Take down', closed)).toBeUndefined();
});

test('opens on the job a notification leads to', async () => {
  await render({}, '/tribes/tournaments/1/jobs?job=4');
  expect(radio('jobs-view', 'closed').checked).toBe(true);
  expect(titles()).toEqual(['Supply 30 timber']);
  expect(container.querySelector('#job-4')).not.toBeNull();
});

test('shows the board to a player who cannot act, without its buttons', async () => {
  state.viewer = null;
  await render({canPlay: false, tribe: undefined});
  expect(titles()).toHaveLength(3);
  expect(radio('jobs-view', 'mine')).toBeNull();
  expect(button('Post a job')).toBeUndefined();
  expect(button('Deliver')).toBeUndefined();
  expect(button('Take down')).toBeUndefined();
  expect(container).toHaveTextContent('How the job board works');
});

test('says the board is closed once the tournament is over', async () => {
  state.tournament.status = 'finished';
  state.contracts = state.contracts!.map((entry) =>
    entry.status === 'open' ? {...entry, closed_at: state.tournament.ends_at, status: 'ended'} : entry,
  );
  await render({canPlay: false});
  expect(container).toHaveTextContent('The tournament is over.');
  expect(radio('jobs-view', 'closed').checked).toBe(true);
  expect(titles()).toHaveLength(4);
  expect(job('Supply 500 timber')).toHaveTextContent('Ended with the tournament');
  expect(button('Take down')).toBeUndefined();
});

test('invites the first job onto an empty board', async () => {
  state.contracts = [];
  await render();
  expect(container).toHaveTextContent('The board is empty');
  expect(container).toHaveTextContent('Be the first to post a job');
});
