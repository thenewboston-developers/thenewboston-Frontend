import Skeleton from 'components/Skeleton';
import {SFC} from 'types';

import * as S from './Styles';

const MemberRowSkeleton: SFC = ({className}) => {
  return (
    <S.Container aria-hidden="true" className={className}>
      <Skeleton circle height={44} width={44} />
      <S.Identity>
        <Skeleton height={14} width={128} />
        <Skeleton height={12} width="56%" />
      </S.Identity>
      <Skeleton borderRadius={16} height={32} width={92} />
    </S.Container>
  );
};

export default MemberRowSkeleton;
