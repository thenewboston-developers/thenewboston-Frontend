import {SyntheticEvent} from 'react';

import {captureGameplayEvent, GameplayGame} from 'utils/gameplayAnalytics';

export const captureGameRulesToggle = (game: GameplayGame, event: SyntheticEvent<HTMLDetailsElement>) => {
  captureGameplayEvent(event.currentTarget.open ? 'game_help_opened' : 'game_help_closed', game, {
    help_topic: 'rules',
  });
};
