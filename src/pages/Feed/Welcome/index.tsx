import {useEffect, useState} from 'react';
import {ArrowRight} from 'lucide-react';

import checkersThumbnail from 'assets/checkers-thumbnail.webp';
import {PATH_AUTHENTICATION, PATH_GAMES} from 'constants/paths';
import useAnalyticsExposure from 'hooks/useAnalyticsExposure';
import {getWelcomeVariant, QUICK_GAME, rememberWelcome} from 'pages/Checkers/quickPlay';
import useCreateCheckersMatch from 'pages/Checkers/useCreateCheckersMatch';
import {SFC} from 'types';
import {captureAnalyticsEvent} from 'utils/analytics';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';

import * as S from './Styles';

const OFFERS = {
  challenge: {detail: 'Checkers · Beat the computer', label: 'Try the full board'},
  quick_play: {detail: 'Checkers vs. computer', label: 'Play a quick game'},
  standard: {detail: 'Free vs. computer', label: 'Play Checkers'},
};

const Welcome: SFC = ({className}) => {
  const [variant] = useState(getWelcomeVariant);
  const {createError, createMatch, creatingMode} = useCreateCheckersMatch();
  const {detail, label} = OFFERS[variant];
  const isQuick = variant === 'quick_play';
  const play = useAnalyticsExposure<HTMLButtonElement>(variant, () => {
    captureAnalyticsEvent('welcome_game_shown', {game: 'checkers', variant});
  });

  useEffect(rememberWelcome, []);

  const handleAuthenticationNavigate = (authenticationPath: string) => {
    captureAnalyticsEvent('welcome_action_clicked', {
      action: authenticationPath === PATH_AUTHENTICATION.CREATE_ACCOUNT ? 'create_account' : 'sign_in',
    });
  };

  const handleBrowseClick = () => {
    captureAnalyticsEvent('welcome_action_clicked', {action: 'play_free_games'});
  };

  const handlePlayClick = () => {
    captureAnalyticsEvent('welcome_action_clicked', {action: 'play_checkers', variant});
    captureAnalyticsEvent('game_selected', {game: 'checkers', source: 'welcome', variant});
    createMatch(isQuick ? QUICK_GAME : undefined);
  };

  return (
    <S.Container {...analyticsArea('welcome')} className={className}>
      <S.Games>
        <S.PlayButton
          {...analyticsTarget('play_checkers')}
          $featured={variant !== 'standard'}
          aria-busy={!!creatingMode}
          disabled={!!creatingMode}
          onClick={handlePlayClick}
          ref={play}
          title="No account needed to play against the computer."
          type="button"
        >
          <img alt="" height={34} src={checkersThumbnail} width={44} />
          <span>
            {creatingMode ? 'Starting…' : label}
            <small>{detail}</small>
            {isQuick && <small>2 jumps to win · No signup</small>}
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
