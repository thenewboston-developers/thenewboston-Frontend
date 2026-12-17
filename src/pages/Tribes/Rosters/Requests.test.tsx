import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TribesApplication, TribesState} from 'types/tribes';

import {testState} from '../testState';

import Requests from './Requests';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let active: boolean;
let container: HTMLDivElement;
let root: Root;
let state: TribesState;
const action = jest.fn();
const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === text)!;
const invitation = (values: Partial<TribesApplication> = {}): TribesApplication => ({
  id: 5,
  inviter_id: 1,
  kind: 'invitation',
  max_fee: 40,
  payer: 'tribe',
  status: 'pending',
  tribe_id: 1,
  user_id: 99,
  username: 'kai',
  ...values,
});
const render = async (empty?: string) =>
  act(async () =>
    root.render(
      <Requests
        act={action}
        active={active}
        applications={state.applications}
        busy={false}
        empty={empty}
        state={state}
      />,
    ),
  );
const rows = () => Array.from(container.querySelectorAll('li'), (row) => row.querySelector('strong')!.textContent);

beforeEach(() => {
  action.mockReset().mockResolvedValue(true);
  active = true;
  state = testState();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('is left out when nothing is open, unless there is something to say about that', async () => {
  await render();
  expect(container).toBeEmptyDOMElement();
  await render('Nothing is waiting.');
  expect(container).toHaveTextContent('Invitations');
  expect(container).toHaveTextContent('Nothing is waiting.');
  expect(container).not.toHaveTextContent('open');
});

test('the leader can withdraw invitations but sees no legacy applications', async () => {
  state.applications = [invitation(), invitation({id: 7, kind: 'application', username: 'nova'})];
  await render();
  expect(rows()).toEqual(['kai is invited to United States']);
  await act(async () => button('Withdraw').click());
  expect(action).toHaveBeenCalledWith('withdraw_invite', {application_id: 5});
});
test('a player can accept for free or decline without a house or room in the old tournament limit', async () => {
  state.applications = [invitation()];
  state.viewer = {...state.viewer!, id: 99, is_participant: false, tribe_id: null, wallet_balance: 0};
  state.tribes[0].shelter = 0;
  state.tournament.player_count = 100;
  await render();
  expect(rows()).toEqual(['United States invited you']);
  expect(container).not.toHaveTextContent('fee');
  await act(async () => button('Accept').click());
  expect(action).toHaveBeenCalledWith('accept_invite', {application_id: 5});
  await act(async () => button('Decline').click());
  expect(action).toHaveBeenCalledWith('decline_invite', {application_id: 5});
  active = false;
  await render();
  expect(button('Accept')).toBeDisabled();
  expect(button('Decline')).toBeDisabled();
});
