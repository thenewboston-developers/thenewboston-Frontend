import {Navigate, useLocation, useParams} from 'react-router-dom';

// Keep saved matches, query parameters and receipt anchors reachable from older links.
const LegacyGameRedirect = ({to}: {to: string}) => {
  const {hash, search} = useLocation();
  const {matchId} = useParams();
  const pathname = matchId ? `${to}/${encodeURIComponent(matchId)}` : to;
  return <Navigate replace to={{hash, pathname, search}} />;
};

export default LegacyGameRedirect;
