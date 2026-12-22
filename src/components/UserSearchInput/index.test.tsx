import {act, useState} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {searchUsers} from 'api/userSearch';
import {UserReadSerializer} from 'types';

import UserSearchInput from '.';

jest.mock('api/userSearch', () => ({searchUsers: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
const ada = {avatar: null, id: 1, username: 'Ada'} as UserReadSerializer;
const bob = {avatar: null, id: 2, username: 'Bob'} as UserReadSerializer;
const search = jest.mocked(searchUsers);
let container: HTMLDivElement;
let input: HTMLInputElement;
let root: Root;

const Picker = () => {
  const [member, setMember] = useState<UserReadSerializer | null>(ada);
  return (
    <form>
      <UserSearchInput
        errors={{}}
        label="Find a member"
        name="opponent"
        onChange={setMember}
        touched={{}}
        value={member}
      />
      <output>{member?.id}</output>
    </form>
  );
};

const pause = async () => act(async () => jest.advanceTimersByTime(300));
const press = (key: string) => {
  const event = new KeyboardEvent('keydown', {bubbles: true, cancelable: true, key});
  act(() => {
    input.dispatchEvent(event);
  });
  expect(event.defaultPrevented).toBe(true);
};
const type = (value: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });

beforeEach(() => {
  jest.useFakeTimers();
  search.mockReset().mockResolvedValue([bob]);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root.render(<Picker />));
  input = container.querySelector<HTMLInputElement>('input')!;
  act(() => input.focus());
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

it('shows the supplied member without a search and returns focus on clear', async () => {
  await pause();
  expect(input).toHaveAccessibleName('Find a member');
  expect(input).toHaveValue('Ada');
  expect(search).not.toHaveBeenCalled();
  press('Enter');

  const clear = container.querySelector<HTMLButtonElement>('button[aria-label="Clear selection"]')!;
  act(() => clear.focus());
  act(() => clear.click());
  expect(input).toHaveFocus();
  expect(input).toHaveValue('');
  expect(container.querySelector('output')).toBeEmptyDOMElement();
});

it('editing invalidates the member immediately and Enter picks a result without submitting', async () => {
  type('bo');
  expect(container.querySelector('output')).toBeEmptyDOMElement();
  expect(input).toHaveValue('bo');
  press('Enter');
  await pause();
  press('ArrowDown');
  const option = container.querySelector('[role="option"]')!;
  expect(input).toHaveAttribute('aria-activedescendant', option.id);
  expect(option).toHaveAttribute('aria-selected', 'true');
  press('Enter');
  expect(input).toHaveFocus();
  expect(input).toHaveValue('Bob');
  expect(input).toHaveAttribute('aria-expanded', 'false');
  expect(container.querySelector('output')).toHaveTextContent('2');
});

it('discards a late result and dismisses suggestions with Escape', async () => {
  let finish!: (results: UserReadSerializer[]) => void;
  search.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  type('ad');
  await pause();
  type('bo');
  await pause();
  await act(async () => finish([ada]));
  expect(container.querySelector('[role="option"]')).toHaveAccessibleName('Bob');
  press('Escape');
  expect(container.querySelector('[role="listbox"]')).toBeNull();
  expect(container.querySelector('output')).toBeEmptyDOMElement();
});
