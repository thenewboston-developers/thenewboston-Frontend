import {useContext, useEffect, useState} from 'react';
import {useSelector} from 'react-redux';
import {useSearchParams} from 'react-router-dom';
import {ArrowLeft, ArrowUpRight, Bookmark, Coins, LockKeyhole} from 'lucide-react';

import {getSavedItems} from 'api/savedItems';
import Avatar from 'components/Avatar';
import Linkify from 'components/Linkify';
import Loader from 'components/Loader';
import PostImages from 'components/Post/PostImages';
import PostVideo from 'components/Post/PostVideo';
import SaveButton from 'components/SaveButton';
import {SavedItemsContext, savedKey} from 'components/SaveButton/context';
import {PATH_MESSAGES} from 'constants/paths';
import {getSelf} from 'selectors/state';
import {PaginatedResponse} from 'types';
import {SavedItem} from 'types/savedItems';
import {getTimeAgo, longDate} from 'utils/dates';
import {getMessagesPath} from 'utils/directMessages';
import {getRoomMessagePath, getRoomPath, listenForRoomChanges} from 'utils/rooms';
import {getPostDetailPath} from 'utils/urls';
import {extractYouTubeVideoId} from 'utils/youtube';

import * as Thread from '../Thread/Styles';

import * as S from './Styles';

const PAGE_SIZE = 30;

const source = (item: SavedItem, selfId: number | null) => {
  const {kind, other_user, post_id, room, target_id} = item;
  if (room) {
    const messageId = item.message_id ?? (kind === 'room_message' ? target_id : null);
    return {
      name: room.kind === 'channel' ? `#${room.name}` : room.name,
      path: messageId
        ? getRoomMessagePath(room.id, messageId, kind === 'room_comment' ? target_id : null)
        : getRoomPath(room.id),
    };
  }
  if (other_user) {
    const name = other_user.id === selfId ? `${other_user.username} (you)` : `DM with ${other_user.username}`;
    return {name, path: getMessagesPath(other_user.id)};
  }
  return kind === 'comment'
    ? {name: 'Reply in #general', path: getPostDetailPath(post_id!, target_id)}
    : {name: '#general', path: getPostDetailPath(target_id)};
};

const Saved = ({revision}: {revision: number}) => {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState<PaginatedResponse<SavedItem> | null>(null);
  const [params, setParams] = useSearchParams();
  const saved = useContext(SavedItemsContext);
  const self = useSelector(getSelf);
  const pageNumber = Number(params.get('page'));
  const index = Number.isSafeInteger(pageNumber) && pageNumber > 0 ? pageNumber - 1 : 0;
  const offset = index * PAGE_SIZE;

  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    getSavedItems(offset, PAGE_SIZE, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;
        // Removing the last bookmark on a page can shrink the result set.
        if (offset && !response.results.length) {
          setParams({page: String(Math.max(1, Math.ceil(response.count / PAGE_SIZE)))}, {replace: true});
        } else setPage(response);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setPage(null);
          setFailed(true);
        }
      });
    return () => controller.abort();
  }, [attempt, offset, revision, saved?.revision, setParams]);

  useEffect(() => {
    setPage(null);
  }, [offset]);

  useEffect(
    () =>
      listenForRoomChanges(({change, changed_message_id, kind}) => {
        // Discard private group content immediately while the server checks membership again.
        if (change === 'membership' && kind === 'group') {
          setPage(null);
          setAttempt((value) => value + 1);
        } else if (
          changed_message_id &&
          page?.results.some((item) => item.room && (item.message_id ?? item.target_id) === changed_message_id)
        ) {
          setAttempt((value) => value + 1);
        }
      }),
    [page],
  );

  const renderItem = (item: SavedItem) => {
    const {author, content, created_date, images, kind, price_amount, price_currency, saved_at, target_id} = item;
    const {name, path} = source(item, self.id);
    const videoId = extractYouTubeVideoId(content);

    return (
      <S.Item key={savedKey(kind, target_id)}>
        <Avatar fallbackName={author.username} size="36px" src={author.avatar_thumbnail || author.avatar} />
        <S.Body>
          <S.Byline>
            <S.Author>{author.username}</S.Author>
            <time dateTime={created_date} title={longDate(created_date)}>
              {getTimeAgo(created_date)}
            </time>
          </S.Byline>
          <S.Source state={{fromSaved: true}} title={`Open ${name}`} to={path}>
            {name} <ArrowUpRight aria-hidden size={14} />
          </S.Source>
          {price_amount != null && (
            <S.Amount>
              <Coins aria-hidden size={16} />
              {price_amount.toLocaleString()} {price_currency?.ticker ?? 'coins'}
            </S.Amount>
          )}
          {content && (
            <S.Content>
              <Linkify>{content}</Linkify>
            </S.Content>
          )}
          {videoId && <PostVideo key={videoId} videoId={videoId} />}
          <PostImages images={images} />
        </S.Body>
        <S.Action title={`Saved ${longDate(saved_at)}`}>
          <SaveButton inSaved kind={kind} targetId={target_id} />
        </S.Action>
      </S.Item>
    );
  };

  const renderList = () => {
    if (failed)
      return (
        <Thread.Notice role="alert">
          Couldn’t load your saved items.
          <Thread.TextButton onClick={() => setAttempt((value) => value + 1)} type="button">
            Try again
          </Thread.TextButton>
        </Thread.Notice>
      );
    if (!page)
      return (
        <Thread.Notice aria-label="Loading saved items" role="status">
          <Loader size={22} />
        </Thread.Notice>
      );
    if (!page.results.length)
      return (
        <Thread.Notice>
          <S.Mark>
            <Bookmark aria-hidden size={24} />
          </S.Mark>
          <Thread.NoticeTitle>Nothing saved yet</Thread.NoticeTitle>
          <S.Hint>Use the bookmark on a message, post or reply to find it here later.</S.Hint>
        </Thread.Notice>
      );
    return (
      <S.Scroll aria-label="Saved items" key={offset} tabIndex={0}>
        <S.List>
          {page.results.map(renderItem)}
          {(page.previous || page.next) && (
            <S.Pages aria-label="Saved pages">
              <Thread.TextButton
                disabled={!page.previous}
                onClick={() => setParams({page: String(index)})}
                type="button"
              >
                Newer
              </Thread.TextButton>
              {index + 1} of {Math.ceil(page.count / PAGE_SIZE)}
              <Thread.TextButton
                disabled={!page.next}
                onClick={() => setParams({page: String(index + 2)})}
                type="button"
              >
                Older
              </Thread.TextButton>
            </S.Pages>
          )}
        </S.List>
      </S.Scroll>
    );
  };

  return (
    <Thread.Container data-private>
      <Thread.Header>
        <Thread.Back aria-label="Back to chats" to={PATH_MESSAGES}>
          <ArrowLeft aria-hidden size={20} />
        </Thread.Back>
        <S.Mark>
          <Bookmark aria-hidden size={20} />
        </S.Mark>
        <Thread.MemberText>
          <Thread.Name as="h1">Saved</Thread.Name>
          <S.Privacy>
            <LockKeyhole aria-hidden size={12} /> Only you can see these items
          </S.Privacy>
        </Thread.MemberText>
      </Thread.Header>
      {renderList()}
    </Thread.Container>
  );
};

export default Saved;
