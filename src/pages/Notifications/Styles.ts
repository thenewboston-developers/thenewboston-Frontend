import styled from 'styled-components';

import UButton from 'components/Button';
import USectionHeading from 'components/SectionHeading';
import {Contents} from 'components/SectionHeading/Styles';
import USkeleton from 'components/Skeleton';
import {breakpoints, cardStyle, colors, fonts, hiddenScroll, pagePadding} from 'styles';
import {analyticsScrollRoot} from 'utils/analyticsAttributes';

import {rowOnMobile} from './Notification/Styles';

// The 680px column of posts plus the horizontal page padding, so notifications line up with the post they open
const CONTENT_MAX_WIDTH = '744px';
const MARK_ALL_BUTTON_HEIGHT = '36px';

export const Container = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
`;

export const Content = styled.div.attrs(analyticsScrollRoot)`
  ${pagePadding};
  ${hiddenScroll};
  height: 100%;
  margin: 0 auto;
  max-width: ${CONTENT_MAX_WIDTH};
  overflow-y: auto;
  width: 100%;

  /* On a phone the notifications are rows from edge to edge, so the list is one white surface with no room around it */
  @media (max-width: ${breakpoints.mobile}) {
    background: ${colors.white};
    max-width: none;
    padding: 0 0 24px;
  }
`;

export const EndMessageContainer = styled.div`
  margin: 8px 0;
`;

export const Header = styled.div`
  background: ${colors.white};
  border-bottom: 1px solid ${colors.border};
  box-shadow: 0 2px 4px rgb(0 0 0 / 8%);
  flex-shrink: 0;
  padding: 20px 24px;
  z-index: 1;

  /* Lines up with the rows under it */
  @media (max-width: ${breakpoints.mobile}) {
    padding: 14px 16px;
  }
`;

export const MarkAllButton = styled(UButton)`
  background: transparent;
  border: 1px solid ${colors.borderDarker};
  border-radius: 20px;
  color: ${colors.primary};
  font-size: 14px;
  font-weight: ${fonts.weight.medium};
  height: ${MARK_ALL_BUTTON_HEIGHT};
  padding: 0 16px;

  &:hover {
    background: ${colors.whiteHover};
  }
`;

export const NotificationContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;

  @media (max-width: ${breakpoints.mobile}) {
    gap: 0;
  }
`;

export const NotificationSkeleton = styled.div`
  ${cardStyle};
  display: flex;
  gap: 14px;
  padding: 16px;

  ${rowOnMobile};
`;

export const NotificationSkeletonBody = styled(USkeleton)`
  margin-top: 6px;
`;

export const NotificationSkeletonLines = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
`;

export const SectionHeading = styled(USectionHeading)`
  margin: 0;

  /* As tall without the button as with it, so the list does not move when the button comes or goes */
  ${Contents} {
    min-height: ${MARK_ALL_BUTTON_HEIGHT};
    padding-bottom: 0;
  }
`;

export const SkeletonContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;

  @media (max-width: ${breakpoints.mobile}) {
    gap: 0;
  }
`;
