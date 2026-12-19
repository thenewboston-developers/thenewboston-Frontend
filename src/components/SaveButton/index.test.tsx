import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {getSavedTargets, setSaved} from 'api/savedItems';
import {SavedTarget} from 'types/savedItems';
import {displayErrorToast} from 'utils/toasts';

import SaveButton from './index';
import SavedItemsProvider from './Provider';

jest.mock('api/savedItems', () => ({getSavedTargets: jest.fn(), setSaved: jest.fn()}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn()}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

describe('SaveButton', () => {
  let container: HTMLDivElement;
  let root: Root;

  const buttons = () => Array.from(container.querySelectorAll('button'));
  const render = (owner = 1) =>
    act(async () => {
      root.render(
        <SavedItemsProvider key={owner}>
          <SaveButton kind="post" targetId={9} />
          <SaveButton kind="comment" targetId={9} />
          <SaveButton kind="post" targetId={9} />
        </SavedItemsProvider>,
      );
    });

  beforeEach(() => {
    jest.mocked(getSavedTargets).mockResolvedValue([]);
    jest.mocked(setSaved).mockResolvedValue(undefined);
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => act(() => root.unmount()));

  it('keeps private controls and lookups off guest pages', async () => {
    await act(async () => root.render(<SaveButton kind="post" targetId={1} />));
    expect(buttons()).toHaveLength(0);
    expect(getSavedTargets).not.toHaveBeenCalled();
  });

  it('reads the index once, separates overlapping ids, and updates every copy of a bookmark', async () => {
    jest.mocked(getSavedTargets).mockResolvedValue([{kind: 'comment', target_id: 9}]);
    await render();
    expect(getSavedTargets).toHaveBeenCalledTimes(1);
    expect(buttons().map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
    await act(async () => buttons()[0].click());
    expect(setSaved).toHaveBeenCalledWith('post', 9, true);
    expect(buttons()[2]).toHaveAttribute('aria-label', 'Remove from Saved');
    await act(async () => buttons()[2].click());
    expect(setSaved).toHaveBeenCalledWith('post', 9, false);
    expect(buttons()[0]).toHaveAttribute('aria-pressed', 'false');
    expect(buttons()[1]).toHaveAttribute('aria-pressed', 'true');
  });

  it('rejects duplicate writes, keeps the old state on failure and allows retrying', async () => {
    jest.mocked(setSaved).mockRejectedValueOnce(new Error('offline'));
    await render();
    await act(async () => {
      buttons()[0].click();
      buttons()[2].click();
    });
    expect(setSaved).toHaveBeenCalledTimes(1);
    expect(displayErrorToast).toHaveBeenCalledTimes(1);
    expect(buttons()[0]).toHaveAttribute('aria-pressed', 'false');
    await act(async () => buttons()[0].click());
    expect(buttons()[0]).toHaveAttribute('aria-pressed', 'true');
  });

  it('can retry a failed index lookup without changing the bookmark', async () => {
    jest.mocked(getSavedTargets).mockRejectedValueOnce(new Error('offline'));
    await render();
    expect(buttons()[0]).toHaveAttribute('aria-label', 'Retry loading saved items');
    await act(async () => buttons()[0].click());
    expect(buttons()[0]).toHaveAttribute('aria-label', 'Save for later');
    expect(setSaved).not.toHaveBeenCalled();
  });

  it('ignores late private data after switching accounts', async () => {
    let finish!: (keys: SavedTarget[]) => void;
    jest.mocked(getSavedTargets).mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    await render(1);
    expect(buttons()[0]).toBeDisabled();
    await render(2);
    expect(jest.mocked(getSavedTargets).mock.calls[0][0].aborted).toBe(true);
    await act(async () => finish([{kind: 'post', target_id: 9}]));
    expect(buttons()[0]).toHaveAttribute('aria-pressed', 'false');
  });
});
