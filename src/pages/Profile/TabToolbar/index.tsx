import {ReactNode} from 'react';

import Skeleton from 'components/Skeleton';
import {SFC} from 'types';

import * as S from './Styles';

export interface TabToolbarProps {
  // The controls of the list (a search box, an order), on the right
  children?: ReactNode;
  // What the list below holds, for example "<strong>93</strong> followers". Empty until the list has arrived
  summary: ReactNode;
}

// The line above the list of a profile tab
const TabToolbar: SFC<TabToolbarProps> = ({children, className, summary}) => {
  return (
    <S.Container className={className}>
      <S.Summary aria-live="polite">{summary || <Skeleton height={16} width={104} />}</S.Summary>
      {children ? <S.Controls>{children}</S.Controls> : null}
    </S.Container>
  );
};

export default TabToolbar;
