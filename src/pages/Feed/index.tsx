import {Fragment, useEffect, useRef, useState} from 'react';
import {useSelector} from 'react-redux';
import {ArrowDown, Hash, Users, X} from 'lucide-react';

import Loader from 'components/Loader';
import Post from 'components/Post';
import {useIsAuthenticated, useWindowSize} from 'hooks';
import {getSelf} from 'selectors/state';
import {SFC} from 'types';
import {analyticsScrollRoot} from 'utils/analyticsAttributes';
import {getDateStr, isToday} from 'utils/dates';

import Composer from './Composer';
import Members from './Members';
import PeopleSearch from './PeopleSearch';
import * as S from './Styles';
import useFeed from './useFeed';
import useFeedScroll from './useFeedScroll';
import Welcome from './Welcome';

const Feed: SFC = ({className}) => {
  const [membersRequested, setMembersRequested] = useState(false);
  const {failed, hasMore, isLoading, loadOlder, messages, ready, retry} = useFeed();
  const {width} = useWindowSize();
  const compact = width <= 960;
  const conversation = useRef<HTMLDivElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const isAuthenticated = useIsAuthenticated();
  const latest = messages[messages.length - 1];
  const self = useSelector(getSelf);
  const {jumpToLatest, list, showJump, trackScroll, viewport} = useFeedScroll(
    ready ? latest?.id : undefined,
    isAuthenticated && !!latest && latest.owner.id === self.id,
  );

  // Keep the composer above the software keyboard on browsers that resize only the visual viewport.
  useEffect(() => {
    const visual = window.visualViewport;
    const panel = conversation.current;
    if (!visual || !panel || !compact) return;
    const update = () => {
      const overlap = Math.max(0, panel.getBoundingClientRect().bottom - visual.height - visual.offsetTop);
      panel.style.paddingBottom = visual.scale === 1 ? `${overlap}px` : '';
    };
    update();
    visual.addEventListener('resize', update);
    visual.addEventListener('scroll', update);
    return () => {
      visual.removeEventListener('resize', update);
      visual.removeEventListener('scroll', update);
      panel.style.paddingBottom = '';
    };
  }, [compact]);

  const handleScroll = () => {
    trackScroll();
    if (ready && !failed && viewport.current && viewport.current.scrollTop < 100) loadOlder();
  };

  const renderHistory = () => {
    if (failed) {
      return (
        <S.Status role="alert">
          Couldn’t load {ready ? 'older ' : ''}posts.
          <S.Action onClick={retry} type="button">
            Try again
          </S.Action>
        </S.Status>
      );
    }
    if (isLoading || !ready) {
      return (
        <S.Status aria-label="Loading posts" role="status">
          <Loader size={20} />
        </S.Status>
      );
    }
    if (!messages.length) return <S.Status>No posts yet. Start the conversation!</S.Status>;
    if (!hasMore) return null;
    return (
      <S.Status>
        <S.Action onClick={loadOlder} type="button">
          Load older posts
        </S.Action>
      </S.Status>
    );
  };

  const renderMessages = () =>
    messages.map((post, index) => {
      const date = new Date(post.created_date);
      const startsDay =
        index === 0 || new Date(messages[index - 1].created_date).toDateString() !== date.toDateString();
      return (
        <Fragment key={post.id}>
          {startsDay && <S.Day>{isToday(date) ? 'Today' : getDateStr(date)}</S.Day>}
          <div data-message={post.id}>
            <Post inFeed post={post} />
          </div>
        </Fragment>
      );
    });

  return (
    <S.Container className={className}>
      <S.Conversation ref={conversation}>
        <S.Header>
          <S.Title>
            <Hash aria-hidden size={23} /> general
          </S.Title>
          <S.Topic>Community chat</S.Topic>
          <PeopleSearch />
          {compact && (
            <S.IconButton
              aria-haspopup="dialog"
              aria-label="Show members"
              onClick={() => {
                setMembersRequested(true);
                drawer.current?.showModal();
              }}
              type="button"
            >
              <Users aria-hidden size={21} />
            </S.IconButton>
          )}
        </S.Header>
        <S.Timeline>
          <S.Viewport
            {...analyticsScrollRoot}
            aria-label="Community posts"
            onScroll={handleScroll}
            ref={viewport}
            role="region"
            tabIndex={0}
          >
            <S.List ref={list}>
              {renderHistory()}
              {ready && renderMessages()}
            </S.List>
          </S.Viewport>
          {showJump && (
            <S.Jump onClick={jumpToLatest} type="button">
              <ArrowDown aria-hidden size={16} /> Jump to latest
            </S.Jump>
          )}
        </S.Timeline>
        <S.Footer>
          <S.FooterContent>{isAuthenticated ? <Composer onSent={jumpToLatest} /> : <Welcome />}</S.FooterContent>
        </S.Footer>
      </S.Conversation>
      {compact ? (
        <S.Drawer
          aria-label="Members"
          onClick={(event) => {
            if (event.target === event.currentTarget) drawer.current?.close();
          }}
          ref={drawer}
        >
          <S.Close aria-label="Close members" onClick={() => drawer.current?.close()} type="button">
            <X aria-hidden size={20} />
          </S.Close>
          {membersRequested && <Members />}
        </S.Drawer>
      ) : (
        <S.Sidebar aria-label="Members">
          <Members />
        </S.Sidebar>
      )}
    </S.Container>
  );
};

export default Feed;
