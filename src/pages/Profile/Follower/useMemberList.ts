import {useCallback, useEffect, useRef, useState} from 'react';
import {useNavigationType} from 'react-router-dom';

import {getFollowers} from 'api/followers';
import {FollowerType} from 'enums';
import {displayErrorToast} from 'utils/toasts';

import {
  appendRows,
  getPageSize,
  getRememberedList,
  getRequestKey,
  LIST_CONFIGS,
  MemberList,
  refreshRows,
  rememberList,
  setFollowedByViewer,
} from './utils';

interface UseMemberListParams {
  // Raised to bring the list up to date
  reloadCount: number;
  search: string;
  type: FollowerType;
  userId: number | null;
  viewerId: number | null;
}

interface UseMemberListResult {
  hasFailed: boolean;
  // The next rows did not arrive, the way to them is a button until they do
  hasMoreFailed: boolean;
  // The rows on display answer an earlier request (another search)
  isLoading: boolean;
  list: MemberList | null;
  loadMore(): Promise<void>;
  retry(): void;
  updateFollowedByViewer(userId: number, isFollowedByViewer: boolean): void;
}

// The followers of a member, or the members they follow, a page at a time
const useMemberList = ({reloadCount, search, type, userId, viewerId}: UseMemberListParams): UseMemberListResult => {
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [hasMoreFailed, setHasMoreFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const navigationType = useNavigationType();
  const requestKey = getRequestKey(type, userId, viewerId, search);
  // Coming back to the list shows it as it was left, anything else starts from a fresh answer
  const [list, setList] = useState<MemberList | null>(() =>
    navigationType === 'POP' ? getRememberedList(requestKey) : null,
  );
  const isLoadingMoreRef = useRef(false);
  const listRef = useRef(list);
  const requestKeyRef = useRef(requestKey);
  const hasFailed = failedKey === requestKey;

  listRef.current = list;
  requestKeyRef.current = requestKey;

  useEffect(() => {
    if (!userId) return;

    let isCurrent = true;

    (async () => {
      try {
        const params = {
          ...LIST_CONFIGS[type].getParams(userId, search),
          page_size: getPageSize(listRef.current, requestKey),
        };
        const page = await getFollowers('', params);
        if (!isCurrent) return;

        setFailedKey(null);
        setHasMoreFailed(false);
        setList((shownList) => refreshRows(shownList, page, requestKey, search));
      } catch (error) {
        if (!isCurrent) return;

        displayErrorToast(`Error fetching ${type.toLowerCase()}`);
        setFailedKey(requestKey);
      }
    })();

    return () => {
      isCurrent = false;
    };
    // requestKey stands for the list that is asked for
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadCount, requestKey, retryCount]);

  useEffect(() => {
    if (list) rememberList(list);
  }, [list]);

  const loadMore = useCallback(async () => {
    const shownList = listRef.current;
    if (!shownList?.next || shownList.key !== requestKeyRef.current || isLoadingMoreRef.current) return;

    isLoadingMoreRef.current = true;

    try {
      const page = await getFollowers(shownList.next);
      setHasMoreFailed(false);
      // The list may have been replaced while the page was on its way
      setList((latestList) => (latestList?.key === shownList.key ? appendRows(latestList, page) : latestList));
    } catch (error) {
      displayErrorToast('Error fetching more members');
      setHasMoreFailed(true);
    } finally {
      isLoadingMoreRef.current = false;
    }
  }, []);

  const retry = useCallback(() => {
    setFailedKey(null);
    setRetryCount((count) => count + 1);
  }, []);

  const updateFollowedByViewer = useCallback(
    (memberId: number, isFollowedByViewer: boolean) => {
      setList((latestList) => latestList && setFollowedByViewer(latestList, type, memberId, isFollowedByViewer));
    },
    [type],
  );

  return {
    hasFailed,
    hasMoreFailed,
    isLoading: !hasFailed && !!list && list.key !== requestKey,
    list,
    loadMore,
    retry,
    updateFollowedByViewer,
  };
};

export default useMemberList;
