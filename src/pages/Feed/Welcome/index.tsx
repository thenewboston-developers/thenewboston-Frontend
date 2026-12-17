import {PATH_AUTHENTICATION, PATH_GAMES} from 'constants/paths';
import {SFC} from 'types';
import {captureAnalyticsEvent} from 'utils/analytics';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';

import * as S from './Styles';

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
        <S.Heading>Join the conversation</S.Heading>
        <S.PlayLink {...analyticsTarget('play_free_games')} onClick={handlePlayClick} to={PATH_GAMES}>
          Play free games
        </S.PlayLink>
        <S.PlayNote> · No account needed to play against the computer.</S.PlayNote>
      </S.Content>
      <S.AuthButtons onNavigate={handleAuthenticationNavigate} />
    </S.Container>
  );
};

export default Welcome;
