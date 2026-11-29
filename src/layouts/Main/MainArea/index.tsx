import {Navigate, Route} from 'react-router-dom';

import Logout from 'components/Logout';
import RequireAuthentication from 'components/RequireAuthentication';
import SentryRoutes from 'components/SentryRoutes';
import {
  PATH_AUTHENTICATION,
  PATH_BACKGAMMON,
  PATH_BATTLESHIP,
  PATH_BLACKJACK,
  PATH_CASINO,
  PATH_CHECKERS,
  PATH_CONNECT_FIVE,
  PATH_CURRENCIES,
  PATH_DEFAULT,
  PATH_DOTS_AND_BOXES,
  PATH_EXCHANGE,
  PATH_GAMES,
  PATH_HEX,
  PATH_HOME,
  PATH_LEGACY_FEED,
  PATH_LET_IT_RIDE,
  PATH_MANCALA,
  PATH_NOTIFICATIONS,
  PATH_PLINKO,
  PATH_POST_DETAIL,
  PATH_PROFILE,
  PATH_REVERSI,
  PATH_ROULETTE,
  PATH_SLOTS,
  PATH_TRIBES,
  PATH_VIDEO_POKER,
  PATH_WALLETS,
} from 'constants/paths';
import Feed from 'pages/Feed';
import Games from 'pages/Games';
import {SFC} from 'types';

import lazyPage from './lazyPage';
import * as S from './Styles';

// Keep the feed and games directory ready immediately; load each full product only when it is opened.
const Backgammon = lazyPage(() => import('pages/Backgammon'));
const Battleship = lazyPage(() => import('pages/Battleship'));
const Blackjack = lazyPage(() => import('pages/Blackjack'));
const Casino = lazyPage(() => import('pages/Casino'));
const Checkers = lazyPage(() => import('pages/Checkers'));
const ConnectFive = lazyPage(() => import('pages/ConnectFive'));
const Currencies = lazyPage(() => import('pages/Currencies'));
const DotsAndBoxes = lazyPage(() => import('pages/DotsAndBoxes'));
const Exchange = lazyPage(() => import('pages/Exchange'));
const Hex = lazyPage(() => import('pages/Hex'));
const LetItRide = lazyPage(() => import('pages/LetItRide'));
const Mancala = lazyPage(() => import('pages/Mancala'));
const Notifications = lazyPage(() => import('pages/Notifications'));
const Plinko = lazyPage(() => import('pages/Plinko'));
const PostDetail = lazyPage(() => import('pages/PostDetail'));
const Profile = lazyPage(() => import('pages/Profile'));
const Reversi = lazyPage(() => import('pages/Reversi'));
const Roulette = lazyPage(() => import('pages/Roulette'));
const Slots = lazyPage(() => import('pages/Slots'));
const Tribes = lazyPage(() => import('pages/Tribes'));
const VideoPoker = lazyPage(() => import('pages/VideoPoker'));
const Wallets = lazyPage(() => import('pages/Wallets'));

const MainArea: SFC = ({className}) => {
  return (
    <S.Container className={className} id="main-scrollable-area">
      <SentryRoutes>
        <Route path="*" element={<Navigate to={PATH_DEFAULT} replace />} />
        <Route element={<Backgammon />} path={PATH_BACKGAMMON} />
        <Route element={<Battleship />} path={PATH_BATTLESHIP} />
        <Route element={<Blackjack />} path={PATH_BLACKJACK} />
        <Route element={<Casino />} path={PATH_CASINO} />
        <Route element={<Checkers />} path={PATH_CHECKERS} />
        <Route path={PATH_CONNECT_FIVE} element={<ConnectFive />} />
        <Route path={PATH_CURRENCIES} element={<Currencies />} />
        <Route element={<DotsAndBoxes />} path={PATH_DOTS_AND_BOXES} />
        <Route path={PATH_EXCHANGE} element={<Exchange />} />
        <Route element={<Games />} path={PATH_GAMES} />
        <Route element={<Hex />} path={PATH_HEX} />
        <Route path={PATH_HOME} element={<Feed />} />
        <Route path={PATH_LEGACY_FEED} element={<Navigate to={PATH_HOME} replace />} />
        <Route element={<LetItRide />} path={PATH_LET_IT_RIDE} />
        <Route element={<Mancala />} path={PATH_MANCALA} />
        <Route
          path={PATH_NOTIFICATIONS}
          element={
            <RequireAuthentication>
              <Notifications />
            </RequireAuthentication>
          }
        />
        <Route element={<Plinko />} path={PATH_PLINKO} />
        <Route path={PATH_POST_DETAIL} element={<PostDetail />} />
        <Route path={PATH_PROFILE} element={<Profile />} />
        <Route element={<Reversi />} path={PATH_REVERSI} />
        <Route element={<Roulette />} path={PATH_ROULETTE} />
        <Route element={<Slots />} path={PATH_SLOTS} />
        <Route element={<Tribes />} path={PATH_TRIBES} />
        <Route element={<VideoPoker />} path={PATH_VIDEO_POKER} />
        <Route path={PATH_AUTHENTICATION.LOGOUT} element={<Logout />} />
        <Route path={PATH_WALLETS} element={<Wallets />} />
      </SentryRoutes>
    </S.Container>
  );
};

export default MainArea;
