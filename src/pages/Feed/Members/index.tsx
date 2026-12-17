import {useEffect, useRef, useState} from 'react';

import {DirectoryMember, DirectoryPage, getMembers} from 'api/userSearch';
import Avatar from 'components/Avatar';
import Loader from 'components/Loader';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';

import * as S from './Styles';

const MAX_PAGE_SIZE = 100;
const PAGE_SIZE = 50;
const REFRESH_INTERVAL = 45000;

type MemberRequest = {loaded: number; refresh?: boolean};

const fetchPage = async ({loaded, refresh}: MemberRequest, signal: AbortSignal) => {
  if (!refresh) return getMembers(loaded, PAGE_SIZE, signal);

  // A single request normally covers everyone online. Only refresh additional pages
  // if the online group spans them and the reader has already loaded them.
  let page = await getMembers(0, loaded > PAGE_SIZE ? MAX_PAGE_SIZE : PAGE_SIZE, signal);
  while (!signal.aborted && page.next && page.results.length < Math.min(loaded, page.online_count)) {
    const limit = Math.min(MAX_PAGE_SIZE, loaded - page.results.length);
    // eslint-disable-next-line no-await-in-loop -- the next offset depends on the preceding page
    const next = await getMembers(page.results.length, limit, signal);
    if (!next.results.length) break;
    page = {...next, results: [...page.results, ...next.results]};
  }
  return page;
};

// Presence changes can move someone across a page boundary between requests.
const mergePage = (current: DirectoryPage | null, page: DirectoryPage, {refresh}: MemberRequest) => {
  const members = new Map<number, DirectoryMember>();
  // Keep previously loaded profiles when someone new appears above them. If accounts
  // were removed we can no longer trust the cached pages.
  const keepLoaded =
    current && (!refresh || (page.next && current.results.length > page.results.length && page.count >= current.count));
  if (keepLoaded) {
    for (const member of current.results) {
      members.set(member.id, refresh && member.is_online ? {...member, is_online: false} : member);
    }
  }
  page.results.forEach((member) => members.set(member.id, member));

  const results = Array.from(members.values());
  if (refresh && keepLoaded) results.sort((a, b) => a.username.toLowerCase().localeCompare(b.username.toLowerCase()));
  return {...page, results};
};

const Members = () => {
  const [directory, setDirectory] = useState<DirectoryPage | null>(null);
  const [failed, setFailed] = useState(false);
  const [request, setRequest] = useState<MemberRequest | null>({loaded: 0});
  const list = useRef<HTMLDivElement>(null);
  const loading = !!request && !request.refresh;
  const members = directory?.results ?? [];
  const hasMore = !!directory?.next && members.length < directory.count;

  useEffect(() => {
    if (!request) return;
    const controller = new AbortController();
    const {signal} = controller;
    setFailed(false);

    (async () => {
      try {
        const page = await fetchPage(request, signal);
        if (!signal.aborted) setDirectory((current) => mergePage(current, page, request));
      } catch {
        if (!signal.aborted && !request.refresh) setFailed(true);
      } finally {
        if (!signal.aborted) setRequest(null);
      }
    })();

    return () => controller.abort();
  }, [request]);

  useEffect(() => {
    if (!directory || request || failed) return;
    const timer = window.setInterval(() => {
      if (document.hidden || !list.current?.getClientRects().length) return;
      setRequest({loaded: members.length, refresh: true});
    }, REFRESH_INTERVAL);
    return () => window.clearInterval(timer);
  }, [directory, failed, members.length, request]);

  const handleScroll = () => {
    const element = list.current;
    if (!element || !hasMore || loading || failed) return;
    if (element.scrollHeight - element.scrollTop - element.clientHeight < 160) loadMore();
  };

  const loadMore = () => setRequest({loaded: members.length});

  const renderGroup = (online: boolean, count: number) => {
    const group = members.filter((member) => member.is_online === online);
    if (!group.length) return null;

    return (
      <>
        <S.GroupTitle>
          {online ? 'Online' : 'Offline'} · {count.toLocaleString()}
        </S.GroupTitle>
        <S.Rows>{group.map(renderMember)}</S.Rows>
      </>
    );
  };

  const renderMember = ({avatar, id, is_online, username}: DirectoryMember) => (
    <li key={id}>
      <S.Profile
        {...analyticsTarget('open_profile')}
        $online={is_online}
        aria-label={`${username}, ${is_online ? 'online' : 'offline'}`}
        title={username}
        to={`/profile/${id}`}
      >
        <S.Portrait>
          <Avatar fallbackName={username} loading="lazy" size="32px" src={avatar} />
          {is_online && <S.OnlineDot />}
        </S.Portrait>
        <S.Username>{username}</S.Username>
      </S.Profile>
    </li>
  );

  return (
    <S.Container {...analyticsArea('feed_members')}>
      <S.Header>
        Members
        {directory && <S.Count>{directory.count.toLocaleString()}</S.Count>}
      </S.Header>
      <S.List aria-busy={loading} onScroll={handleScroll} ref={list}>
        {directory && renderGroup(true, directory.online_count)}
        {directory && renderGroup(false, directory.count - directory.online_count)}
        {directory?.count === 0 && <S.Status>No members yet.</S.Status>}
        {loading && (
          <S.Status aria-label="Loading members" role="status">
            <Loader size={20} />
          </S.Status>
        )}
        {!loading && (failed || hasMore) && (
          <S.Status>
            {failed && <span role="alert">Couldn’t load members.</span>}
            <S.Action onClick={loadMore} type="button">
              {failed ? 'Try again' : 'Show more members'}
            </S.Action>
          </S.Status>
        )}
      </S.List>
    </S.Container>
  );
};

export default Members;
