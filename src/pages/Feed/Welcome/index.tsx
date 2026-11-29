import logo from 'assets/logo192.png';
import {PATH_AUTHENTICATION, PATH_GAMES} from 'constants/paths';
import {SFC} from 'types';
import {captureAnalyticsEvent} from 'utils/analytics';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';

import * as S from './Styles';

// Introduces the site to signed-out visitors, for many of them the feed is the first page they see
const Welcome: SFC = ({className}) => {
  const handleAuthenticationNavigate = (authenticationPath: string) => {
    captureAnalyticsEvent('welcome_action_clicked', {
      action: authenticationPath === PATH_AUTHENTICATION.CREATE_ACCOUNT ? 'create_account' : 'sign_in',
    });
  };

  const handlePlayClick = () => {
    captureAnalyticsEvent('welcome_action_clicked', {action: 'play_free_games'});
  };

  return (
    <S.Container {...analyticsArea('welcome')} className={className}>
      <S.Content>
        <S.Eyebrow>Connect. Create. Play.</S.Eyebrow>
        <S.Heading>
          <S.Greeting>Welcome to</S.Greeting> thenewboston
        </S.Heading>
        <S.Text>Play free games, share ideas, and meet the community.</S.Text>
        <S.PlayLink {...analyticsTarget('play_free_games')} onClick={handlePlayClick} to={PATH_GAMES}>
          Play free games
        </S.PlayLink>
        <S.PlayNote>No account needed to play against the computer.</S.PlayNote>
        <S.AuthButtons onNavigate={handleAuthenticationNavigate} />
      </S.Content>
      <S.Artwork aria-hidden="true">
        <S.LogoStack>
          <S.Logo alt="" height="192" src={logo} width="192" />
        </S.LogoStack>
      </S.Artwork>
    </S.Container>
  );
};

export default Welcome;
