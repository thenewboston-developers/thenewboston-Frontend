import {Route} from 'react-router-dom';

import LegacyGameRedirect from 'components/LegacyGameRedirect';
import SentryRoutes from 'components/SentryRoutes';

// Compatibility only: gameplay lives in the independent game pages.
const Casino = () => (
  <SentryRoutes>
    <Route element={<LegacyGameRedirect to="/slots/home" />} path="slots" />
    <Route element={<LegacyGameRedirect to="/roulette/home" />} path="roulette" />
    <Route element={<LegacyGameRedirect to="/blackjack/home" />} path="blackjack" />
    <Route element={<LegacyGameRedirect to="/lumen-switchback/home" />} path="plinko" />
    <Route element={<LegacyGameRedirect to="/video-poker/home" />} path="video-poker" />
    <Route element={<LegacyGameRedirect to="/lantern-five/home" />} path="let-it-ride" />
    <Route element={<LegacyGameRedirect to="/slots/home" />} path="*" />
  </SentryRoutes>
);

export default Casino;
