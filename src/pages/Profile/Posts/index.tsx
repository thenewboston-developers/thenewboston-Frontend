import {useEffect, useMemo, useRef, useState} from 'react';
import InfiniteScrollComponent from 'react-infinite-scroll-component';
import {useDispatch, useSelector} from 'react-redux';
import {useParams} from 'react-router-dom';
import {mdiAlertCircleOutline, mdiCardsOutline, mdiSquareEditOutline} from '@mdi/js';
import MdiIcon from '@mdi/react';

import Avatar from 'components/Avatar';
import EmptyText from 'components/EmptyText';
import Post from 'components/Post';
import PostSkeleton from 'components/Post/PostSkeleton';
import {getPosts as _getPosts, resetPosts as _resetPosts} from 'dispatchers/posts';
import {useIsMobile, useToggle, useUser} from 'hooks';
import PostModal from 'modals/PostModal';
import {getPosts, getSelf, hasMorePosts, isLoadingPosts} from 'selectors/state';
import {AppDispatch, SFC} from 'types';
import {analyticsTarget} from 'utils/analyticsAttributes';
import {isCancellationError} from 'utils/errors';
import {displayErrorToast} from 'utils/toasts';

import TabMessage from '../TabMessage';

import * as S from './Styles';

interface Load {
  status: 'failed' | 'ready';
  // The member the posts were read for. The section stays open while the address moves from one member to the next
  userId: number;
}

const Posts: SFC = ({className}) => {
  const [attempt, setAttempt] = useState(0);
  // How reading the first posts went. Until it is known they are on their way
  const [load, setLoad] = useState<Load | null>(null);
  const [postModalIsOpen, togglePostModal] = useToggle(false);
  const {id} = useParams();
  const abortControllerRef = useRef<AbortController | null>(null);
  const dispatch = useDispatch<AppDispatch>();
  const hasMore = useSelector(hasMorePosts);
  const isLoading = useSelector(isLoadingPosts);
  const isMobile = useIsMobile();
  const posts = useSelector(getPosts);
  const self = useSelector(getSelf);
  const user = useUser(id);
  const userId = id ? parseInt(id, 10) : null;
  const isOwnProfile = !!userId && userId === self.id;
  const status = load?.userId === userId ? load.status : 'loading';

  const postList = useMemo(() => {
    // A post that was sent just before opening this page is added to the same posts once it is created
    return posts.filter(({owner, recipient}) => owner.id === userId || recipient?.id === userId);
  }, [posts, userId]);

  useEffect(() => {
    if (!userId) return;

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    (async () => {
      try {
        dispatch(_resetPosts());
        await dispatch(_getPosts({user: userId}, abortController.signal));
        if (!abortController.signal.aborted) setLoad({status: 'ready', userId});
      } catch (error: any) {
        // The section says itself that the posts did not arrive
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
        await dispatch(_getPosts({user: userId}, abortControllerRef.current.signal));
      } catch (error: any) {
        if (!isCancellationError(error)) {
          displayErrorToast('Error fetching more posts');
        }
      }
    }
  };

  const handleRetry = () => {
    setLoad(null);
    setAttempt((count) => count + 1);
  };

  // On the own profile a post is one click away. A phone has the round button over the page for it
  const renderComposer = () => {
    if (!isOwnProfile || isMobile) return null;

    return (
      <S.Composer {...analyticsTarget('create_post')} onClick={togglePostModal} type="button">
        <Avatar size="40px" src={self.avatar} />
        <S.ComposerText>What&apos;s on your mind?</S.ComposerText>
        <S.ComposerAction>
          <MdiIcon aria-hidden="true" path={mdiSquareEditOutline} size="18px" />
          New post
        </S.ComposerAction>
      </S.Composer>
    );
  };

  const renderContent = () => {
    if (!postList.length && (isLoading || status === 'loading')) {
      return (
        <S.PostsWrapper>
          <PostSkeleton dataLength={3} />
        </S.PostsWrapper>
      );
    }

    if (postList.length) {
      return (
        <InfiniteScrollComponent
          dataLength={postList.length}
          endMessage={
            <S.EndMessageContainer>
              <EmptyText>No more posts to show.</EmptyText>
            </S.EndMessageContainer>
          }
          hasMore={hasMore}
          loader={
            <S.LoaderContainer>
              <S.SkeletonContainer>
                <PostSkeleton dataLength={1} />
              </S.SkeletonContainer>
            </S.LoaderContainer>
          }
          next={fetchMorePosts}
          scrollThreshold={0.9}
          scrollableTarget="main-scrollable-area"
        >
          <S.PostsWrapper>
            {postList.map((post) => (
              <Post key={post.id} post={post} />
            ))}
          </S.PostsWrapper>
        </InfiniteScrollComponent>
      );
    }

    if (status === 'failed') {
      return (
        <S.Message>
          <TabMessage
            actionText="Try again"
            description="Check your connection and try again."
            icon={mdiAlertCircleOutline}
            isAlert
            onActionClick={handleRetry}
            title="The posts could not be loaded"
          />
        </S.Message>
      );
    }

    if (isOwnProfile) {
      return (
        <S.Message>
          <TabMessage
            actionText="Write a post"
            description="Share an update, a photo or a link with the members who follow you."
            icon={mdiCardsOutline}
            onActionClick={togglePostModal}
            title="You have not posted yet"
          />
        </S.Message>
      );
    }

    return (
      <S.Message>
        <TabMessage
          description="What they post, and what other members send them, shows up here."
          icon={mdiCardsOutline}
          title={`${user?.username || 'This member'} has not posted yet`}
        />
      </S.Message>
    );
  };

  return (
    <S.Container className={className}>
      {renderComposer()}
      {renderContent()}
      {postModalIsOpen ? <PostModal close={togglePostModal} /> : null}
    </S.Container>
  );
};

export default Posts;
