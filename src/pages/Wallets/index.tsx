import {Navigate, Route} from 'react-router-dom';

import RequireAuthentication from 'components/RequireAuthentication';
import SentryRoutes from 'components/SentryRoutes';
import {SFC} from 'types';

import Home from './Home';
import Layout from './Layout';
import Orders from './Orders';
import * as S from './Styles';

const Wallets: SFC = ({className}) => {
  return (
    <S.Container className={className}>
      <SentryRoutes>
        <Route element={<Layout />}>
          <Route path="*" element={<Navigate to="/wallets/home" replace />} />
          <Route
            path="/home"
            element={
              <RequireAuthentication>
                <Home />
              </RequireAuthentication>
            }
          />
          <Route
            path="/orders"
            element={
              <RequireAuthentication>
                <Orders />
              </RequireAuthentication>
            }
          />
          {/* The guides of the three former sections are one now */}
          <Route path="/learn-more" element={<Navigate to="/currencies/learn-more" replace />} />
        </Route>
      </SentryRoutes>
    </S.Container>
  );
};

export default Wallets;
