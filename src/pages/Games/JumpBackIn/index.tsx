import {useState} from 'react';
import {ChevronRight, Zap} from 'lucide-react';

import {useIsAuthenticated} from 'hooks';
import useCreateCheckersMatch from 'pages/Checkers/useCreateCheckersMatch';
import {SFC} from 'types';
import {GamesHub} from 'types/gamesHub';
import {captureAnalyticsEvent} from 'utils/analytics';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';
import {getRecentGames} from 'utils/recentGames';

import {buildRows} from './rows';
import * as S from './Styles';

export interface JumpBackInProps {
  hub: GamesHub | null;
}

const ROWS = 4;
const SOURCES = {pick: 'games_hub_pick', recent: 'games_hub_recent', resume: 'games_hub_resume'};

const JumpBackIn: SFC<JumpBackInProps> = ({className, hub}) => {
  const [recent] = useState(getRecentGames);
  const {createError, createMatch, creatingMode} = useCreateCheckersMatch();
  const isAuthenticated = useIsAuthenticated();
  const rows = buildRows(hub, recent, ROWS);
  const returning = rows.some(({source}) => source !== 'pick');

  const handleQuickGameClick = () => {
    captureAnalyticsEvent('game_selected', {game: 'checkers', source: 'games_hub_quick_game'});
    createMatch();
  };

  const renderQuickGameNote = () => {
    if (createError) return <S.QuickError role="alert">{createError}</S.QuickError>;
    return (
      <S.QuickNote>
        Checkers against the computer. {isAuthenticated ? 'Free to play.' : 'No account needed.'}
      </S.QuickNote>
    );
  };

  return (
    <S.Panel {...analyticsArea('games_jump_back_in')} aria-labelledby="jump-back-in-title" className={className}>
      <S.Header>
        <S.Title id="jump-back-in-title">{returning ? 'Jump back in' : 'Start playing'}</S.Title>
        <S.Hint>{returning ? 'Your games, right where you left them' : 'Popular first games'}</S.Hint>
      </S.Header>
      <S.Rows>
        {rows.map((row) => (
          <li key={row.key}>
            <S.Row
              {...analyticsTarget(`jump_${row.game.id}`)}
              $accent={row.game.accent}
              onClick={() => captureAnalyticsEvent('game_selected', {game: row.game.id, source: SOURCES[row.source]})}
              to={row.path}
            >
              <S.Thumbnail alt="" decoding="async" height={52} src={row.game.art} width={52} />
              <S.RowText>
                <S.RowName>
                  <span>{row.game.name}</span>
                  {row.badge && <S.RowBadge $tone={row.badge.tone}>{row.badge.label}</S.RowBadge>}
                </S.RowName>
                <S.RowNote>{row.note}</S.RowNote>
              </S.RowText>
              <S.RowAction>
                {row.action} <ChevronRight aria-hidden="true" size={15} strokeWidth={2.5} />
              </S.RowAction>
            </S.Row>
          </li>
        ))}
      </S.Rows>
      <S.Quick
        {...analyticsTarget('quick_game')}
        aria-busy={!!creatingMode}
        disabled={!!creatingMode}
        onClick={handleQuickGameClick}
        type="button"
      >
        <S.QuickIcon aria-hidden="true">
          <Zap fill="currentColor" size={18} />
        </S.QuickIcon>
        <S.QuickText>
          <S.QuickLabel>{creatingMode ? 'Setting up the board…' : 'Play a quick game'}</S.QuickLabel>
          {renderQuickGameNote()}
        </S.QuickText>
      </S.Quick>
    </S.Panel>
  );
};

export default JumpBackIn;
