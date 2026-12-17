import {Navigate, Route} from 'react-router-dom';

import RequireAuthentication from 'components/RequireAuthentication';
import SentryRoutes from 'components/SentryRoutes';
import {SFC} from 'types';

import BountyDetail from './BountyDetail';
import BountyForm from './BountyForm';
import Discover from './Discover';
import Layout from './Layout';
import MyBounties from './MyBounties';
import MyWork from './MyWork';

const Marketplace: SFC = () => {
  return (
    <SentryRoutes>
      <Route element={<Layout />}>
        <Route element={<BountyDetail />} path="/bounties/:bountyId" />
        <Route
          element={
            <RequireAuthentication>
              <BountyForm />
            </RequireAuthentication>
          }
          path="/bounties/:bountyId/edit"
        />
        <Route
          element={
            <RequireAuthentication>
              <BountyForm />
            </RequireAuthentication>
          }
          path="/create"
        />
        <Route element={<Discover />} path="/home" />
        <Route
          element={
            <RequireAuthentication>
              <MyBounties />
            </RequireAuthentication>
          }
          path="/my-bounties"
        />
        <Route
          element={
            <RequireAuthentication>
              <MyWork />
            </RequireAuthentication>
          }
          path="/my-work"
        />
        <Route element={<Navigate replace to="/marketplace/home" />} path="*" />
      </Route>
    </SentryRoutes>
  );
};

export default Marketplace;
