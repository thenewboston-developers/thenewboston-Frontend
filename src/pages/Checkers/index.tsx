import {Navigate, Route} from 'react-router-dom';

import SentryRoutes from 'components/SentryRoutes';

import Home from './Home';
import Match from './Match';
import SaveResult from './SaveResult';

const Checkers = () => (
  <SentryRoutes>
    <Route element={<Home />} path="/home" />
    <Route element={<Match />} path="/matches/:matchId" />
    <Route element={<SaveResult />} path="/save/:matchId" />
    <Route element={<Navigate replace to="/checkers/home" />} path="*" />
  </SentryRoutes>
);

export default Checkers;
