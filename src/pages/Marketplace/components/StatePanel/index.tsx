import {ReactNode} from 'react';

import Loader from 'components/Loader';
import {SFC} from 'types';

import * as S from './Styles';

export interface StatePanelProps {
  action?: ReactNode;
  description?: string;
  isLoading?: boolean;
  title?: string;
}

/**
 * The panel a marketplace page shows instead of its content while it loads, when there is nothing to show, or when the
 * request failed.
 */
const StatePanel: SFC<StatePanelProps> = ({action, className, description, isLoading = false, title}) => {
  if (isLoading) {
    return (
      <S.Container aria-busy="true" className={className} role="status">
        <Loader size={28} />
        <S.VisuallyHidden>Loading</S.VisuallyHidden>
      </S.Container>
    );
  }

  return (
    <S.Container className={className}>
      {title && <S.Title>{title}</S.Title>}
      {description && <S.Description>{description}</S.Description>}
      {action && <S.Action>{action}</S.Action>}
    </S.Container>
  );
};

export default StatePanel;
