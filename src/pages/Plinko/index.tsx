import {Navigate, Route, useLocation} from 'react-router-dom';

import SentryRoutes from 'components/SentryRoutes';
import {getCasinoGameLink} from 'utils/casino';

import Home from './Home';

const Plinko = () => {
  const {hash, search} = useLocation();
  return (
    <SentryRoutes>
      <Route element={<Home />} path="/home" />
      <Route element={<Navigate replace to={{pathname: getCasinoGameLink('plinko').path, search, hash}} />} path="*" />
    </SentryRoutes>
  );
};

export default Plinko;
