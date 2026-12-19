import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, useLocation} from 'react-router-dom';

import {searchProfiles} from 'api/userSearch';

import NewMessage from './index';

jest.mock('api/userSearch', () => ({searchProfiles: jest.fn()}));
jest.mock('react-redux', () => ({
  useSelector: (selector: (state: object) => unknown) => selector({self: {avatar: '/me.png', id: 7, username: 'Ada'}}),
}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const other = {avatar: null, bio: '', id: 42, username: 'adam'};
const self = {...other, id: 7, username: 'Ada'};

const Location = () => <output>{useLocation().pathname}</output>;

describe('NewMessage', () => {
  let container: HTMLDivElement;
  let onClose: jest.Mock;
  let root: Root;

  const results = () => Array.from(container.querySelectorAll('button')).filter((button) => button.textContent);
  const type = async (value: string) => {
    const input = container.querySelector('input')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
      input.dispatchEvent(new Event('input', {bubbles: true}));
    });
    await act(async () => jest.advanceTimersByTime(250));
  };

  beforeEach(async () => {
    jest.useFakeTimers();
    jest.mocked(searchProfiles).mockResolvedValue([]);
    container = document.createElement('div');
    onClose = jest.fn();
    root = createRoot(container);
    await act(async () => {
      root.render(
        <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={['/messages']}>
          <NewMessage onClose={onClose} />
          <Location />
        </MemoryRouter>,
      );
    });
  });

  afterEach(() => {
    act(() => root.unmount());
    jest.useRealTimers();
  });

  it('opens your own direct message before any search', async () => {
    expect(results()[0]).toHaveTextContent('Ada (you)');
    expect(results()[0].querySelector('img')).toHaveAttribute('src', '/me.png');
    await act(async () => results()[0].click());
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(container.querySelector('output')).toHaveTextContent('/messages/7');
    expect(searchProfiles).not.toHaveBeenCalled();
  });

  it('finds your handle once alongside other matches and opens the same private thread', async () => {
    jest.mocked(searchProfiles).mockResolvedValue([self, other]);
    await type(' @aDA ');
    expect(results()).toHaveLength(2);
    expect(results()[0]).toHaveTextContent('Ada (you)');
    expect(results()[1]).toHaveTextContent('adam');
    await act(async () => results()[0].click());
    expect(container.querySelector('output')).toHaveTextContent('/messages/7');
  });

  it('keeps a partial match for yourself even when the directory omits you', async () => {
    await type('da');
    expect(results()[0]).toHaveTextContent('Ada (you)');
    expect(container).not.toHaveTextContent('No member matches');
  });

  it('leaves unrelated searches and conversations alone', async () => {
    await type('zoe');
    expect(container).toHaveTextContent('No member matches');
    jest.mocked(searchProfiles).mockResolvedValue([other]);
    await type('adam');
    expect(results()).toHaveLength(1);
    await act(async () => results()[0].click());
    expect(container.querySelector('output')).toHaveTextContent('/messages/42');
  });
});
