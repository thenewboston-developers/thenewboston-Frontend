import {act, StrictMode} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {useDispatch} from 'react-redux';
import {MemoryRouter} from 'react-router-dom';

import {createUser} from 'dispatchers/users';
import {captureAnalyticsEvent} from 'utils/analytics';

import CreateAccountForm from './CreateAccountForm';

jest.mock('react-redux', () => ({useDispatch: jest.fn()}));
jest.mock('dispatchers/users', () => ({createUser: jest.fn()}));
jest.mock('hooks', () => ({useToggle: jest.requireActual('hooks/useToggle').default}));
jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));
jest.mock('utils/forms', () => ({handleFormikAPIError: jest.fn()}));
jest.mock('modals/PrivacyPolicyModal', () => () => null);
jest.mock('modals/TermsModal', () => () => null);

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const edit = async (name: string, value: string) => {
  const input = container.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });
};

const render = async () => {
  await act(async () =>
    root.render(
      <StrictMode>
        <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
          <CreateAccountForm />
        </MemoryRouter>
      </StrictMode>,
    ),
  );
};

beforeEach(() => {
  jest.clearAllMocks();
  (useDispatch as unknown as jest.Mock).mockReturnValue(jest.fn().mockResolvedValue(undefined));
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('counts a form view once even when React replays effects, without counting a start', async () => {
  await render();
  await render();

  expect(captureAnalyticsEvent).toHaveBeenCalledTimes(1);
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('signup_form_viewed');
});

it('counts only the first edit and never includes form values in analytics', async () => {
  await render();
  await edit('username', 'private_name');
  await edit('password', 'private_password');
  await edit('username', '');
  await edit('username', 'another_private_name');

  expect((captureAnalyticsEvent as jest.Mock).mock.calls).toEqual([['signup_form_viewed'], ['signup_form_started']]);
  expect(createUser).not.toHaveBeenCalled();
});

it('counts agreeing to terms as a first edit', async () => {
  await render();
  await act(async () => container.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click());

  expect((captureAnalyticsEvent as jest.Mock).mock.calls).toEqual([['signup_form_viewed'], ['signup_form_started']]);
});

it('keeps signup_started reserved for a valid submission', async () => {
  await render();
  await edit('username', 'member');

  await act(async () => container.querySelector('form')!.dispatchEvent(new Event('submit', {bubbles: true})));
  expect(captureAnalyticsEvent).not.toHaveBeenCalledWith('signup_started');
  expect(createUser).not.toHaveBeenCalled();

  await edit('password', 'private_password');
  await edit('confirmPassword', 'private_password');
  await act(async () => container.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click());
  await act(async () => container.querySelector<HTMLButtonElement>('button[type="submit"]')!.click());

  expect((captureAnalyticsEvent as jest.Mock).mock.calls).toEqual([
    ['signup_form_viewed'],
    ['signup_form_started'],
    ['signup_started'],
  ]);
  expect(createUser).toHaveBeenCalledWith({agree_to_terms: true, password: 'private_password', username: 'member'});
});
