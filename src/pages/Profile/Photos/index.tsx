import {useEffect, useMemo, useRef, useState} from 'react';
import InfiniteScrollComponent from 'react-infinite-scroll-component';
import {useDispatch, useSelector} from 'react-redux';
import {useParams} from 'react-router-dom';
import {mdiAlertCircleOutline, mdiImageMultiple, mdiImageMultipleOutline} from '@mdi/js';

import EmptyText from 'components/EmptyText';
import Icon from 'components/Icon';
import {getPosts as _getPosts, resetPosts as _resetPosts} from 'dispatchers/posts';
import {useUser} from 'hooks';
import PhotoLightboxModal from 'modals/PhotoLightboxModal';
import {getPosts, getSelf, hasMorePosts, isLoadingPosts} from 'selectors/state';
import {AppDispatch, Post as TPost, SFC} from 'types';
import {isCancellationError} from 'utils/errors';
import {displayErrorToast} from 'utils/toasts';

import TabMessage from '../TabMessage';

import * as S from './Styles';

interface Load {
  status: 'failed' | 'ready';
  // The member the photos were read for. The section stays open while the address moves from one member to the next
  userId: number;
}

const LOADING_MORE_TILE_COUNT = 4;
const PAGE_SIZE = 40;
const SKELETON_TILE_COUNT = 12;

const Photos: SFC = ({className}) => {
  const [attempt, setAttempt] = useState(0);
  // How reading the first photos went. Until it is known they are on their way
  const [load, setLoad] = useState<Load | null>(null);
  const [selectedPost, setSelectedPost] = useState<TPost | null>(null);
  const {id} = useParams();
  const abortControllerRef = useRef<AbortController | null>(null);
  const dispatch = useDispatch<AppDispatch>();
  const hasMore = useSelector(hasMorePosts);
  const isLoading = useSelector(isLoadingPosts);
  const posts = useSelector(getPosts);
  const self = useSelector(getSelf);
  const user = useUser(id);
  const userId = id ? parseInt(id, 10) : null;
  const isOwnProfile = !!userId && userId === self.id;
  // The posts on the page are shared with the other sections, which leave theirs behind until this one has read its own
  const photoPosts = useMemo(
    () => posts.filter((post) => post.images.length && post.owner.id === userId),
    [posts, userId],
  );
  const status = load?.userId === userId ? load.status : 'loading';

  useEffect(() => {
    if (!userId) return;

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    (async () => {
      try {
        dispatch(_resetPosts());
        await dispatch(_getPosts({has_image: true, owner: userId, page_size: PAGE_SIZE}, abortController.signal));
        if (!abortController.signal.aborted) setLoad({status: 'ready', userId});
      } catch (error: any) {
        // The section says itself that the photos did not arrive
        if (!isCancellationError(error) && !abortController.signal.aborted) setLoad({status: 'failed', userId});
      }
    })();

    return () => {
      abortController.abort();
    };
  }, [attempt, dispatch, userId]);

  const fetchMorePosts = async () => {
    if (!isLoading && userId && abortControllerRef.current) {
      try {
        await dispatch(
          _getPosts({has_image: true, owner: userId, page_size: PAGE_SIZE}, abortControllerRef.current.signal),
        );
      } catch (error: any) {
        if (!isCancellationError(error)) {
          displayErrorToast('Error fetching more photos');
        }
      }
    }
  };

  const handleModalClose = () => {
    setSelectedPost(null);
  };

  const handlePhotoClick = (post: TPost) => {
    setSelectedPost(post);
  };

  const handleRetry = () => {
    setLoad(null);
    setAttempt((count) => count + 1);
  };

  const renderContent = () => {
    if (!photoPosts.length && (isLoading || status === 'loading')) {
      return (
        <S.Grid aria-busy="true" aria-label="Loading photos">
          {renderPlaceholders(SKELETON_TILE_COUNT)}
        </S.Grid>
      );
    }

    if (!photoPosts.length && status === 'failed') {
      return (
        <TabMessage
          actionText="Try again"
          description="Check your connection and try again."
          icon={mdiAlertCircleOutline}
          isAlert
          onActionClick={handleRetry}
          title="The photos could not be loaded"
        />
      );
    }

    if (!photoPosts.length) {
      return (
        <TabMessage
          description={
            isOwnProfile
              ? 'The pictures you add to your posts are collected here.'
              : 'The pictures they add to their posts are collected here.'
          }
          icon={mdiImageMultipleOutline}
          title={
            isOwnProfile ? 'You have not posted any photos yet' : `${user?.username || 'This member'} has no photos yet`
          }
        />
      );
    }

    return (
      <InfiniteScrollComponent
        dataLength={photoPosts.length}
        endMessage={
          <S.EndMessageContainer>
            <EmptyText>No more photos to show.</EmptyText>
          </S.EndMessageContainer>
        }
        hasMore={hasMore}
        loader={<S.MoreGrid aria-hidden="true">{renderPlaceholders(LOADING_MORE_TILE_COUNT)}</S.MoreGrid>}
        next={fetchMorePosts}
        scrollableTarget="main-scrollable-area"
        scrollThreshold={0.9}
      >
        <S.Grid>
          {photoPosts.map((post) => (
            <S.PhotoButton
              aria-label={
                post.images.length > 1
                  ? `Open ${post.images.length} photos from ${post.owner.username}`
                  : `Open photo from ${post.owner.username}`
              }
              key={post.id}
              onClick={() => handlePhotoClick(post)}
              type="button"
            >
              <S.PhotoImage
                alt={`Post photo by ${post.owner.username}`}
                loading="lazy"
                src={post.images[0].thumbnail || post.images[0].image}
              />
              {post.images.length > 1 && (
                <S.PhotoCount>
                  <Icon icon={mdiImageMultiple} size={14} totalSize="unset" />
                  {post.images.length}
                </S.PhotoCount>
              )}
            </S.PhotoButton>
          ))}
        </S.Grid>
      </InfiniteScrollComponent>
    );
  };

  const renderPlaceholders = (count: number) =>
    Array.from({length: count}, (_, index) => <S.Placeholder key={index} />);

  return (
    <S.Container className={className}>
      {renderContent()}
      {selectedPost ? <PhotoLightboxModal close={handleModalClose} post={selectedPost} /> : null}
    </S.Container>
  );
};

export default Photos;
