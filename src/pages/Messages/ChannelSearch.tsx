import {useEffect, useState} from 'react';
import {Search} from 'lucide-react';

import {getChannels} from 'api/rooms';
import type {ChannelList} from 'store/roomLists';

import {Notice, TextButton} from './Inbox/Styles';
import {Input} from './NewMessage/Styles';

const channelQuery = (text: string) => text.trim().replace(/^#/, '').toLowerCase();

type PageRequest = {after?: ChannelList; through: number};

export const useChannelSearch = (cached: ChannelList | null = null, onLoaded?: (list: ChannelList) => void) => {
  const [list, setList] = useState(cached);
  const [request, setRequest] = useState<PageRequest>({through: cached?.page ?? 1});
  const [status, setStatus] = useState<'error' | 'loading' | 'ready'>('loading');
  const [value, setValue] = useState('');
  const query = channelQuery(value);

  useEffect(() => {
    const {after, through} = request;
    const controller = new AbortController();
    const timer = window.setTimeout(
      async () => {
        try {
          // Refresh all previously visible pages together. Only "Show more" appends to an existing list.
          const channels = new Map(after?.channels.map((room) => [room.id, room]));
          let hasMore = true;
          let page = after?.page ?? 0;
          while (page < through && hasMore) {
            page += 1;
            // Each response tells us whether the next page still exists.
            // eslint-disable-next-line no-await-in-loop
            const {next, results} = await getChannels(query, page, controller.signal);
            if (controller.signal.aborted) return;
            for (const room of results) {
              if (room.kind === 'channel') channels.set(room.id, room);
            }
            hasMore = !!next;
          }
          const result = {channels: Array.from(channels.values()), hasMore, page};
          if (!query) onLoaded?.(result);
          setList(result);
          setStatus('ready');
        } catch {
          if (!controller.signal.aborted) setStatus('error');
        }
      },
      query && !after ? 250 : 0,
    );
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [onLoaded, query, request]);

  const handleSearch = (text: string) => {
    setValue(text);
    const next = channelQuery(text);
    if (query === next) return;
    const initial = next ? null : cached;
    setList(initial);
    requestPages({through: initial?.page ?? 1});
  };

  const requestPages = (pages: PageRequest) => {
    setStatus('loading');
    setRequest(pages);
  };

  return {
    channels: list?.channels ?? [],
    handleSearch,
    hasMore: list?.hasMore,
    loadMore: () => list && requestPages({after: list, through: list.page + 1}),
    query,
    retry: () => requestPages({...request}),
    status,
    value,
  };
};

type ChannelSearch = ReturnType<typeof useChannelSearch>;

export const ChannelSearchInput = ({search}: {search: ChannelSearch}) => (
  <>
    <Search aria-hidden size={18} />
    <Input
      aria-label="Search channels"
      autoCapitalize="none"
      autoComplete="off"
      maxLength={41}
      onChange={(event) => search.handleSearch(event.target.value)}
      placeholder="Search channels"
      spellCheck={false}
      type="search"
      value={search.value}
    />
  </>
);

export const ChannelSearchStatus = ({search, showGeneral = false}: {search: ChannelSearch; showGeneral?: boolean}) => {
  if (search.status === 'loading' && (!showGeneral || search.query)) return <Notice>Loading channels…</Notice>;
  if (search.status === 'error') {
    return (
      <Notice role="alert">
        Couldn’t load channels.
        <TextButton onClick={search.retry} type="button">
          Try again
        </TextButton>
      </Notice>
    );
  }
  if (search.hasMore)
    return (
      <TextButton disabled={search.status === 'loading'} onClick={search.loadMore} type="button">
        Show more
      </TextButton>
    );
  if (!search.channels.length && !showGeneral)
    return <Notice>{search.query ? 'No matching channels.' : 'Create the first channel.'}</Notice>;
  return null;
};
