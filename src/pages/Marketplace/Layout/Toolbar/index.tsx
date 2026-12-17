import ToolbarMenuLink from 'components/ToolbarMenuLink';
import {useIsAuthenticated} from 'hooks';
import {SFC} from 'types';

import * as S from './Styles';

const Toolbar: SFC = ({className}) => {
  const isAuthenticated = useIsAuthenticated();

  return (
    <S.Container className={className}>
      <S.Left />
      <S.MenuItems>
        <ToolbarMenuLink text="Bounties" to="/marketplace/home" />
        {isAuthenticated && (
          <>
            <ToolbarMenuLink text="My Work" to="/marketplace/my-work" />
            <ToolbarMenuLink text="My Bounties" to="/marketplace/my-bounties" />
          </>
        )}
      </S.MenuItems>
      <S.Right />
    </S.Container>
  );
};

export default Toolbar;
