import styled from 'styled-components';

import {breakpoints, colors, feedPagePadding} from 'styles';

const FEED_COLUMN_MAX_WIDTH = '680px';

export const Container = styled.div`
  ${feedPagePadding};
  height: 100%;

  @media (max-width: ${breakpoints.mini}) {
    padding: 0;
  }
`;

export const EndMessageContainer = styled.div`
  margin: 16px 0 32px;
`;

export const FeedColumn = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin: 0 auto;
  max-width: ${FEED_COLUMN_MAX_WIDTH};
  min-height: 100%;
  padding: 24px 0 16px;

  @media (max-width: ${breakpoints.mobile}) {
    padding-top: 16px;
  }

  @media (max-width: ${breakpoints.mini}) {
    gap: 0;
    padding: 0;
  }
`;

export const LoaderContainer = styled.div`
  margin: 16px 0 32px;

  @media (max-width: ${breakpoints.mini}) {
    margin: 0;
  }
`;

export const PostsWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;

  @media (max-width: ${breakpoints.mini}) {
    gap: 0;

    & > div:first-child {
      border-top: 1px solid ${colors.borderSubtle};
    }
  }
`;

export const SkeletonContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin: 0 auto;
  max-width: ${FEED_COLUMN_MAX_WIDTH};

  @media (max-width: ${breakpoints.mini}) {
    gap: 0;
    max-width: 100%;
  }
`;
