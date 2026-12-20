import {useEffect, useState} from 'react';
import {Search} from 'lucide-react';

import {getChannels} from 'api/rooms';
import {Room} from 'types/rooms';

import {Notice, TextButton} from './Inbox/Styles';
import {Input} from './NewMessage/Styles';

const channelQuery = (text: string) => text.trim().replace(/^#/, '').toLowerCase();

export const useChannelSearch = () => {
  const [attempt, setAttempt] = useState(0);
  const [channels, setChannels] = useState<Room[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<'error' | 'loading' | 'ready'>('loading');
  const [value, setValue] = useState('');
  const query = channelQuery(value);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    const timer = window.setTimeout(
      async () => {
        try {
          const {next, results} = await getChannels(query, page, controller.signal);
          if (controller.signal.aborted) return;
          const matching = results.filter(({kind}) => kind === 'channel');
          setChannels((previous) => {
            if (page === 1) return matching;
            const ids = new Set(previous.map(({id}) => id));
            return [...previous, ...matching.filter(({id}) => !ids.has(id))];
          });
          setHasMore(!!next);
          setStatus('ready');
        } catch {
          if (!controller.signal.aborted) setStatus('error');
        }
      },
      query && page === 1 ? 250 : 0,
    );
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [attempt, page, query]);

  const handleSearch = (text: string) => {
    setValue(text);
    if (query === channelQuery(text)) return;
    setPage(1);
    setChannels([]);
  };

  return {
    channels,
    handleSearch,
    hasMore,
    loadMore: () => setPage(page + 1),
    query,
    retry: () => setAttempt((previous) => previous + 1),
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
  if (search.status === 'loading') return <Notice>Loading channels…</Notice>;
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
      <TextButton onClick={search.loadMore} type="button">
        Show more
      </TextButton>
    );
  if (!search.channels.length && !showGeneral)
    return <Notice>{search.query ? 'No matching channels.' : 'Create the first channel.'}</Notice>;
  return null;
};
