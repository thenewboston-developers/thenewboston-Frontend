import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {TribesState} from 'types/tribes';

import {testState} from '../testState';

import Election from './ElectionCard';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let state: TribesState;
const action = jest.fn();
const candidate = (id: number) => container.querySelector<HTMLInputElement>(`input[value="${id}"]`)!;
const choose = async (id: number) => act(async () => candidate(id).click());
const getButton = (name: string) =>
  Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.trim() === name);
const submit = async () =>
  act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
  });
const render = async () =>
  act(async () => {
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Election
          act={action}
          busy={false}
          country={state.tribes[0]}
          now={Date.parse(state.server_time)}
          state={state}
        />
      </MemoryRouter>,
    );
  });

beforeEach(() => {
  action.mockReset().mockResolvedValue(true);
  state = testState();
  state.tribes[0].elections = [
    {
      id: 1,
      closed: false,
      opens_at: '2026-12-10T10:00:00Z',
      closes_at: '2026-12-10T18:00:00Z',
      my_vote: 1,
    },
  ];
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('preserves a valid draft through fresh roster and election snapshots', async () => {
  await render();
  await choose(2);
  state = {
    ...state,
    server_time: '2026-12-10T12:00:15Z',
    tribes: [
      {
        ...state.tribes[0],
        elections: state.tribes[0].elections.map((election) => ({...election})),
        members: [...state.tribes[0].members].reverse().map((member) => ({...member})),
      },
    ],
  };
  await render();
  expect(candidate(2)).toBeChecked();
  expect(getButton('Change vote to alex')).toBeEnabled();
  expect(action).not.toHaveBeenCalled();
  await submit();
  expect(action).toHaveBeenCalledWith('vote', {candidate_id: 2});
});

test.each(['country', 'election', 'viewer', 'tournament'])('resets the draft when the %s changes', async (context) => {
  await render();
  await choose(2);
  const country = {...state.tribes[0]};
  state = {...state, tribes: [country], viewer: {...state.viewer!}};
  if (context === 'country') {
    country.id = 2;
    country.name = 'India';
    state.viewer!.tribe_id = 2;
  }
  if (context === 'election') country.elections = country.elections.map((election) => ({...election, id: 2}));
  if (context === 'viewer') state.viewer = {...state.viewer!, id: 2, username: 'alex'};
  if (context === 'tournament') state.tournament = {...state.tournament, id: 2};
  await render();
  expect(candidate(1)).toBeChecked();
  expect(candidate(2)).not.toBeChecked();
  expect(getButton('Change vote to alex')).toBeUndefined();
  await submit();
  expect(action).not.toHaveBeenCalled();
});

test.each([null, 1])(
  'discards a removed draft without reviving it when the candidate returns (recorded: %s)',
  async (recorded) => {
    state.tribes[0].elections[0].my_vote = recorded;
    const {members} = state.tribes[0];
    await render();
    await choose(2);
    state = {...state, tribes: [{...state.tribes[0], members: members.filter((member) => member.id !== 2)}]};
    await render();
    expect(candidate(2)).toBeNull();
    expect(container).not.toHaveTextContent('Ready to vote for alex');
    await submit();
    expect(action).not.toHaveBeenCalled();

    state = {...state, tribes: [{...state.tribes[0], members}]};
    await render();
    expect(candidate(2)).not.toBeChecked();
    expect(
      Array.from(container.querySelectorAll<HTMLInputElement>('input:checked')).map((input) => Number(input.value)),
    ).toEqual(recorded === null ? [] : [recorded]);
    await submit();
    expect(action).not.toHaveBeenCalled();

    await choose(2);
    await submit();
    expect(action).toHaveBeenCalledTimes(1);
    expect(action).toHaveBeenCalledWith('vote', {candidate_id: 2});
  },
);

test.each([true, false])(
  'ignores a previous context’s late response (%s) without clearing a new draft',
  async (success) => {
    let finish!: (value: boolean) => void;
    action.mockReturnValueOnce(
      new Promise<boolean>((resolve) => {
        finish = resolve;
      }),
    );
    await render();
    await choose(2);
    await submit();
    expect(container).toHaveTextContent('Saving your vote…');
    state = {
      ...state,
      tribes: [
        {
          ...state.tribes[0],
          elections: state.tribes[0].elections.map((election) => ({...election, id: 2, my_vote: null})),
        },
      ],
    };
    await render();
    await choose(1);
    await act(async () => finish(success));
    expect(candidate(1)).toBeChecked();
    expect(getButton('Cast vote for maya')).toBeEnabled();
    expect(container).not.toHaveTextContent('was not saved');
    await submit();
    expect(action).toHaveBeenCalledTimes(2);
    expect(action).toHaveBeenLastCalledWith('vote', {candidate_id: 1});
  },
);

test('keeps the server’s recorded ballot separate from a discarded draft', async () => {
  const {members} = state.tribes[0];
  state.tribes[0].elections[0].my_vote = 2;
  state.tribes[0].members = members.filter((member) => member.id !== 2);
  await render();
  expect(container).toHaveTextContent('They must be a citizen when voting closes for your vote to count.');
  state = {...state, tribes: [{...state.tribes[0], members}]};
  await render();
  expect(candidate(2)).toBeChecked();
  expect(container).toHaveTextContent('Your vote for alex is recorded.');
  await submit();
  expect(action).not.toHaveBeenCalled();
});
