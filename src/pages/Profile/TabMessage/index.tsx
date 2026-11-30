import MdiIcon from '@mdi/react';

import {GenericVoidFunction, SFC} from 'types';

import * as S from './Styles';

export interface TabMessageProps {
  actionText?: string;
  description?: string;
  icon: string;
  // Something went wrong, which is announced
  isAlert?: boolean;
  onActionClick?: GenericVoidFunction;
  title: string;
  // Where the action leads, when it is a link
  to?: string;
}

// What a profile tab says in place of its list: nothing to show yet, nothing found, or a list that did not arrive
const TabMessage: SFC<TabMessageProps> = ({
  actionText,
  className,
  description,
  icon,
  isAlert,
  onActionClick,
  title,
  to,
}) => {
  const renderAction = () => {
    if (!actionText) return null;
    if (to) return <S.ActionLink to={to}>{actionText}</S.ActionLink>;

    return (
      <S.ActionButton onClick={onActionClick} type="button">
        {actionText}
      </S.ActionButton>
    );
  };

  return (
    <S.Container className={className} role={isAlert ? 'alert' : undefined}>
      <S.Icon>
        <MdiIcon aria-hidden="true" path={icon} size="26px" />
      </S.Icon>
      <S.Title>{title}</S.Title>
      {description ? <S.Description>{description}</S.Description> : null}
      {renderAction()}
    </S.Container>
  );
};

export default TabMessage;
