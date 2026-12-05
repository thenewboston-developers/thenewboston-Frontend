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
  expect(container).toHaveTextContent('Membership requests');
  expect(container).toHaveTextContent('Nothing is waiting.');
  expect(container).not.toHaveTextContent('open');
});

test('a leader answers applications first and can withdraw an invitation', async () => {
  state.applications = [
    invitation(),
    invitation({id: 7, inviter_id: null, kind: 'application', payer: 'personal', username: 'nova'}),
  ];
  await render();
  expect(container).toHaveTextContent('2 open');
  expect(rows()).toEqual(['nova wants to join United States', 'kai is invited to United States']);
  expect(container).toHaveTextContent('Fee now 40 TNB, paid from nova’s wallet');
  await act(async () => button('Approve').click());
  expect(action).toHaveBeenLastCalledWith('approve_join', {application_id: 7, max_fee: 40});
  await act(async () => button('Decline').click());
  expect(action).toHaveBeenLastCalledWith('reject_join', {application_id: 7});
  await act(async () => button('Withdraw').click());
  expect(action).toHaveBeenLastCalledWith('withdraw_invite', {application_id: 5});
  expect(button('Withdraw')).toHaveAccessibleName('Withdraw: kai is invited to United States');
});

test('an applicant who pays agrees to a fee that rose before anything is charged', async () => {
  state.viewer = {...state.viewer!, id: 99, is_participant: false, tribe_id: null, username: 'kai'};
  state.applications = [invitation({inviter_id: null, kind: 'application', max_fee: 20, payer: 'personal'})];
  await render();
  expect(container).toHaveTextContent(
    'The fee rose to 40 TNB. You agreed to 20 TNB, so nothing is charged until you agree to the new fee.',
  );
  await act(async () => button('Agree to 40 TNB').click());
  expect(action).toHaveBeenCalledWith('confirm_fee', {application_id: 5, max_fee: 40});
});

test('an invited player sees the country and can still accept after the fee rose', async () => {
  state.viewer = {...state.viewer!, id: 99, is_participant: false, tribe_id: null, username: 'kai'};
  state.applications = [invitation()];
  await render();
  expect(rows()).toEqual(['United States invited you']);
  expect(container).toHaveTextContent(
    'Invited by maya · Free for you: the 40 TNB fee is paid from United States’ treasury',
  );
  await act(async () => button('Accept').click());
  expect(action).toHaveBeenLastCalledWith('accept_invite', {application_id: 5, max_fee: 40});
  await act(async () => button('Decline').click());
  expect(action).toHaveBeenLastCalledWith('decline_invite', {application_id: 5});
  // Sent at 20 TNB before the country grew: the invitation keeps that fee and nobody has to agree again
  state.applications = [invitation({max_fee: 20})];
  await render();
  expect(container).toHaveTextContent('Free for you: the 20 TNB fee is paid from United States’ treasury');
  expect(container).not.toHaveTextContent('The fee rose');
  await act(async () => button('Accept').click());
  expect(action).toHaveBeenLastCalledWith('accept_invite', {application_id: 5, max_fee: 20});
});

test('nothing can be answered once the tournament is over', async () => {
  active = false;
  state.applications = [invitation({inviter_id: null, kind: 'application', payer: 'personal'})];
  await render();
  expect(button('Approve')).toBeDisabled();
  expect(button('Decline')).toBeDisabled();
});

test('a leader pays from the treasury for an applicant whose wallet no longer covers the fee', async () => {
  state.applications = [
    invitation({can_pay: false, id: 7, inviter_id: null, kind: 'application', payer: 'personal', username: 'nova'}),
  ];
  await render();
  expect(container).toHaveTextContent('nova’s wallet no longer covers the fee. The treasury can pay it instead.');
  expect(button('Approve')).toBeUndefined();
  await act(async () => button('Pay 40 TNB from the treasury').click());
  expect(action).toHaveBeenLastCalledWith('approve_join', {application_id: 7, max_fee: 40, payer: 'tribe'});
  expect(button('Decline')).not.toBeDisabled();
});
