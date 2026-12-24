import {Navigate, Route} from 'react-router-dom';

import SentryRoutes from 'components/SentryRoutes';

import Home from './Home';

const Cometline = () => (
  <SentryRoutes>
    <Route element={<Home />} path="/home" />
    <Route element={<Navigate replace to="/cometline/home" />} path="*" />
  </SentryRoutes>
);

export default Cometline;
