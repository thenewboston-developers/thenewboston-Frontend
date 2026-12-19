import {useEffect, useState} from 'react';
import {Check, Hash, Search} from 'lucide-react';

import {getChannels} from 'api/rooms';
import Button from 'components/Button';
import {SFC} from 'types';
import {Room} from 'types/rooms';

import * as S from './Styles';

interface Props {
  onClose(): void;
  onCreateChannel(): void;
  onSelect(room: Room): void;
}

const channelQuery = (text: string) => text.trim().replace(/^#/, '').toLowerCase();

const ChannelDirectory: SFC<Props> = ({onClose, onCreateChannel, onSelect}) => {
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
          setChannels((previous) => {
            if (page === 1) return results;
            const ids = new Set(previous.map(({id}) => id));
            return [...previous, ...results.filter(({id}) => !ids.has(id))];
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

  const renderStatus = () => {
    if (status === 'loading') return <S.Description>Loading channels…</S.Description>;
    if (status === 'error') {
      return (
        <S.Description>
          Couldn’t load channels.
          <S.TextButton onClick={() => setAttempt((previous) => previous + 1)} type="button">
            Try again
          </S.TextButton>
        </S.Description>
      );
    }
    if (!channels.length)
      return <S.Description>{query ? 'No matching channels.' : 'Create the first channel.'}</S.Description>;
    if (hasMore)
      return (
        <S.TextButton onClick={() => setPage(page + 1)} type="button">
          Show more
        </S.TextButton>
      );
    return null;
  };

  return (
    <S.Modal className="ph-no-capture" close={onClose} header="Browse channels">
      <S.Body data-private="">
        <S.Description>Anyone signed in can read a channel. Join to send messages.</S.Description>
        <S.Field>
          <Search aria-hidden size={18} />
          <S.Input
            aria-label="Search channels"
            autoCapitalize="none"
            autoComplete="off"
            maxLength={41}
            onChange={(event) => handleSearch(event.target.value)}
            placeholder="Search channels"
            spellCheck={false}
            type="search"
            value={value}
          />
        </S.Field>
        <S.List aria-live="polite">
          {channels.map((channel) => (
            <S.Result
              aria-label={`Open #${channel.name}`}
              key={channel.id}
              onClick={() => onSelect(channel)}
              type="button"
            >
              <Hash aria-hidden size={18} />
              <S.Name title={channel.name}>{channel.name}</S.Name>
              <S.Count>
                {channel.member_count.toLocaleString()} {channel.member_count === 1 ? 'member' : 'members'}
              </S.Count>
              {channel.is_member && <Check aria-label="Joined" role="img" size={16} />}
            </S.Result>
          ))}
          {renderStatus()}
        </S.List>
        <S.Actions>
          <Button onClick={onCreateChannel} text="Create channel" />
        </S.Actions>
      </S.Body>
    </S.Modal>
  );
};

export default ChannelDirectory;
