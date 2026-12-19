import {Outlet} from 'react-router-dom';

import CurrenciesToolbar from 'components/CurrenciesToolbar';
import {SFC} from 'types';

import * as S from './Styles';

const Layout: SFC = ({className}) => {
  return (
    <S.Container className={className}>
      <CurrenciesToolbar />
      <S.OutletContainer>
        <Outlet />
      </S.OutletContainer>
    </S.Container>
  );
};

export default Layout;
