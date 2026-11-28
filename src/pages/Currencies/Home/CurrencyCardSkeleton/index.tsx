import Skeleton from 'components/Skeleton';
import {SFC} from 'types';

import * as S from './Styles';

const CurrencyCardSkeleton: SFC = ({className}) => {
  return (
    <S.Container aria-hidden="true" className={className}>
      <S.Header>
        <Skeleton circle height={48} width={48} />
        <S.Identity>
          <Skeleton height={18} width={72} />
          <Skeleton height={13} width={104} />
        </S.Identity>
      </S.Header>
      <S.Description>
        <Skeleton height={14} width="100%" />
        <Skeleton height={14} width="64%" />
      </S.Description>
      <S.Stats>
        <Skeleton borderRadius={12} height={64} width="100%" />
      </S.Stats>
      <S.Footer>
        <Skeleton height={12} width={120} />
        <Skeleton borderRadius={14} height={28} width={72} />
      </S.Footer>
    </S.Container>
  );
};

export default CurrencyCardSkeleton;
