import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {useDispatch, useSelector} from 'react-redux';
import {MemoryRouter, Route, Routes} from 'react-router-dom';

import {
  acceptBountyApplication,
  applyToBounty,
  getBounty,
  getBountyApplications,
  getBountyEvents,
  performBountyTransition,
} from 'api/marketplace';
import {useIsAuthenticated} from 'hooks';
import {displayToast} from 'utils/toasts';

import {apiError, buttonWithText, click, creator, developer, enterValue, flush, makeBounty} from '../testFixtures';

import BountyDetail from '.';

const mockRequireAuthentication = jest.fn();

jest.mock('axios', () => ({}));
jest.mock('api/marketplace', () => ({
  acceptBountyApplication: jest.fn(),
  applyToBounty: jest.fn(),
  getBounty: jest.fn(),
  getBountyApplications: jest.fn(),
  getBountyEvents: jest.fn(),
  performBountyTransition: jest.fn(),
  rejectBountyApplication: jest.fn(),
  withdrawBountyApplication: jest.fn(),
}));
jest.mock('dispatchers/wallets', () => ({getAllUserWallets: jest.fn()}));
jest.mock('hooks', () => ({
  useIsAuthenticated: jest.fn(),
  useRequireAuthentication: () => mockRequireAuthentication,
}));
jest.mock('react-markdown', () => ({children}: {children: string}) => <div>{children}</div>);
jest.mock('react-redux', () => ({useDispatch: jest.fn(), useSelector: jest.fn()}));
jest.mock('remark-gfm', () => () => undefined);
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn(), displayToast: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let modalRoot: HTMLDivElement;
let root: Root;
let selfId: number;
let tnbBalance: number;

const emptyPage = {count: 0, next: null, previous: null, results: []};

const application = {
  applicant: developer,
  bounty: 31,
  created_date: '2026-12-02T12:00:00Z',
  decided_at: null,
  estimated_days: 5,
  experience: 'Built the old form',
  id: 9,
  links: ['https://github.com/dev_ana'],
  proposal: 'Keep focus on the field that failed',
  status: 'pending',
};

const dialog = () => modalRoot.querySelector('[role="dialog"]') as HTMLElement;

const render = async () => {
  await act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={['/bounties/31']}>
        <Routes>
          <Route element={<BountyDetail />} path="/bounties/:bountyId" />
        </Routes>
      </MemoryRouter>,
    ),
  );
  await flush();
};

const setRequestIds = (...ids: string[]) => {
  const randomUUID = jest.fn();
  ids.forEach((id) => randomUUID.mockReturnValueOnce(id));
  Object.defineProperty(window, 'crypto', {configurable: true, value: {randomUUID}});
};

beforeEach(() => {
  container = document.createElement('div');
  modalRoot = document.createElement('div');
  modalRoot.id = 'modal-root';
  document.body.append(container, modalRoot);
  root = createRoot(container);
  selfId = creator.id;
  tnbBalance = 1000;
  setRequestIds('request-1', 'request-2', 'request-3');
  mockRequireAuthentication.mockReturnValue(true);
  (useIsAuthenticated as jest.Mock).mockReturnValue(true);
  (useDispatch as unknown as jest.Mock).mockReturnValue(() => Promise.resolve());
  (useSelector as unknown as jest.Mock).mockImplementation((selector) =>
    selector({
      self: {id: selfId},
      wallets: {wallets: {1: {balance: tnbBalance, currency: {ticker: 'TNB'}, id: 1, owner: selfId}}},
    }),
  );
  (getBountyApplications as jest.Mock).mockResolvedValue({...emptyPage, count: 1, results: [application]});
  (getBountyEvents as jest.Mock).mockResolvedValue(emptyPage);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  modalRoot.remove();
  jest.clearAllMocks();
});

it('shows the reward, its escrow and the terms of the bounty', async () => {
  (getBounty as jest.Mock).mockResolvedValue(makeBounty());

  await render();

  expect(getBounty).toHaveBeenCalledWith(31, expect.any(AbortSignal));
  expect(container.querySelector('h1')).toHaveTextContent('Fix the login form');
  expect(container).toHaveTextContent('250 TNB');
  expect(container).toHaveTextContent('Reward in escrow');
  expect(container).toHaveTextContent('Focus stays on the field');
  expect(container.querySelector('a[href="https://github.com/thenewboston/frontend"]')).toHaveAttribute(
    'rel',
    'noopener noreferrer nofollow',
  );
});

it('says when a bounty does not exist', async () => {
  (getBounty as jest.Mock).mockRejectedValue(apiError(404, {code: 'not_found', message: 'Not found.'}));

  await render();

  expect(container).toHaveTextContent('Bounty not found');
});

it('asks a guest to sign in before applying', async () => {
  selfId = 0;
  mockRequireAuthentication.mockReturnValue(false);
  (useIsAuthenticated as jest.Mock).mockReturnValue(false);
  (getBounty as jest.Mock).mockResolvedValue(makeBounty({permitted_actions: ['apply']}));

  await render();
  await click(buttonWithText(container, 'Apply'));

  expect(mockRequireAuthentication).toHaveBeenCalledWith('apply to this bounty');
  expect(dialog()).toBeNull();
});

it('sends an application and reloads the bounty', async () => {
  selfId = developer.id;
  (getBounty as jest.Mock).mockResolvedValue(makeBounty({permitted_actions: ['apply']}));
  (applyToBounty as jest.Mock).mockResolvedValue(application);

  await render();
  await click(buttonWithText(container, 'Apply'));
  await enterValue(dialog().querySelector('[name="proposal"]'), 'Keep focus on the field that failed');
  await enterValue(dialog().querySelector('[name="links"]'), 'https://github.com/dev_ana');
  await enterValue(dialog().querySelector('[name="estimated_days"]'), '5');
  await click(buttonWithText(dialog(), 'Send application'));
  await flush();

  expect(applyToBounty).toHaveBeenCalledWith(31, {
    estimated_days: 5,
    experience: '',
    links: ['https://github.com/dev_ana'],
    proposal: 'Keep focus on the field that failed',
    request_id: 'request-1',
  });
  expect(getBounty).toHaveBeenCalledTimes(2);
  expect(dialog()).toBeNull();
});

it('lets the creator select a developer after confirming', async () => {
  const assigned = makeBounty({developer, status: 'in_progress', version: 4});
  (getBounty as jest.Mock).mockResolvedValue(makeBounty({permitted_actions: ['accept_application', 'cancel']}));
  (acceptBountyApplication as jest.Mock).mockResolvedValue(assigned);

  await render();
  expect(container).toHaveTextContent('Keep focus on the field that failed');

  await click(buttonWithText(container, 'Select developer'));
  expect(dialog()).toHaveTextContent('Every other pending application is declined');
  expect(acceptBountyApplication).not.toHaveBeenCalled();

  await click(buttonWithText(dialog(), 'Select developer'));
  await flush();

  expect(acceptBountyApplication).toHaveBeenCalledWith(31, 9, {expected_version: 3, request_id: 'request-1'});
  expect(container).toHaveTextContent('In progress');
  expect(container).toHaveTextContent('dev_ana');
});

it('lets the developer submit work for review', async () => {
  selfId = developer.id;
  const bounty = makeBounty({developer, permitted_actions: ['submit', 'abandon', 'dispute'], status: 'in_progress'});
  (getBounty as jest.Mock).mockResolvedValue(bounty);
  (performBountyTransition as jest.Mock).mockResolvedValue({...bounty, permitted_actions: [], status: 'submitted'});

  await render();
  await click(buttonWithText(container, 'Submit work'));
  await enterValue(dialog().querySelector('[name="summary"]'), 'Focus now stays on the failed field.');
  await enterValue(
    dialog().querySelector('[name="pull_request_url"]'),
    'https://github.com/thenewboston/frontend/pull/40',
  );
  await click(buttonWithText(dialog(), 'Submit for review'));
  await flush();

  expect(performBountyTransition).toHaveBeenCalledWith(31, 'submit', {
    deliverable_urls: [],
    expected_version: 3,
    instructions: '',
    pull_request_url: 'https://github.com/thenewboston/frontend/pull/40',
    request_id: 'request-1',
    summary: 'Focus now stays on the failed field.',
    testing_notes: '',
  });
  expect(container).toHaveTextContent('Awaiting review');
});

it('pays the developer only after the creator confirms the approval', async () => {
  const bounty = makeBounty({developer, permitted_actions: ['approve', 'request_revision'], status: 'submitted'});
  (getBounty as jest.Mock).mockResolvedValue(bounty);
  (performBountyTransition as jest.Mock).mockResolvedValue({
    ...bounty,
    escrow: {...bounty.escrow!, outstanding_amount: 0, status: 'released'},
    permitted_actions: [],
    status: 'completed',
  });

  await render();
  await click(buttonWithText(container, 'Approve and pay'));

  expect(dialog()).toHaveTextContent('The 250 TNB held in escrow is released to dev_ana');
  expect(performBountyTransition).not.toHaveBeenCalled();

  await click(buttonWithText(dialog(), 'Approve and pay 250 TNB'));
  await flush();

  expect(performBountyTransition).toHaveBeenCalledWith(31, 'approve', {expected_version: 3, request_id: 'request-1'});
  expect(container).toHaveTextContent('Paid to developer');
  expect(displayToast).toHaveBeenCalledWith('Work approved. 250 TNB was paid to dev_ana.', 'SUCCESS');
});

it('requires a reason before opening a dispute', async () => {
  selfId = developer.id;
  (getBounty as jest.Mock).mockResolvedValue(
    makeBounty({developer, permitted_actions: ['dispute'], status: 'revision_requested'}),
  );
  (performBountyTransition as jest.Mock).mockResolvedValue(makeBounty({status: 'disputed'}));

  await render();
  await click(buttonWithText(container, 'Open dispute'));

  const confirm = buttonWithText(dialog(), 'Open dispute')!;
  expect(confirm).toBeDisabled();

  await enterValue(dialog().querySelector('textarea'), 'The creator added new requirements.');
  expect(confirm).toBeEnabled();
  await click(confirm);
  await flush();

  expect(performBountyTransition).toHaveBeenCalledWith(31, 'dispute', {
    expected_version: 3,
    reason: 'The creator added new requirements.',
    request_id: 'request-1',
  });
});

it('reloads the bounty and explains a conflict instead of acting on a stale version', async () => {
  const bounty = makeBounty({developer, permitted_actions: ['approve'], status: 'submitted'});
  (getBounty as jest.Mock).mockResolvedValueOnce(bounty).mockResolvedValueOnce({
    ...bounty,
    permitted_actions: [],
    status: 'disputed',
    version: 5,
  });
  (performBountyTransition as jest.Mock).mockRejectedValue(
    apiError(409, {code: 'stale_version', message: 'The bounty changed.'}),
  );

  await render();
  await click(buttonWithText(container, 'Approve and pay'));
  await click(buttonWithText(dialog(), 'Approve and pay 250 TNB'));
  await flush();

  expect(getBounty).toHaveBeenCalledTimes(2);
  expect(dialog()).toBeNull();
  expect(container).toHaveTextContent('This bounty changed while you had it open, so nothing was done.');
  expect(container).toHaveTextContent('Disputed');
});

it('keeps the confirmation open and retries with the same request ID when the response is lost', async () => {
  const bounty = makeBounty({permitted_actions: ['cancel']});
  (getBounty as jest.Mock).mockResolvedValue(bounty);
  (performBountyTransition as jest.Mock)
    .mockRejectedValueOnce(new Error('Network Error'))
    .mockResolvedValueOnce({...bounty, permitted_actions: [], status: 'cancelled'});

  await render();
  await click(buttonWithText(container, 'Cancel and refund'));
  await click(buttonWithText(dialog(), 'Cancel and refund 250 TNB'));
  await flush();

  expect(displayToast).toHaveBeenCalledWith('The action could not be completed. Try again.', 'ERROR');
  expect(dialog()).not.toBeNull();

  await click(buttonWithText(dialog(), 'Cancel and refund 250 TNB'));
  await flush();

  const requestIds = (performBountyTransition as jest.Mock).mock.calls.map(([, , body]) => body.request_id);
  expect(requestIds).toEqual(['request-1', 'request-1']);
  expect(container).toHaveTextContent('Cancelled');
});

it('will not publish a draft the wallet cannot fund', async () => {
  tnbBalance = 100;
  (getBounty as jest.Mock).mockResolvedValue(
    makeBounty({escrow: null, permitted_actions: ['edit', 'publish', 'cancel'], published_at: null, status: 'draft'}),
  );

  await render();
  await click(buttonWithText(container, 'Publish and fund'));

  expect(dialog()).toHaveTextContent('Publishing moves the full 250 TNB reward from your wallet into escrow');
  expect(dialog()).toHaveTextContent('Your wallet holds 100 TNB, which is less than the reward.');
  expect(buttonWithText(dialog(), 'Publish and reserve 250 TNB')).toBeDisabled();
});

it('shows the error the API gives for an action it refuses', async () => {
  (getBounty as jest.Mock).mockResolvedValue(
    makeBounty({escrow: null, permitted_actions: ['publish'], published_at: null, status: 'draft'}),
  );
  (performBountyTransition as jest.Mock).mockRejectedValue(
    apiError(400, [
      {code: 'insufficient_balance', message: 'Publishing reserves 250 TNB, but your wallet holds 100 TNB.'},
    ]),
  );

  await render();
  await click(buttonWithText(container, 'Publish and fund'));
  await click(buttonWithText(dialog(), 'Publish and reserve 250 TNB'));
  await flush();

  expect(displayToast).toHaveBeenCalledWith('Publishing reserves 250 TNB, but your wallet holds 100 TNB.', 'ERROR');
});
