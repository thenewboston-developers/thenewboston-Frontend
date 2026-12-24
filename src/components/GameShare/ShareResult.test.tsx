import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import ShareResult from './ShareResult';

const mockRequireAuthentication = jest.fn();
jest.mock('hooks', () => ({useRequireAuthentication: () => mockRequireAuthentication}));
jest.mock('modals/PostModal', () => ({feedDraft}: {feedDraft: string}) => <textarea readOnly value={feedDraft} />);

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let modal: HTMLDivElement;
let root: Root;
const copy = jest.fn();
const share = jest.fn();
const chess = <ShareResult detail="Checkmate" game="chess" matchPath="/chess/matches/7" outcome="win" />;
const url = `${window.location.origin}/chess/matches/7`;
const text = 'Chess on thenewboston · Win · Checkmate';

const click = async (label: string) => {
  const button = Array.from(document.querySelectorAll('button')).find((element) => element.textContent === label)!;
  await act(async () => button.click());
};

const open = async (game = chess) => {
  await act(async () => root.render(game));
  await click('Share result');
};

beforeEach(() => {
  container = document.createElement('div');
  modal = document.createElement('div');
  modal.id = 'modal-root';
  document.body.append(container, modal);
  root = createRoot(container);
  mockRequireAuthentication.mockReturnValue(true);
  Object.defineProperties(navigator, {
    clipboard: {configurable: true, value: {writeText: copy}},
    share: {configurable: true, value: share},
  });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  modal.remove();
  Reflect.deleteProperty(navigator, 'clipboard');
  Reflect.deleteProperty(navigator, 'share');
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

it('previews before composing an editable feed post with the match URL', async () => {
  await open();
  expect(modal).toHaveTextContent('Win · Checkmate');
  expect(mockRequireAuthentication).not.toHaveBeenCalled();
  expect(container.querySelector('textarea')).toBeNull();
  await click('Share to thenewboston feed');
  expect(container.querySelector('textarea')).toHaveValue(`${text}\n${url}`);
});

it('shares Startrail scores with the same daily puzzle and keeps the route out of the result', async () => {
  await open(
    <ShareResult
      detail="2026-12-24 · 8/8 stars · 18 moves"
      game="startrail"
      matchPath="/startrail/home?date=2026-12-24"
      outcome="complete"
    />,
  );
  expect(modal).toHaveTextContent('Your route stays private.');
  await click('Copy result');
  expect(copy).toHaveBeenCalledWith(
    `Startrail on thenewboston · Final result · 2026-12-24 · 8/8 stars · 18 moves\n${window.location.origin}/startrail/home?date=2026-12-24`,
  );
});

it('allows sharing without signing in but gates the feed', async () => {
  mockRequireAuthentication.mockReturnValue(false);
  await open(<ShareResult detail="vs. computer" game="battleship" outcome="loss" />);
  await click('Copy result');
  expect(copy).toHaveBeenCalledWith(
    `Shoal Survey on thenewboston · Loss · vs. computer\n${window.location.origin}/shoal-survey/home`,
  );
  expect(modal).toHaveTextContent('Copied!');
  await click('Share to thenewboston feed');
  expect(mockRequireAuthentication).toHaveBeenCalled();
  expect(container.querySelector('textarea')).toBeNull();
  expect(modal).toBeEmptyDOMElement();
});

it('keeps an open share on the result that was clicked and offers a manual copy fallback', async () => {
  await open();
  await act(async () => root.render(<ShareResult game="slots" outcome="loss" visible={false} />));
  copy.mockRejectedValueOnce(new Error('Denied'));
  await click('Copy result');
  expect(modal.querySelector('textarea')).toHaveValue(`${text}\n${url}`);
});

it('uses the native share sheet if available and treats dismissal as cancellation', async () => {
  share.mockRejectedValueOnce(new DOMException('Dismissed', 'AbortError'));
  await open();
  await click('More apps');
  expect(share).toHaveBeenCalledWith({text, title: 'Chess result', url});
  expect(modal.querySelector('[role="alert"]')).toBeNull();
  expect(copy).not.toHaveBeenCalled();
});

it('opens social composers with the result and URL only when requested', async () => {
  const popup = jest.spyOn(window, 'open').mockReturnValue(null);
  await open();
  expect(popup).not.toHaveBeenCalled();
  await click('Post on X');
  await click('WhatsApp');
  await click('Reddit');
  const links = popup.mock.calls.map(([href]) => new URL(String(href)));
  expect(links[0].searchParams.get('text')).toBe(text);
  expect(links[0].searchParams.get('url')).toBe(url);
  expect(links[1].searchParams.get('text')).toBe(`${text}\n${url}`);
  expect(links[2].searchParams.get('title')).toBe(text);
  expect(links[2].searchParams.get('url')).toBe(url);
});
