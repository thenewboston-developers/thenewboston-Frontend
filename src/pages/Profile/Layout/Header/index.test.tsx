import {act, ReactElement} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, Route, Routes, useLocation} from 'react-router-dom';

import {createFollower, deleteFollower} from 'api/followers';
import {ToastType} from 'enums';
import {UserReadSerializer, UserStatsSerializer} from 'types';
import {displayErrorToast, displayToast} from 'utils/toasts';

import Header from './index';

jest.mock('api/followers', () => ({createFollower: jest.fn(), deleteFollower: jest.fn()}));
jest.mock('dispatchers/userStats', () => ({getUserStats: (id: number) => ({id, type: 'getUserStats'})}));
jest.mock('modals/FullScreenImageModal', () => ({images}: {images: string[]}) => <div>Full image {images[0]}</div>);
jest.mock('modals/ProfileEditModal', () => () => <div>Edit profile form</div>);
jest.mock('modals/SendModal', () => () => <div>Send form</div>);
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn(), displayToast: jest.fn()}));
// Copying works where there is a clipboard, which the click stands in for here
jest.mock(
  'react-copy-to-clipboard',
  () =>
    ({
      children,
      onCopy,
      text,
    }: {
      children: ReactElement;
      onCopy(text: string, isCopied: boolean): void;
      text: string;
    }) => <span onClick={() => onCopy(text, true)}>{children}</span>,
);
const mockDispatch = jest.fn();
const mockRequireAuthentication = jest.fn();
let mockSelf: Omit<Partial<UserReadSerializer>, 'id'> & {id: number | null} = {id: null};
let mockUser: Partial<UserReadSerializer> | null = null;
let mockUserStats: Record<string, Partial<UserStatsSerializer>> = {};
jest.mock('hooks', () => ({
  useRequireAuthentication: () => mockRequireAuthentication,
  useToggle: jest.requireActual('hooks/useToggle').default,
  useUser: () => mockUser,
}));
jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: (selector: (state: unknown) => unknown) => selector({self: mockSelf, userStats: mockUserStats}),
}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let currentAddress = '';
let root: Root;

const MEMBER = {avatar: null, banner: null, bio: 'Keep building.', id: 5, username: 'bucky'};
const STATS = {
  date_joined: '2025-09-14T12:30:00Z',
  default_wallet_balance: 1200,
  followers_count: 3,
  following_count: 2,
  follows_self: false,
  id: 5,
  is_online: false,
  posts_count: 4,
  self_following: false,
};

const AddressProbe = () => {
  const location = useLocation();
  currentAddress = location.pathname;
  return null;
};
const button = (label: string) =>
  Array.from(container.querySelectorAll('button')).find(
    (element) => element.getAttribute('aria-label') === label || element.textContent === label,
  );
const click = async (element: Element) => {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
  });
};
const render = async (address = '/profile/5') => {
  await act(async () =>
    root.render(
      <MemoryRouter initialEntries={[address]}>
        <AddressProbe />
        <Routes>
          <Route element={<Header />} path="/profile/:id" />
          <Route element={<div>Messages</div>} path="*" />
        </Routes>
      </MemoryRouter>,
    ),
  );
};

beforeEach(() => {
  mockDispatch.mockResolvedValue(undefined);
  mockRequireAuthentication.mockReturnValue(true);
  mockSelf = {id: 9, username: 'viewer'};
  mockUser = MEMBER;
  mockUserStats = {5: STATS};
  (createFollower as jest.Mock).mockResolvedValue({});
  (deleteFollower as jest.Mock).mockResolvedValue(undefined);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('shows who the member is and when they joined', async () => {
  await render();

  expect(container.querySelector('h1')!.textContent).toBe('bucky');
  expect(container.textContent).toContain('Keep building.');
  expect(container.textContent).toContain('Joined September 2025');
});

it('holds the place of the member until they have arrived', async () => {
  mockUser = null;
  mockUserStats = {};
  await render();

  expect(container.querySelector('[aria-label="Loading the profile"]')!.getAttribute('aria-busy')).toBe('true');
  expect(container.querySelector('h1')).toBeNull();
  expect(button('Follow bucky')).toBeUndefined();
  expect(button('Message')).toBeUndefined();
});

it('offers to message, send coins to, and follow another member', async () => {
  await render();

  expect(button('Message')).toBeDefined();
  expect(button('Send')).toBeDefined();
  expect(button('Follow bucky')!.textContent).toBe('Follow');
  expect(button('Edit profile')).toBeUndefined();
  expect(button('Invite friends')).toBeUndefined();
});

it('offers to edit the profile in place of the other actions on the own profile', async () => {
  mockSelf = {...MEMBER, bio: 'Keep building.'};
  await render();

  expect(button('Edit profile')).toBeDefined();
  expect(button('Invite friends')).toBeDefined();
  expect(button('Message')).toBeUndefined();
  expect(button('Send')).toBeUndefined();
  expect(button('Follow bucky')).toBeUndefined();
  expect(button('Unfollow bucky')).toBeUndefined();

  await click(button('Edit profile')!);

  expect(container.textContent).toContain('Edit profile form');
});

it('asks the member for a bio on their own profile, and nobody else', async () => {
  mockUser = {...MEMBER, bio: ''};
  await render();

  expect(button('Add a bio to tell members about yourself')).toBeUndefined();

  mockSelf = {id: 5, username: 'bucky'};
  await act(async () => root.unmount());
  root = createRoot(container);
  await render();
  await click(button('Add a bio to tell members about yourself')!);

  expect(container.textContent).toContain('Edit profile form');
});

it('says that the member follows the reader, and offers to follow them back', async () => {
  mockUserStats = {5: {...STATS, follows_self: true}};
  await render();

  expect(container.textContent).toContain('Follows you');
  expect(button('Follow bucky')!.textContent).toBe('Follow back');
});

it('shows the member as followed while the request is on its way', async () => {
  let finishRequest = () => {};
  (createFollower as jest.Mock).mockReturnValue(
    new Promise<void>((resolve) => {
      finishRequest = resolve;
    }),
  );
  await render();
  await click(button('Follow bucky')!);

  expect(createFollower).toHaveBeenCalledWith({following: 5});
  expect(button('Unfollow bucky')!.getAttribute('aria-pressed')).toBe('true');
  expect(button('Unfollow bucky')!.disabled).toBe(true);
  expect(mockDispatch).not.toHaveBeenCalled();

  await act(async () => finishRequest());
});

it('reads the figures of the profile again once the member is followed', async () => {
  mockDispatch.mockImplementation(async () => {
    mockUserStats = {5: {...STATS, followers_count: 4, self_following: true}};
  });
  await render();
  await click(button('Follow bucky')!);

  expect(mockDispatch).toHaveBeenCalledWith({id: 5, type: 'getUserStats'});
  expect(button('Unfollow bucky')!.disabled).toBe(false);
});

it('unfollows a member who is followed', async () => {
  mockDispatch.mockImplementation(async () => {
    mockUserStats = {5: {...STATS, self_following: false}};
  });
  mockUserStats = {5: {...STATS, self_following: true}};
  await render();

  expect(button('Unfollow bucky')!.textContent).toContain('Following');

  await click(button('Unfollow bucky')!);

  expect(deleteFollower).toHaveBeenCalledWith(5);
  expect(button('Follow bucky')!.getAttribute('aria-pressed')).toBe('false');
});

it('takes the follow back and says so when it fails', async () => {
  (createFollower as jest.Mock).mockRejectedValue(new Error('offline'));
  await render();
  await click(button('Follow bucky')!);

  expect(button('Follow bucky')!.getAttribute('aria-pressed')).toBe('false');
  expect(displayErrorToast).toHaveBeenCalledWith('Error following bucky');
  expect(mockDispatch).not.toHaveBeenCalled();
});

it('keeps the follow when only reading the figures again fails', async () => {
  mockDispatch.mockRejectedValue(new Error('offline'));
  await render();
  await click(button('Follow bucky')!);

  expect(button('Unfollow bucky')).toBeDefined();
  expect(displayErrorToast).not.toHaveBeenCalled();
});

it('asks a visitor to sign in before following, messaging or sending', async () => {
  mockRequireAuthentication.mockReturnValue(false);
  mockSelf = {id: null};
  await render();

  await click(button('Follow bucky')!);
  await click(button('Message')!);
  await click(button('Send')!);

  expect(mockRequireAuthentication.mock.calls).toEqual([['follow bucky'], ['message bucky'], ['send coins to bucky']]);
  expect(createFollower).not.toHaveBeenCalled();
  expect(currentAddress).toBe('/profile/5');
  expect(container.textContent).not.toContain('Send form');
});

it('shows a visitor the follow button without waiting for the figures', async () => {
  mockSelf = {id: null};
  mockUserStats = {};
  await render();

  expect(button('Follow bucky')).toBeDefined();
});

it('holds the place of the follow button until it is known whether the member is followed', async () => {
  // Figures kept from an earlier visit say nothing about the reader
  mockUserStats = {5: {followers_count: 3, following_count: 2, id: 5}};
  await render();

  expect(button('Follow bucky')).toBeUndefined();
  expect(button('Unfollow bucky')).toBeUndefined();
  expect(button('Message')).toBeDefined();
});

it('opens the conversation with the member and the form that sends them coins', async () => {
  await render();
  await click(button('Send')!);

  expect(container.textContent).toContain('Send form');

  await click(button('Message')!);

  expect(currentAddress).toBe('/messages/5');
});

it('copies the address of the profile', async () => {
  await render();
  await click(button('Copy profile link')!);

  expect(displayToast).toHaveBeenCalledWith('Profile link copied', ToastType.SUCCESS);
});

it('marks a member who is online', async () => {
  await render();

  expect(container.querySelector('[aria-label="Online now"]')).toBeNull();

  mockUserStats = {5: {...STATS, is_online: true}};
  await act(async () => root.unmount());
  root = createRoot(container);
  await render();

  expect(container.querySelector('[aria-label="Online now"]')).not.toBeNull();
});

it('opens the banner and the picture of a member who has them', async () => {
  mockUser = {...MEMBER, avatar: '/avatar.png', banner: '/banner.png'};
  await render();
  await click(button('View the banner of bucky')!);

  expect(container.textContent).toContain('Full image /banner.png');

  await click(button('View the picture of bucky')!);

  expect(container.textContent).toContain('Full image /avatar.png');
});

it('draws a banner for a member who has none, and leaves their default picture closed', async () => {
  await render();

  expect(button('View the banner of bucky')).toBeUndefined();
  expect(container.querySelector('svg')).not.toBeNull();
  expect(button('View the picture of bucky')!.disabled).toBe(true);
});
