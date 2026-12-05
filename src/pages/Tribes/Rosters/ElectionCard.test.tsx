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

describe('what the ballot asks of the voter', () => {
  // The three steps, each as [what it says, whether it is the one to do now, whether it is done]
  const steps = () =>
    Array.from(container.querySelectorAll('ol[aria-label="How to vote"] li'), (step) => [
      step.querySelector('strong')!.childNodes[0].textContent,
      step.getAttribute('aria-current') === 'step',
      step.textContent!.includes('(done)'),
    ]);
  const timer = () => container.querySelector('[role="timer"]')!;

  it('opens with the question, the time left and the first step when no vote is recorded', async () => {
    state.tribes[0].elections[0].my_vote = null;
    await render();
    const panel = container.querySelector('#election')!;
    expect(panel.querySelector('h2')).toHaveTextContent('Who should lead United States?');
    expect(panel).toHaveTextContent('Your vote is needed');
    expect(panel).toHaveTextContent('Choose one citizen below, then cast your vote.');
    expect(timer()).toHaveTextContent('6h 0m 0s');
    expect(timer()).toHaveAttribute('aria-label', '6h 0m 0s left to vote');
    expect(steps()).toEqual([
      ['Choose a candidate', true, false],
      ['Cast your vote', false, false],
      ['The leader is announced', false, false],
    ]);
    expect(getButton('Cast vote')).toBeDisabled();
  });

  it('moves to the second step once a candidate is chosen, and marks both done once the vote is cast', async () => {
    state.tribes[0].elections[0].my_vote = null;
    action.mockImplementation(async (_name: string, data: {candidate_id: number}) => {
      state.tribes[0].elections[0].my_vote = data.candidate_id;
      return true;
    });
    await render();
    await choose(2);
    expect(steps().map(([, now, done]) => [now, done])).toEqual([
      [false, true],
      [true, false],
      [false, false],
    ]);
    expect(container).toHaveTextContent('Your vote is needed');
    await submit();
    await render();
    expect(steps().map(([, now, done]) => [now, done])).toEqual([
      [false, true],
      [false, true],
      [false, false],
    ]);
    expect(container).toHaveTextContent('Your vote is in');
    expect(container).toHaveTextContent('Nothing more is needed from you, and you can still change your vote.');
    expect(container).not.toHaveTextContent('Your vote is needed');
  });

  it('asks again when the recorded vote is for someone who left', async () => {
    state.tribes[0].elections[0].my_vote = 99;
    await render();
    expect(container).toHaveTextContent('Your vote is needed');
    expect(steps()[0]).toEqual(['Choose a candidate', true, false]);
  });

  it('puts a changed vote back on the second step until it is confirmed', async () => {
    await render();
    expect(steps().map(([, , done]) => done)).toEqual([true, true, false]);
    await choose(2);
    expect(steps().map(([, now, done]) => [now, done])).toEqual([
      [false, true],
      [true, false],
      [false, false],
    ]);
    // The recorded vote still stands, so the page does not say a vote is needed
    expect(container).toHaveTextContent('Your vote is in');
  });

  it('says when the leader is announced, at kickoff for the first election', async () => {
    await render();
    expect(container.querySelector('ol[aria-label="How to vote"]')).toHaveTextContent('When voting closes, ');
    state.tournament.starts_at = state.tribes[0].elections[0].closes_at;
    await render();
    expect(container.querySelector('ol[aria-label="How to vote"]')).toHaveTextContent('At kickoff, ');
  });

  it('shows no ballot or time left while the votes are counted', async () => {
    state.tribes[0].elections[0].closes_at = state.server_time;
    await render();
    expect(container.querySelector('#election h2')).toHaveTextContent('Counting the votes');
    expect(container).toHaveTextContent('Counting…');
    expect(container.querySelector('[role="timer"]')).toBeNull();
    expect(container.querySelector('ol[aria-label="How to vote"]')).toBeNull();
    expect(container).not.toHaveTextContent('Your vote is');
  });

  it('gives someone who is not a citizen the question without a ballot or a call to vote', async () => {
    state.viewer = {...state.viewer!, id: 99, tribe_id: null};
    await render();
    expect(container).toHaveTextContent('Who should lead United States?');
    expect(container).toHaveTextContent('Only citizens of United States vote in its election.');
    expect(container).not.toHaveTextContent('Your vote is');
    expect(container.querySelector('form')).toBeNull();
  });
});
