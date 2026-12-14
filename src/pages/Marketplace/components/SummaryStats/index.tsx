import {SFC} from 'types';

import * as S from './Styles';

export interface SummaryStat {
  isMoney?: boolean;
  label: string;
  value: string;
}

export interface SummaryStatsProps {
  isLoading: boolean;
  stats: SummaryStat[];
}

const SummaryStats: SFC<SummaryStatsProps> = ({className, isLoading, stats}) => {
  return (
    <S.Grid aria-busy={isLoading} className={className}>
      {stats.map(({isMoney = false, label, value}) => (
        <S.Stat key={label}>
          <S.Label>{label}</S.Label>
          <S.Value $isMoney={isMoney}>{isLoading ? '…' : value}</S.Value>
        </S.Stat>
      ))}
    </S.Grid>
  );
};

export default SummaryStats;
