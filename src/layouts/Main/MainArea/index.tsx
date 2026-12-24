import {Navigate, Route} from 'react-router-dom';

import LegacyExchangeRedirect from 'components/LegacyExchangeRedirect';
import LegacyGameRedirect from 'components/LegacyGameRedirect';
import Logout from 'components/Logout';
import RequireAuthentication from 'components/RequireAuthentication';
import SentryRoutes from 'components/SentryRoutes';
import {
  PATH_AUTHENTICATION,
  PATH_BACKGAMMON,
  PATH_BLACKJACK,
  PATH_CASINO,
  PATH_CHECKERS,
  PATH_CHESS,
  PATH_COMETLINE,
  PATH_CONNECT_FIVE,
  PATH_CURRENCIES,
  PATH_DEFAULT,
  PATH_DOTS_AND_BOXES,
  PATH_EXCHANGE,
  PATH_GAME_INVITE,
  PATH_GAMES,
  PATH_HEARTHFRONT,
  PATH_HEX,
  PATH_HOME,
  PATH_LANTERN_FIVE,
  PATH_LEGACY_FEED,
  PATH_LUMEN_SWITCHBACK,
  PATH_MANCALA,
  PATH_MESSAGES,
  PATH_NOTIFICATIONS,
  PATH_POST_DETAIL,
  PATH_PROFILE,
  PATH_REVERSI,
  PATH_ROULETTE,
  PATH_SHOAL_SURVEY,
  PATH_SLOTS,
  PATH_STARTRAIL,
  PATH_TEXAS_HOLDEM,
  PATH_TRIBES,
  PATH_VIDEO_POKER,
  PATH_WALLETS,
} from 'constants/paths';
import Messages from 'pages/Messages';
import {preloadLobbyHero} from 'pages/Tribes/art/HeroScene';
import {SFC} from 'types';

import lazyPage from './lazyPage';
import * as S from './Styles';

// The feed is the entry page. Other routes download just the product they display.
const Backgammon = lazyPage(() => import('pages/Backgammon'));
const ShoalSurvey = lazyPage(() => import('pages/Battleship'));
const Blackjack = lazyPage(() => import('pages/Blackjack'));
const Casino = lazyPage(() => import('pages/Casino'));
const Checkers = lazyPage(() => import('pages/Checkers'));
const Chess = lazyPage(() => import('pages/Chess'));
const Cometline = lazyPage(() => import('pages/Cometline'));
const ConnectFive = lazyPage(() => import('pages/ConnectFive'));
const Currencies = lazyPage(() => import('pages/Currencies'));
const DotsAndBoxes = lazyPage(() => import('pages/DotsAndBoxes'));
const GameInvite = lazyPage(() => import('pages/GameInvite'));
const Games = lazyPage(() => import('pages/Games'));
const Hearthfront = lazyPage(() => import('pages/Hearthfront'));
const Hex = lazyPage(() => import('pages/Hex'));
const LanternFive = lazyPage(() => import('pages/LetItRide'));
const Mancala = lazyPage(() => import('pages/Mancala'));
const Notifications = lazyPage(() => import('pages/Notifications'));
const LumenSwitchback = lazyPage(() => import('pages/Plinko'));
const PostDetail = lazyPage(() => import('pages/PostDetail'));
const Profile = lazyPage(() => import('pages/Profile'));
const Reversi = lazyPage(() => import('pages/Reversi'));
const Roulette = lazyPage(() => import('pages/Roulette'));
const Slots = lazyPage(() => import('pages/Slots'));
const Startrail = lazyPage(() => import('pages/Startrail'));
const TexasHoldem = lazyPage(() => import('pages/TexasHoldem'));
const Tribes = lazyPage(() => import('pages/Tribes'));
// The lobby can load its hero and tournament list without downloading the game, maps and guide.
const TribesLobby = lazyPage(() => {
  preloadLobbyHero();
  return import('pages/Tribes/Tournaments');
});
const VideoPoker = lazyPage(() => import('pages/VideoPoker'));
const Wallets = lazyPage(() => import('pages/Wallets'));

const MainArea: SFC = ({className}) => {
  return (
    <S.Container className={className} id="main-scrollable-area">
      <SentryRoutes>
        <Route path="*" element={<Navigate to={PATH_DEFAULT} replace />} />
        <Route element={<LegacyGameRedirect to="/shoal-survey/home" />} path="/battleship/*" />
        <Route element={<LegacyGameRedirect to="/shoal-survey/matches" />} path="/battleship/matches/:matchId" />
        <Route element={<LegacyGameRedirect to="/lantern-five/home" />} path="/let-it-ride/*" />
        <Route element={<LegacyGameRedirect to="/lumen-switchback/home" />} path="/plinko/*" />
        <Route element={<Backgammon />} path={PATH_BACKGAMMON} />
        <Route element={<ShoalSurvey />} path={PATH_SHOAL_SURVEY} />
        <Route element={<Blackjack />} path={PATH_BLACKJACK} />
        <Route element={<Casino />} path={PATH_CASINO} />
        <Route element={<Checkers />} path={PATH_CHECKERS} />
        <Route element={<Chess />} path={PATH_CHESS} />
        <Route element={<Cometline />} path={PATH_COMETLINE} />
        <Route path={PATH_CONNECT_FIVE} element={<ConnectFive />} />
        <Route path={PATH_CURRENCIES} element={<Currencies />} />
        <Route element={<DotsAndBoxes />} path={PATH_DOTS_AND_BOXES} />
        <Route element={<LegacyExchangeRedirect />} path={PATH_EXCHANGE} />
        <Route element={<GameInvite />} path={PATH_GAME_INVITE} />
        <Route element={<Games />} path={PATH_GAMES} />
        <Route element={<Hearthfront />} path={PATH_HEARTHFRONT} />
        <Route element={<Hex />} path={PATH_HEX} />
        <Route path={PATH_HOME} element={<Messages />} />
        <Route path={PATH_LEGACY_FEED} element={<Navigate to={PATH_HOME} replace />} />
        <Route element={<LanternFive />} path={PATH_LANTERN_FIVE} />
        <Route element={<Mancala />} path={PATH_MANCALA} />
        <Route element={<Messages />} path={`${PATH_MESSAGES}/*`} />
        <Route
          path={PATH_NOTIFICATIONS}
          element={
            <RequireAuthentication>
              <Notifications />
            </RequireAuthentication>
          }
        />
        <Route element={<LumenSwitchback />} path={PATH_LUMEN_SWITCHBACK} />
        <Route path={PATH_POST_DETAIL} element={<PostDetail />} />
        <Route path={PATH_PROFILE} element={<Profile />} />
        <Route element={<Reversi />} path={PATH_REVERSI} />
        <Route element={<Roulette />} path={PATH_ROULETTE} />
        <Route element={<Slots />} path={PATH_SLOTS} />
        <Route element={<Startrail />} path={PATH_STARTRAIL} />
        <Route element={<TexasHoldem />} path={PATH_TEXAS_HOLDEM.HOME} />
        <Route element={<TexasHoldem />} path={PATH_TEXAS_HOLDEM.TABLE} />
        <Route element={<Navigate replace to={PATH_TEXAS_HOLDEM.HOME} />} path={PATH_TEXAS_HOLDEM.ROOT} />
        <Route element={<TribesLobby />} path="/tribes" />
        <Route element={<Tribes />} path={PATH_TRIBES} />
        <Route element={<VideoPoker />} path={PATH_VIDEO_POKER} />
        <Route path={PATH_AUTHENTICATION.LOGOUT} element={<Logout />} />
        <Route path={PATH_WALLETS} element={<Wallets />} />
      </SentryRoutes>
    </S.Container>
  );
};

export default MainArea;
