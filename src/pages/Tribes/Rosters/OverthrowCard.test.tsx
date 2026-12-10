import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {TribesClosedOverthrow, TribesOpenOverthrow, TribesState} from 'types/tribes';

import {testState} from '../testState';

import Overthrow, {OverthrowCallout} from './OverthrowCard';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let now: number;
let root: Root;
let state: TribesState;
const action = jest.fn();
const go = jest.fn();

const open = (overrides: Partial<TribesOpenOverthrow> = {}): TribesOpenOverthrow => ({
  against: 1,
  candidate_id: 2,
  closed_at: null,
  closes_at: '2026-12-11T10:00:00Z',
  id: 9,
  in_favor: 2,
  leader_id: 1,
  members: 5,
  my_vote: null,
  needed: 3,
  opened_at: '2026-12-10T10:00:00Z',
  proposer_id: 4,
  status: 'open',
  usernames: {'1': 'maya', '2': 'alex', '4': 'nia'},
  ...overrides,
});

const closed = (overrides: Partial<TribesClosedOverthrow> = {}): TribesClosedOverthrow => ({
  ...open(),
  against: 3,
  closed_at: '2026-12-10T11:00:00Z',
  in_favor: 2,
  status: 'rejected',
  usernames: {'1': 'maya', '2': 'alex', '4': 'nia', '5': 'omar', '6': 'pia'},
  votes: {'1': 'against', '2': 'for', '4': 'for', '5': 'against', '6': 'against'},
  ...overrides,
});

const button = (name: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === name);
const candidate = (id: number) => container.querySelector<HTMLInputElement>(`input[value="${id}"]`)!;
const heading = () => container.querySelector('h2')?.textContent;
const meter = () => container.querySelector('[role="img"]')?.getAttribute('aria-label');
const render = async () =>
  act(async () => {
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Overthrow act={action} busy={false} country={state.tribes[0]} now={now} state={state} />
      </MemoryRouter>,
    );
  });
const renderCallout = async () =>
  act(async () => {
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <OverthrowCallout country={state.tribes[0]} go={go} now={now} state={state} />
      </MemoryRouter>,
    );
  });
const submit = async () =>
  act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
  });
// The viewer is another citizen of the same country
const viewAs = (id: number, username: string) => {
  state.viewer = {...state.viewer!, id, username};
};

beforeEach(() => {
  action.mockReset().mockResolvedValue(true);
  go.mockReset();
  state = testState();
  now = Date.parse(state.server_time);
  state.tribes[0].members = [
    {id: 1, username: 'maya'},
    {id: 2, username: 'alex'},
    {id: 4, username: 'nia'},
    {id: 5, username: 'omar'},
    {id: 6, username: 'pia'},
  ];
  state.tribes[0].overthrows = [];
  viewAs(5, 'omar');
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

describe('between votes', () => {
  it('shows nothing when the server sends no votes, the country has no leader or nobody else could lead', async () => {
    state.tribes[0].overthrows = undefined;
    await render();
    expect(container).toBeEmptyDOMElement();

    state.tribes[0].overthrows = null;
    await render();
    expect(container).toBeEmptyDOMElement();

    state.tribes[0].overthrows = [];
    state.tribes[0].leader_id = null;
    await render();
    expect(container).toBeEmptyDOMElement();

    state.tribes[0].leader_id = 1;
    state.tribes[0].members = [{id: 1, username: 'maya'}];
    await render();
    expect(container).toBeEmptyDOMElement();
  });

  it('says how the leader is replaced and lets a citizen call the vote', async () => {
    await render();
    expect(heading()).toBe('Replace the leader');
    expect(container).toHaveTextContent(
      'If maya is not leading United States, any citizen can call a vote to replace them with another citizen. It passes when more than half of the citizens are for it: 3 of 5.',
    );
    expect(container.querySelector('form')).toBeNull();

    await act(async () => button('Call a vote')!.click());
    // Every citizen but the leader can be proposed, the viewer included
    expect(
      Array.from(container.querySelectorAll('input[type="radio"]'), (input) => input.getAttribute('aria-label')),
    ).toEqual(['alex', 'nia', 'omar, you', 'pia']);
    expect(container).toHaveTextContent('Nobody is proposed yet.');
    expect(button('Call the vote')).toBeDisabled();

    await act(async () => candidate(2).click());
    expect(container).toHaveTextContent('Ask United States to replace maya with alex?');
    expect(container).toHaveTextContent(
      'Your own vote counts as for it. It passes with 3 of 5 citizens, and citizens have 24 hours to vote.',
    );
    await submit();
    expect(action).toHaveBeenCalledWith('start_overthrow', {candidate_id: 2});
    // The form closes: the open vote takes the card's place once the server answers
    expect(container.querySelector('form')).toBeNull();
  });

  it('keeps the form open when the vote could not be called, and closes it on Cancel', async () => {
    action.mockResolvedValue(false);
    await render();
    await act(async () => button('Call a vote')!.click());
    await act(async () => candidate(5).click());
    expect(container).toHaveTextContent('Ask United States to replace maya with you?');
    await submit();
    expect(candidate(5).checked).toBe(true);

    await act(async () => button('Cancel')!.click());
    expect(container.querySelector('form')).toBeNull();
    expect(button('Call a vote')).toBeEnabled();
  });

  it('lets the leader hand the leadership over', async () => {
    viewAs(1, 'maya');
    await render();
    expect(heading()).toBe('Hand over the leadership');
    expect(container).toHaveTextContent('If you cannot keep leading it, call a vote to hand the leadership');
    await act(async () => button('Call a vote')!.click());
    await act(async () => candidate(4).click());
    expect(container).toHaveTextContent('Ask United States to make nia its leader instead of you?');
  });

  it('says why a citizen cannot call a vote yet', async () => {
    state.viewer!.overthrow_wait_until = '2026-12-10T12:45:00Z';
    await render();
    expect(button('Call a vote')).toBeDisabled();
    expect(container).toHaveTextContent('A vote you called did not pass. You can call another in 45m.');
  });

  it('shows how the last vote ended and who voted which way', async () => {
    state.tribes[0].overthrows = [closed()];
    await render();
    expect(container).toHaveTextContent('The vote to replace maya with alex failed.');
    expect(container).toHaveTextContent('3 of 5 citizens voted against it, so maya stays leader.');
    expect(meter()).toBe('2 of 5 citizens for, 3 against, 0 not voted. The line marks half the country.');
    // Citizens for it first, then by name
    expect(
      Array.from(container.querySelectorAll('li'))
        .slice(0, 5)
        .map((line) => `${line.querySelector('strong')!.textContent} ${line.lastElementChild!.textContent}`),
    ).toEqual(['alex For', 'nia For', 'maya Against', 'omar Against', 'pia Against']);
  });

  it.each<[TribesClosedOverthrow['status'], string]>([
    ['passed', 'alex replaced maya as leader.'],
    ['expired', 'The vote to replace maya with alex ran out of time.'],
    ['superseded', 'An election closed first, and it chose the leader instead.'],
    ['candidate_left', 'alex left the country before it was decided, so maya stays leader.'],
  ])('reads a vote that ended as %s', async (status, text) => {
    state.tribes[0].overthrows = [closed({status})];
    await render();
    expect(container).toHaveTextContent(text);
  });

  it('keeps the last result after the tournament and takes no more votes', async () => {
    state.tournament.status = 'finished';
    state.tribes[0].overthrows = [closed({status: 'passed'})];
    await render();
    expect(container).toHaveTextContent('alex replaced maya as leader.');
    expect(button('Call a vote')).toBeUndefined();

    state.tribes[0].overthrows = [];
    await render();
    expect(container).toBeEmptyDOMElement();
  });
});

describe('an open vote', () => {
  beforeEach(() => {
    state.tribes[0].overthrows = [open()];
  });

  it('shows the proposed leader, how the vote stands and the buttons that answer it', async () => {
    await render();
    expect(heading()).toBe('Should alex replace maya as leader?');
    expect(container).toHaveTextContent('Your vote is needed');
    expect(container).toHaveTextContent(
      'nia called this vote. It passes as soon as more than half of United States’s citizens are for it: 3 of 5. maya would stay a citizen.'.replace(
        '’',
        "'",
      ),
    );
    expect(container).toHaveTextContent('Leader nowmaya');
    expect(container).toHaveTextContent('Proposed leaderalex');
    expect(container.querySelector('[role="timer"]')).toHaveTextContent('22h 0m 0s');
    expect(meter()).toBe('2 of 5 citizens for, 1 against, 2 not voted. The line marks half the country.');
    expect(container).toHaveTextContent('1 more vote for it and it passes');
    expect(container).toHaveTextContent('For2of 3 needed');
    expect(container).toHaveTextContent('Not voted2of 5 citizens');
    expect(container).toHaveTextContent('Against1of 3 to end it');
    expect(container).toHaveTextContent(
      'You have not voted yet.Vote for to make alex the leader, or against to keep maya as leader.',
    );

    await act(async () => button('Vote for')!.click());
    expect(action).toHaveBeenCalledWith('vote_overthrow', {choice: 'for', overthrow_id: 9});
    await act(async () => button('Vote against')!.click());
    expect(action).toHaveBeenLastCalledWith('vote_overthrow', {choice: 'against', overthrow_id: 9});
  });

  it('remembers the viewer’s vote and lets them change it', async () => {
    state.tribes[0].overthrows = [open({my_vote: 'against'})];
    await render();
    expect(container).toHaveTextContent('You voted against');
    expect(container).toHaveTextContent('You voted against, to keep maya as leader.');
    expect(button('Vote for')).toBeUndefined();
    await act(async () => button('Change to for')!.click());
    expect(action).toHaveBeenCalledWith('vote_overthrow', {choice: 'for', overthrow_id: 9});

    state.tribes[0].overthrows = [open({in_favor: 3, my_vote: 'for'})];
    await render();
    expect(container).toHaveTextContent('You voted for making alex the leader.');
    expect(button('Change to against')).toBeEnabled();
  });

  it('speaks to the leader and to the proposed citizen in their own terms', async () => {
    viewAs(1, 'maya');
    await render();
    expect(heading()).toBe('Should alex replace you as leader?');
    expect(container).toHaveTextContent('You would stay a citizen.');
    expect(container).toHaveTextContent('Vote for to make alex the leader, or against to stay leader.');
    expect(container).toHaveTextContent('maya (you)');

    viewAs(2, 'alex');
    await render();
    expect(heading()).toBe('Should you replace maya as leader?');
    expect(container).toHaveTextContent('Vote for to become the leader, or against to keep maya as leader.');

    viewAs(4, 'nia');
    await render();
    expect(container).toHaveTextContent('You called this vote.');
  });

  it('says when a vote was not saved, and what is still recorded', async () => {
    action.mockResolvedValue(false);
    await render();
    await act(async () => button('Vote for')!.click());
    expect(container).toHaveTextContent('Your vote for was not saved.No vote is recorded for you yet. Try again.');

    state.tribes[0].overthrows = [open({my_vote: 'for'})];
    await render();
    await act(async () => button('Change to against')!.click());
    expect(container).toHaveTextContent('Your vote against was not saved.Your recorded vote is still for. Try again.');
  });

  it('takes no more votes once its time has run out', async () => {
    now = Date.parse('2026-12-11T10:00:00Z');
    await render();
    expect(container).toHaveTextContent('Counting…');
    expect(container).toHaveTextContent('Voting has ended.The result appears here in a moment.');
    expect(button('Vote for')).toBeUndefined();
    expect(button('Vote against')).toBeUndefined();
    expect(container).not.toHaveTextContent('Your vote is needed');
  });

  it('reminds the citizen on the overview until they have voted', async () => {
    await renderCallout();
    expect(container).toHaveTextContent(
      'United States is voting on its leader. Should alex replace maya as leader? It has 2 of the 3 votes it needs.',
    );
    expect(container).toHaveTextContent('22h 0m left');
    await act(async () => button('Vote now')!.click());
    expect(go).toHaveBeenCalledWith('rosters');

    state.tribes[0].overthrows = [open({my_vote: 'for'})];
    await renderCallout();
    expect(container).toHaveTextContent(
      'You voted for. The vote to replace maya with alex has 2 of the 3 votes it needs. You can still change your vote.',
    );
    expect(button('Review vote')).toBeEnabled();

    viewAs(2, 'alex');
    state.tribes[0].overthrows = [open()];
    await renderCallout();
    expect(container).toHaveTextContent('Should you replace maya as leader?');

    state.tribes[0].overthrows = [closed()];
    await renderCallout();
    expect(container).toBeEmptyDOMElement();
  });
});
