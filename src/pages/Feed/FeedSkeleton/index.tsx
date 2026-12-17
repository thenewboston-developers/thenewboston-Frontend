import Skeleton from 'components/Skeleton';

import * as S from './Styles';

interface FeedSkeletonProps {
  count: number;
}

// How long the lines of text are, in percent. Any mix that does not look like a pattern will do.
const MESSAGES = [[64], [88, 41], [35], [92, 77, 24], [52], [81, 60], [44]];

const FeedSkeleton = ({count}: FeedSkeletonProps) => (
  <S.Container aria-label="Loading posts" role="status">
    {Array.from({length: count}, (_, index) => (
      <S.Message key={index}>
        <Skeleton circle height={40} width={40} />
        <S.Lines>
          <Skeleton height={13} width={128} />
          {MESSAGES[index % MESSAGES.length].map((width) => (
            <Skeleton height={12} key={width} width={`${width}%`} />
          ))}
        </S.Lines>
      </S.Message>
    ))}
  </S.Container>
);

export default FeedSkeleton;
