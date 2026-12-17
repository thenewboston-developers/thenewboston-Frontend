import {useEffect, useRef} from 'react';
import {ArrowRight} from 'lucide-react';

import checkersThumbnail from 'assets/checkers-thumbnail.webp';
import {PATH_AUTHENTICATION, PATH_GAMES} from 'constants/paths';
import useCreateCheckersMatch from 'pages/Checkers/useCreateCheckersMatch';
import {SFC} from 'types';
import {captureAnalyticsEvent} from 'utils/analytics';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';

import * as S from './Styles';

const Welcome: SFC = ({className}) => {
  const {createError, createMatch, creatingMode} = useCreateCheckersMatch();

  const play = useRef<HTMLButtonElement>(null);

  // Count a visible offer once per visit, including guests who never start a match.
  useEffect(() => {
    if (!play.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      captureAnalyticsEvent('welcome_game_shown', {game: 'checkers'});
    });
    observer.observe(play.current);
    return () => observer.disconnect();
  }, []);

  const handleAuthenticationNavigate = (authenticationPath: string) => {
    captureAnalyticsEvent('welcome_action_clicked', {
      action: authenticationPath === PATH_AUTHENTICATION.CREATE_ACCOUNT ? 'create_account' : 'sign_in',
    });
  };

  const handleBrowseClick = () => {
    captureAnalyticsEvent('welcome_action_clicked', {action: 'play_free_games'});
  };

  const handlePlayClick = () => {
    captureAnalyticsEvent('welcome_action_clicked', {action: 'play_checkers'});
    captureAnalyticsEvent('game_selected', {game: 'checkers', source: 'welcome'});
    createMatch();
  };

  return (
    <S.Container {...analyticsArea('welcome')} className={className}>
      <S.Games>
        <S.PlayButton
          {...analyticsTarget('play_checkers')}
          aria-busy={!!creatingMode}
          disabled={!!creatingMode}
          onClick={handlePlayClick}
          ref={play}
          title="No account needed to play against the computer."
          type="button"
        >
          <img alt="" height={34} src={checkersThumbnail} width={44} />
          <span>
            {creatingMode ? 'Starting…' : 'Play Checkers'}
            <small>Free vs. computer</small>
          </span>
        </S.PlayButton>
        <S.BrowseLink {...analyticsTarget('play_free_games')} onClick={handleBrowseClick} to={PATH_GAMES}>
          Browse games <ArrowRight aria-hidden size={15} />
        </S.BrowseLink>
      </S.Games>
      <S.Heading>Join the conversation</S.Heading>
      <S.AuthButtons onNavigate={handleAuthenticationNavigate} />
      {createError && <S.ErrorMessage role="alert">{createError}</S.ErrorMessage>}
    </S.Container>
  );
};

export default Welcome;
