import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {useDispatch, useSelector} from 'react-redux';
import {MemoryRouter, Route, Routes} from 'react-router-dom';

import {createBounty, performBountyTransition} from 'api/marketplace';
import {toLocalInputValue} from 'utils/marketplace';

import {apiError, buttonWithText, click, enterValue, fieldByLabel, flush, makeBounty} from '../testFixtures';

import BountyForm, {parseSkills} from '.';

jest.mock('axios', () => ({}));
jest.mock('api/marketplace', () => ({
  createBounty: jest.fn(),
  getBounty: jest.fn(),
  performBountyTransition: jest.fn(),
  updateBountyDraft: jest.fn(),
}));
jest.mock('dispatchers/wallets', () => ({getAllUserWallets: jest.fn()}));
jest.mock('hooks', () => ({useIsAuthenticated: () => true}));
jest.mock('react-markdown', () => ({children}: {children: string}) => <div>{children}</div>);
jest.mock('react-redux', () => ({useDispatch: jest.fn(), useSelector: jest.fn()}));
jest.mock('remark-gfm', () => () => undefined);
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn(), displayToast: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let modalRoot: HTMLDivElement;
let root: Root;
let tnbBalance: number;

const dialog = () => modalRoot.querySelector('[role="dialog"]') as HTMLElement;
const field = (label: string) => fieldByLabel(container, label);

const render = async () => {
  await act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={['/create']}>
        <Routes>
          <Route element={<BountyForm />} path="/create" />
          <Route element={<p>Bounty page</p>} path="/marketplace/bounties/:bountyId" />
        </Routes>
      </MemoryRouter>,
    ),
  );
};

const fillForm = async (reward = '250') => {
  await enterValue(field('Title'), 'Fix the login form');
  await enterValue(field('Description'), 'Focus jumps to the top of the page.');
  await enterValue(field('Acceptance criteria'), '- Focus stays on the field');
  await enterValue(field('Category'), 'frontend');
  await enterValue(field('Skills'), 'React, CSS, react');
  await enterValue(field('Repository URL'), 'https://github.com/thenewboston/frontend');
  await enterValue(field('Reward (TNB)'), reward);
};

beforeEach(() => {
  container = document.createElement('div');
  modalRoot = document.createElement('div');
  modalRoot.id = 'modal-root';
  document.body.append(container, modalRoot);
  root = createRoot(container);
  tnbBalance = 1000;
  Object.defineProperty(window, 'crypto', {
    configurable: true,
    value: {randomUUID: jest.fn().mockReturnValueOnce('create-intent').mockReturnValue('request-1')},
  });
  (useDispatch as unknown as jest.Mock).mockReturnValue(() => Promise.resolve());
  (useSelector as unknown as jest.Mock).mockImplementation((selector) =>
    selector({
      self: {id: 1},
      wallets: {wallets: {1: {balance: tnbBalance, currency: {ticker: 'TNB'}, id: 1, owner: 1}}},
    }),
  );
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  modalRoot.remove();
  jest.clearAllMocks();
});

it('explains every missing field instead of saving', async () => {
  await render();
  await act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
  });
  await flush();

  expect(container).toHaveTextContent('Give the bounty a title.');
  expect(container).toHaveTextContent('Describe the work.');
  expect(container).toHaveTextContent('List what the work must do to be approved.');
  expect(container).toHaveTextContent('Choose a category.');
  expect(container).toHaveTextContent('Enter a reward in TNB.');
  expect(createBounty).not.toHaveBeenCalled();
});

it('rejects links that are not GitHub and deadlines out of range', async () => {
  await render();
  await enterValue(field('Repository URL'), 'https://gitlab.com/owner/repo');
  await enterValue(field('Applications close'), toLocalInputValue(new Date(Date.now() + 10 * 60 * 1000)));
  await act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
  });
  await flush();

  expect(container).toHaveTextContent('Enter a GitHub repository, like https://github.com/owner/repo.');
  expect(container).toHaveTextContent('Choose a time between 1 hour and 90 days from now.');
});

it('saves a draft with the fields the API expects', async () => {
  (createBounty as jest.Mock).mockResolvedValue(makeBounty({status: 'draft'}));

  await render();
  await fillForm();
  await click(buttonWithText(container, 'Save draft'));
  await flush();

  expect(createBounty).toHaveBeenCalledWith(
    expect.objectContaining({
      category: 'frontend',
      difficulty: 'intermediate',
      issue_url: '',
      repository_url: 'https://github.com/thenewboston/frontend',
      request_id: 'request-1',
      reward: 250,
      skills: ['react', 'css'],
      title: 'Fix the login form',
      work_duration_days: 7,
    }),
  );
  expect(container).toHaveTextContent('Bounty page');
});

it('shows the funding summary and blocks publishing above the balance', async () => {
  tnbBalance = 100;

  await render();
  await fillForm('250');

  expect(container).toHaveTextContent('Your TNB balance100 TNB');
  expect(container).toHaveTextContent('Reserved when published250 TNB');
  expect(container).toHaveTextContent('Your balance is below the reward.');
  expect(buttonWithText(container, 'Review and publish')).toBeDisabled();
  expect(buttonWithText(container, 'Save draft')).toBeEnabled();
});

it('confirms that publishing reserves the reward, then saves and publishes', async () => {
  const draft = makeBounty({id: 44, status: 'draft', version: 1});
  (createBounty as jest.Mock).mockResolvedValue(draft);
  (performBountyTransition as jest.Mock).mockResolvedValue({...draft, status: 'open', version: 2});

  await render();
  await fillForm();
  await click(buttonWithText(container, 'Review and publish'));
  await flush();

  expect(dialog()).toHaveTextContent('Publishing moves the full 250 TNB reward from your wallet into escrow');
  expect(createBounty).not.toHaveBeenCalled();

  await click(buttonWithText(dialog(), 'Publish and reserve 250 TNB'));
  await flush();

  expect(createBounty).toHaveBeenCalledTimes(1);
  expect(performBountyTransition).toHaveBeenCalledWith(44, 'publish', {expected_version: 1, request_id: 'request-1'});
  expect(container).toHaveTextContent('Bounty page');
});

it('maps field errors from the API onto the form', async () => {
  (createBounty as jest.Mock).mockRejectedValue(
    apiError(400, {
      application_deadline: [{code: 'invalid', message: 'Applications must stay open at least an hour.'}],
    }),
  );

  await render();
  await fillForm();
  await click(buttonWithText(container, 'Save draft'));
  await flush();

  expect(container).toHaveTextContent('Applications must stay open at least an hour.');
});

it('reads skills the way the API stores them', () => {
  expect(parseSkills(' React ,node.js,, REACT ')).toEqual(['react', 'node.js']);
});
