import {useEffect, useState} from 'react';
import {useSelector} from 'react-redux';
import {useNavigate} from 'react-router-dom';
import {ArrowLeft, Bookmark, Search} from 'lucide-react';

import {ProfileMatch, searchProfiles} from 'api/userSearch';
import Avatar from 'components/Avatar';
import Loader from 'components/Loader';
import {getSelf} from 'selectors/state';
import {SFC} from 'types';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';
import {getMessagesPath} from 'utils/directMessages';

import * as S from './Styles';

export interface NewMessageProps {
  onClose(): void;
}

const MIN_LENGTH = 2;
const SEARCH_DELAY = 250;

/** Picks the member to write to, by username. Takes the place of the list of conversations while it is open. */
const NewMessage: SFC<NewMessageProps> = ({className, onClose}) => {
  const [attempt, setAttempt] = useState(0);
  const [results, setResults] = useState<ProfileMatch[] | 'error' | 'loading'>('loading');
  const [value, setValue] = useState('');
  const navigate = useNavigate();
  const self = useSelector(getSelf);
  const query = value.trim().replace(/^@/, '').trim();
  const isValid = /^[a-zA-Z0-9_]*$/.test(query);
  const isReady = isValid && query.length >= MIN_LENGTH;

  useEffect(() => {
    setResults('loading');
    if (!isReady) return undefined;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const profiles = await searchProfiles(query, controller.signal);
        if (!controller.signal.aborted) setResults(profiles.filter(({id}) => id !== self.id));
      } catch {
        if (!controller.signal.aborted) setResults('error');
      }
    }, SEARCH_DELAY);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [attempt, isReady, query, self.id]);

  const handlePick = (userId: number) => {
    onClose();
    navigate(getMessagesPath(userId));
  };

  const renderResults = () => {
    if (!isValid) return <S.Hint>Usernames have only letters, numbers and underscores.</S.Hint>;
    if (!isReady)
      return (
        <>
          <S.Hint>Search by username or send a message to yourself.</S.Hint>
          {self.id && (
            <S.Result onClick={() => handlePick(self.id!)} type="button">
              <Bookmark aria-hidden size={20} />
              <S.ResultName>Saved messages</S.ResultName>
            </S.Result>
          )}
        </>
      );

    if (results === 'loading') {
      return (
        <S.Hint aria-label="Searching" role="status">
          <Loader size={20} />
        </S.Hint>
      );
    }

    if (results === 'error') {
      return (
        <S.Hint>
          The search did not work.
          <S.TextButton onClick={() => setAttempt((count) => count + 1)} type="button">
            Try again
          </S.TextButton>
        </S.Hint>
      );
    }

    if (!results.length) return <S.Hint>No member matches “{query}”.</S.Hint>;

    return results.map((profile) => (
      <S.Result
        {...analyticsTarget('pick_member')}
        key={profile.id}
        onClick={() => handlePick(profile.id)}
        type="button"
      >
        <Avatar fallbackName={profile.username} size="40px" src={profile.avatar} />
        <S.ResultName>{profile.username}</S.ResultName>
      </S.Result>
    ));
  };

  return (
    <S.Container {...analyticsArea('new_message')} className={className}>
      <S.Header>
        <S.IconButton aria-label="Back to chats" onClick={onClose} title="Back" type="button">
          <ArrowLeft aria-hidden size={20} />
        </S.IconButton>
        <S.Title>New direct message</S.Title>
      </S.Header>
      <S.Field>
        <Search aria-hidden size={18} />
        <S.Input
          aria-label="Search members"
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          autoFocus
          maxLength={40}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') onClose();
          }}
          placeholder="Search members"
          spellCheck={false}
          type="search"
          value={value}
        />
      </S.Field>
      <S.Results aria-live="polite">{renderResults()}</S.Results>
    </S.Container>
  );
};

export default NewMessage;
