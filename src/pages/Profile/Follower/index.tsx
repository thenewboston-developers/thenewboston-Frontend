import {ChangeEvent, useEffect, useRef, useState} from 'react';
import InfiniteScrollComponent from 'react-infinite-scroll-component';
import {useDispatch, useSelector} from 'react-redux';
import {useParams, useSearchParams} from 'react-router-dom';
import {mdiAccountGroupOutline, mdiAlertCircleOutline, mdiClose, mdiMagnify} from '@mdi/js';
import MdiIcon from '@mdi/react';

import {createFollower, deleteFollower} from 'api/followers';
import {getUserStats} from 'dispatchers/userStats';
import {FollowerType} from 'enums';
import {useRequireAuthentication, useScrollRestoration, useUser} from 'hooks';
import {getSelf, getUserStats as getUserStatsState} from 'selectors/state';
import {AppDispatch, SFC} from 'types';
import {displayErrorToast} from 'utils/toasts';

import TabMessage from '../TabMessage';
import TabToolbar from '../TabToolbar';

import MemberRow from './MemberRow';
import MemberRowSkeleton from './MemberRowSkeleton';
import * as S from './Styles';
import useMemberList from './useMemberList';
import {LIST_CONFIGS, Member} from './utils';

export interface FollowerProps {
  type?: FollowerType;
}

const LOADING_MORE_ROW_COUNT = 3;
const SEARCH_DEBOUNCE_DELAY_MS = 300;
const SEARCH_PARAM = 'q';
const SKELETON_ROW_COUNT = 6;

const MemberList: SFC<FollowerProps> = ({className, type = FollowerType.FOLLOWERS}) => {
  const [pendingUserIds, setPendingUserIds] = useState<number[]>([]);
  const [reloadCount, setReloadCount] = useState(0);
  const [searchParams, setSearchParams] = useSearchParams();
  const {id} = useParams();
  const config = LIST_CONFIGS[type];
  const dispatch = useDispatch<AppDispatch>();
  const requireAuthentication = useRequireAuthentication();
  const search = (searchParams.get(SEARCH_PARAM) || '').trim();
  // Starts from what the address says, so it comes after the address is read
  const [searchValue, setSearchValue] = useState(search);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef(search);
  const self = useSelector(getSelf);
  const user = useUser(id);
  const userId = id ? parseInt(id, 10) : null;
  const userStats = useSelector(getUserStatsState);
  const {hasFailed, hasMoreFailed, isLoading, list, loadMore, retry, updateFollowedByViewer} = useMemberList({
    reloadCount,
    search,
    type,
    userId,
    viewerId: self.id,
  });
  const containerRef = useScrollRestoration<HTMLDivElement>(!!list);
  const isOwnProfile = !!userId && userId === self.id;
  const stats = id ? userStats[id] : undefined;
  // What the profile itself says about the length of the list
  const statsCount = type === FollowerType.FOLLOWERS ? stats?.followers_count : stats?.following_count;
  const statsCountRef = useRef(statsCount);
  const username = user?.username || 'This member';

  searchRef.current = search;

  // Somebody (the signed-in member, with the button at the top of the profile) followed or unfollowed the member while
  // the list was open, so the list is brought up to date. On the own profile the rows stay as they are instead: a
  // member who was unfollowed from the list keeps their row, where the click can be taken back
  useEffect(() => {
    const previousCount = statsCountRef.current;
    statsCountRef.current = statsCount;

    if (previousCount === undefined || statsCount === undefined || previousCount === statsCount || isOwnProfile) return;

    setReloadCount((count) => count + 1);
  }, [isOwnProfile, statsCount]);

  useEffect(() => {
    const value = searchValue.trim();
    if (value === searchRef.current) return;

    // The address may have caught up by the time the typing stops (the search was cleared with its button)
    const timeoutId = window.setTimeout(() => {
      if (value !== searchRef.current) updateSearch(value);
    }, SEARCH_DEBOUNCE_DELAY_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
    // The address is only written when the text in the box changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchValue]);

  const handleClearSearchClick = () => {
    setSearchValue('');
    updateSearch('');
    searchInputRef.current?.focus();
  };

  const handleFollowClick = async ({isFollowedByViewer, user: member}: Member) => {
    if (!requireAuthentication(`follow ${member.username}`)) return;

    // Shown at once and taken back if the request fails
    updateFollowedByViewer(member.id, !isFollowedByViewer);
    setPendingUserIds((userIds) => [...userIds, member.id]);

    try {
      if (isFollowedByViewer) {
        await deleteFollower(member.id);
      } else {
        await createFollower({following: member.id});
      }

      refreshOwnStats();
    } catch (error) {
      updateFollowedByViewer(member.id, isFollowedByViewer);
      displayErrorToast(`Error ${isFollowedByViewer ? 'unfollowing' : 'following'} ${member.username}`);
    } finally {
      setPendingUserIds((userIds) => userIds.filter((pendingUserId) => pendingUserId !== member.id));
    }
  };

  const handleSearchChange = (event: ChangeEvent<HTMLInputElement>) => {
    setSearchValue(event.target.value);
  };

  // The numbers at the top of the own profile count the members that are followed from its lists. They are a detail,
  // so numbers that could not be read stay as they were
  const refreshOwnStats = async () => {
    if (!isOwnProfile || !self.id) return;

    try {
      await dispatch(getUserStats(self.id));
    } catch (error) {
      // The numbers stay as they were
    }
  };

  const updateSearch = (value: string) => {
    const params = new URLSearchParams(searchParams);

    if (value) {
      params.set(SEARCH_PARAM, value);
    } else {
      params.delete(SEARCH_PARAM);
    }

    setSearchParams(params, {replace: true});
  };

  const renderContent = () => {
    if (!list) {
      if (hasFailed) {
        return (
          <TabMessage
            actionText="Try again"
            description="Check your connection and try again."
            icon={mdiAlertCircleOutline}
            isAlert
            onActionClick={retry}
            title="The list could not be loaded"
          />
        );
      }

      return (
        <S.Card aria-busy="true" aria-label="Loading members">
          <S.Rows>{renderSkeletonRows(SKELETON_ROW_COUNT)}</S.Rows>
        </S.Card>
      );
    }

    if (!list.rows.length) return <S.Results $isLoading={isLoading}>{renderEmptyState(list.search)}</S.Results>;

    return (
      <S.Results $isLoading={isLoading} aria-busy={isLoading}>
        <S.Card>
          <InfiniteScrollComponent
            dataLength={list.rows.length}
            endMessage={null}
            hasMore={!!list.next && !hasMoreFailed}
            loader={<S.Rows $isContinued>{renderSkeletonRows(LOADING_MORE_ROW_COUNT)}</S.Rows>}
            next={loadMore}
            scrollThreshold={0.9}
            scrollableTarget="main-scrollable-area"
            style={{overflow: 'visible'}}
          >
            <S.Rows>
              {list.rows.map((row) => {
                const member = config.getMember(row);

                return (
                  <MemberRow
                    isPending={pendingUserIds.includes(member.user.id)}
                    isSelf={member.user.id === self.id}
                    key={member.rowId}
                    member={member}
                    onFollowClick={handleFollowClick}
                    showFollowsViewer={!(isOwnProfile && type === FollowerType.FOLLOWERS)}
                  />
                );
              })}
            </S.Rows>
          </InfiniteScrollComponent>
          {list.next && hasMoreFailed ? (
            <S.MoreButton onClick={loadMore} type="button">
              Show more
            </S.MoreButton>
          ) : null}
        </S.Card>
      </S.Results>
    );
  };

  const renderEmptyState = (shownSearch: string) => {
    if (shownSearch) {
      return (
        <TabMessage
          actionText="Clear search"
          description="Try another part of the username."
          icon={mdiMagnify}
          onActionClick={handleClearSearchClick}
          title={`No one matches “${shownSearch}”`}
        />
      );
    }

    if (type === FollowerType.FOLLOWERS) {
      return (
        <TabMessage
          description={`Members who follow ${isOwnProfile ? 'you' : username} show up here.`}
          icon={mdiAccountGroupOutline}
          title={isOwnProfile ? 'You have no followers yet' : `${username} has no followers yet`}
        />
      );
    }

    return (
      <TabMessage
        description={`Members that ${isOwnProfile ? 'you follow' : `${username} follows`} show up here.`}
        icon={mdiAccountGroupOutline}
        title={isOwnProfile ? 'You are not following anyone yet' : `${username} is not following anyone yet`}
      />
    );
  };

  // The box is left out where there is nothing to search: a list that is known to be empty
  const renderSearch = () => {
    const isKnownEmpty = list ? !list.count && !list.search : statsCount === 0;
    if (isKnownEmpty && !search && !searchValue) return null;

    return (
      <S.Search>
        <S.SearchIcon aria-hidden="true" path={mdiMagnify} size="20px" />
        <S.SearchInput
          $hasValue={!!searchValue}
          aria-label={config.searchLabel}
          autoComplete="off"
          enterKeyHint="search"
          onChange={handleSearchChange}
          placeholder={config.searchLabel}
          ref={searchInputRef}
          spellCheck={false}
          type="text"
          value={searchValue}
        />
        {searchValue ? (
          <S.ClearSearchButton aria-label="Clear search" onClick={handleClearSearchClick} type="button">
            <MdiIcon aria-hidden="true" path={mdiClose} size="16px" />
          </S.ClearSearchButton>
        ) : null}
      </S.Search>
    );
  };

  const renderSkeletonRows = (count: number) => {
    return Array.from({length: count}, (_, index) => <MemberRowSkeleton key={index} />);
  };

  // The line describes the rows on display, which answer an earlier request while the next ones are on their way
  const renderSummary = () => {
    if (!list) {
      if (!hasFailed) return null;
      return type === FollowerType.FOLLOWERS ? 'Followers' : 'Following';
    }

    const count = <strong>{list.count ? list.count.toLocaleString() : 'No'}</strong>;

    if (list.search) {
      return (
        <>
          {count} {list.count === 1 ? 'result' : 'results'} for “{list.search}”
        </>
      );
    }

    return (
      <>
        {count} {config.getNoun(list.count)}
      </>
    );
  };

  return (
    <S.Container className={className} ref={containerRef}>
      <TabToolbar summary={renderSummary()}>{renderSearch()}</TabToolbar>
      {renderContent()}
    </S.Container>
  );
};

// The followers of a member, or the members they follow. Another list (the other tab, another profile) starts over:
// its search box is empty and nothing of the previous list is left
const Follower: SFC<FollowerProps> = ({className, type = FollowerType.FOLLOWERS}) => {
  const {id} = useParams();

  return <MemberList className={className} key={`${type}:${id}`} type={type} />;
};

export default Follower;
