import {Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {useSelector} from 'react-redux';
import {ArrowDown, ArrowLeft, ArrowUp, Hash, Users, X} from 'lucide-react';

import Avatar from 'components/Avatar';
import {PATH_MESSAGES} from 'constants/paths';
import {useIsAuthenticated, useWindowSize} from 'hooks';
import {getOutgoingPosts, getSelf} from 'selectors/state';
import {SFC} from 'types';
import {analyticsScrollRoot, analyticsTarget} from 'utils/analyticsAttributes';
import {getSmallAvatar} from 'utils/avatars';

import Composer from './Composer';
import FeedSkeleton from './FeedSkeleton';
import Members from './Members';
import Message from './Message';
import {getDayLabel, groupMessages} from './messages';
import OutgoingMessage from './OutgoingMessage';
import PeopleSearch from './PeopleSearch';
import Popular from './Popular';
import * as S from './Styles';
import useFeed from './useFeed';
import useFeedScroll from './useFeedScroll';
import useOnlineMembers from './useOnlineMembers';
import useTyping, {getTypingLabel} from './useTyping';
import useUnread from './useUnread';
import Welcome from './Welcome';
import WhatsNew from './WhatsNew';

// Older posts are requested this far ahead of the reader, in pixels, so they are usually there on arrival
const LOAD_AHEAD = 900;
// The faces on the button that opens the list of who is online
const ONLINE_FACES = 3;

const getCountLabel = (count: number, isPartial = false): string =>
  `${count.toLocaleString()}${isPartial ? '+' : ''} new ${count === 1 && !isPartial ? 'post' : 'posts'}`;

const Feed: SFC = ({className}) => {
  // What the drawer of small screens shows is only loaded for those who open it
  const [drawerRequested, setDrawerRequested] = useState(false);
  const [missedIsAbove, setMissedIsAbove] = useState(false);
  const isAuthenticated = useIsAuthenticated();
  const outgoingPosts = useSelector(getOutgoingPosts);
  const self = useSelector(getSelf);
  const {failed, hasMore, initialPosition, isRefreshing, loadOlder, messages, ready, remember, retry} = useFeed(
    self.id,
  );
  // The posts go first, since every other request at the same time makes them take longer
  const canLoadSidebar = ready || failed;
  const online = useOnlineMembers(canLoadSidebar);
  const {width} = useWindowSize();
  const compact = width <= 1450;
  const conversation = useRef<HTMLDivElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const footer = useRef<HTMLDivElement>(null);
  const latest = messages[messages.length - 1];
  const typing = getTypingLabel(useTyping(self.id, latest));
  const unreadLine = useRef<HTMLDivElement>(null);
  const updates = isAuthenticated && canLoadSidebar && <WhatsNew compact={compact} key={self.id} />;
  const {getPosition, highlightedId, isFollowing, jumpToLatest, list, showMessage, trackScroll, viewport} =
    useFeedScroll(ready ? latest?.id : undefined, isAuthenticated && latest?.owner.id === self.id, initialPosition);
  const {clearMissed, firstUnreadId, missed, newCount} = useUnread({
    hasMore,
    isFollowing,
    isRefreshing,
    messages,
    ready,
    userId: self.id,
  });
  const hasMissed = missed.count > 0;
  const days = useMemo(() => groupMessages(messages, firstUnreadId), [firstUnreadId, messages]);

  // In a layout effect, so the feed is remembered before the next page replaces its posts
  useLayoutEffect(() => {
    return () => remember(getPosition());
  }, [getPosition, remember]);

  const isInView = useCallback(
    (element: HTMLElement) =>
      !!viewport.current && element.getBoundingClientRect().top >= viewport.current.getBoundingClientRect().top,
    [viewport],
  );

  // Only offer a way up when the unread posts reach beyond the top of the view. The line above them will do otherwise.
  useLayoutEffect(() => {
    const isAbove = hasMissed && !!unreadLine.current && !isInView(unreadLine.current);
    setMissedIsAbove(isAbove);
    if (hasMissed && !isAbove) clearMissed();
  }, [clearMissed, hasMissed, isInView]);

  const loadAhead = useCallback(() => {
    const area = viewport.current;
    if (ready && !failed && area?.clientHeight && area.scrollTop < LOAD_AHEAD) loadOlder();
  }, [failed, loadOlder, ready, viewport]);

  // A page of short posts can leave a tall window without anything to scroll. Waits for the scroll position to settle.
  useEffect(() => {
    const timer = window.setTimeout(loadAhead, 150);
    return () => window.clearTimeout(timer);
  }, [loadAhead]);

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

  // Whoever starts typing with nothing selected is writing a post, the way it works in the chats they know
  useEffect(() => {
    if (!isAuthenticated) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const isText = event.key.length === 1 && event.key !== ' ';
      if (!isText || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      if (event.target !== document.body && event.target !== viewport.current) return;
      // Not while something is open over the conversation
      if (document.querySelector('dialog[open]') || document.getElementById('modal-root')?.childElementCount) return;
      footer.current?.querySelector('textarea')?.focus();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isAuthenticated, viewport]);

  const handleDrawerOpen = () => {
    setDrawerRequested(true);
    drawer.current?.showModal();
  };

  const handleMissedClick = () => {
    if (firstUnreadId) showMessage(firstUnreadId);
    clearMissed();
  };

  const handlePopularSelect = (postId: number) => {
    const isShown = showMessage(postId);
    if (isShown) drawer.current?.close();
    return isShown;
  };

  const handleScroll = () => {
    trackScroll();
    loadAhead();
    // Nothing is missed anymore once the line that marks where it starts has come into view
    if (hasMissed && unreadLine.current && isInView(unreadLine.current)) clearMissed();
  };

  const renderHistory = () => {
    if (failed) {
      return (
        <S.Status role="alert">
          Couldn’t load {ready ? 'older ' : ''}posts.
          <S.TextButton onClick={retry} type="button">
            Try again
          </S.TextButton>
        </S.Status>
      );
    }
    if (!ready) return <FeedSkeleton count={8} />;
    if (hasMore) return <FeedSkeleton count={3} />;
    return (
      <S.Intro>
        <S.IntroIcon>
          <Hash aria-hidden size={26} />
        </S.IntroIcon>
        <S.IntroTitle>Welcome to #general</S.IntroTitle>
        {messages.length ? 'This is where the conversation started.' : 'No posts yet. Start the conversation!'}
      </S.Intro>
    );
  };

  const renderJump = () => {
    if (isFollowing || !ready) return null;
    return (
      <S.Jump {...analyticsTarget('jump_to_latest')} $isNew={newCount > 0} onClick={jumpToLatest} type="button">
        <ArrowDown aria-hidden size={16} /> {newCount ? getCountLabel(newCount) : 'Jump to latest'}
      </S.Jump>
    );
  };

  const renderMessages = () =>
    days.map(({date, key, messages: dayMessages}) => (
      <S.DaySection key={key}>
        <S.Day>
          <S.DayLabel>{getDayLabel(date)}</S.DayLabel>
        </S.Day>
        {dayMessages.map(({isContinuation, post}) => (
          <Fragment key={post.id}>
            {post.id === firstUnreadId && (
              <S.UnreadLine ref={unreadLine} role="separator">
                New
              </S.UnreadLine>
            )}
            <Message isContinuation={isContinuation} isHighlighted={post.id === highlightedId} post={post} />
          </Fragment>
        ))}
      </S.DaySection>
    ));

  const renderMissed = () => {
    if (!missedIsAbove) return null;
    return (
      <S.Missed {...analyticsTarget('jump_to_unread')} onClick={handleMissedClick} type="button">
        <ArrowUp aria-hidden size={16} /> {getCountLabel(missed.count, missed.isPartial)} since your last visit
      </S.Missed>
    );
  };

  const renderOutgoing = () => {
    const isRecent = !!latest && Date.now() - new Date(latest.created_date).getTime() < 10 * 60 * 1000;
    return outgoingPosts.map((post, index) => (
      <OutgoingMessage
        isContinuation={index > 0 || (isRecent && latest.owner.id === self.id)}
        key={post.key}
        post={post}
      />
    ));
  };

  const renderOnlineButton = () => {
    const faces = online.members.slice(0, ONLINE_FACES);
    return (
      <S.OnlineButton
        {...analyticsTarget('show_online')}
        aria-haspopup="dialog"
        aria-label={online.count === null ? 'Show who is online' : `Show who is online, ${online.count} now`}
        onClick={handleDrawerOpen}
        type="button"
      >
        {faces.length > 0 && (
          <S.OnlineFaces aria-hidden>
            {faces.map((member) => (
              <Avatar fallbackName={member.username} key={member.id} size="26px" src={getSmallAvatar(member)} />
            ))}
          </S.OnlineFaces>
        )}
        <S.OnlineIcon $hasFaces={faces.length > 0}>
          <Users aria-hidden size={20} />
        </S.OnlineIcon>
        {online.count !== null && <S.OnlineCount>{online.count.toLocaleString()}</S.OnlineCount>}
      </S.OnlineButton>
    );
  };

  const renderSidebar = () => (
    <S.SidebarContent>
      {!compact && updates}
      <Members count={online.count} failed={online.failed} members={online.members} retry={online.retry} />
      {canLoadSidebar && (
        <Popular
          loadedPosts={messages}
          membersReady={online.count !== null || online.failed}
          onSelect={handlePopularSelect}
        />
      )}
    </S.SidebarContent>
  );

  return (
    <S.Container className={className}>
      <S.Conversation ref={conversation}>
        <S.Header>
          <S.Back aria-label={isAuthenticated ? 'Back to chats' : 'Browse channels'} to={PATH_MESSAGES}>
            <ArrowLeft aria-hidden size={20} />
          </S.Back>
          <S.Title>
            <Hash aria-hidden size={23} /> general
          </S.Title>
          <S.Topic>Public</S.Topic>
          <PeopleSearch />
          {compact && renderOnlineButton()}
        </S.Header>
        {compact && updates}
        <S.Timeline>
          <S.Viewport
            {...analyticsScrollRoot}
            aria-label="Posts in #general"
            onScroll={handleScroll}
            ref={viewport}
            role="region"
            tabIndex={0}
          >
            <S.List ref={list}>
              {renderHistory()}
              {ready && renderMessages()}
              {ready && renderOutgoing()}
            </S.List>
          </S.Viewport>
          {renderMissed()}
          {renderJump()}
          {typing && (
            <S.Typing>
              <S.TypingLine>
                <S.TypingDots aria-hidden>
                  <span />
                  <span />
                  <span />
                </S.TypingDots>
                <S.TypingText>
                  <strong>{typing.names}</strong>
                  {typing.rest}
                </S.TypingText>
              </S.TypingLine>
            </S.Typing>
          )}
        </S.Timeline>
        <S.Footer ref={footer}>
          <S.FooterContent>{isAuthenticated ? <Composer onSent={jumpToLatest} /> : <Welcome />}</S.FooterContent>
        </S.Footer>
      </S.Conversation>
      {compact ? (
        <S.Drawer
          aria-label="Community"
          onClick={(event) => {
            if (event.target === event.currentTarget) drawer.current?.close();
          }}
          ref={drawer}
        >
          <S.Close aria-label="Close" onClick={() => drawer.current?.close()} type="button">
            <X aria-hidden size={20} />
          </S.Close>
          {drawerRequested && renderSidebar()}
        </S.Drawer>
      ) : (
        <S.Sidebar aria-label="Community">{renderSidebar()}</S.Sidebar>
      )}
    </S.Container>
  );
};

export default Feed;
