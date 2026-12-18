import {useSelector} from 'react-redux';

import {getTotalUnreadDirectMessageCount, getTotalUnreadNotificationCount} from 'selectors/state';
import {SFC} from 'types';

import * as S from './Styles';

export interface BadgeCountProps {
  // What is counted: unread notifications unless said otherwise
  of?: 'messages' | 'notifications';
}

const MAX_DISPLAY_COUNT = 99;

const BadgeCount: SFC<BadgeCountProps> = ({className, of = 'notifications'}) => {
  const totalUnreadCount = useSelector(
    of === 'messages' ? getTotalUnreadDirectMessageCount : getTotalUnreadNotificationCount,
  );

  if (totalUnreadCount <= 0) return null;

  const displayCount = totalUnreadCount > MAX_DISPLAY_COUNT ? `${MAX_DISPLAY_COUNT}+` : totalUnreadCount;

  return <S.BadgeCount className={className}>{displayCount}</S.BadgeCount>;
};

export default BadgeCount;
