import {ReactNode} from 'react';
import {NavLink} from 'react-router-dom';
import {mdiArrowLeft, mdiChartLine, mdiChessKnight, mdiPuzzleOutline} from '@mdi/js';
import Icon from '@mdi/react';
import styled from 'styled-components';

import {TextLink} from './Styles';
import {chess, focusRing} from './theme';

const Bar = styled.nav`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 10px 18px;
  justify-content: space-between;
  margin-bottom: 18px;
`;

const Sections = styled.div`
  background: ${chess.sunken};
  border: 1px solid ${chess.edge};
  border-radius: 14px;
  display: flex;
  gap: 4px;
  padding: 4px;

  a {
    ${focusRing};
    align-items: center;
    border-radius: 10px;
    color: ${chess.mist};
    display: flex;
    flex: 1;
    font-size: 14px;
    font-weight: 600;
    gap: 7px;
    justify-content: center;
    min-height: 40px;
    padding: 0 16px;

    &:hover {
      background: ${chess.panel};
      color: ${chess.text};
      text-decoration: none;
    }

    &[aria-current='page'] {
      background: ${chess.raised};
      box-shadow: 0 1px 4px #0003;
      color: ${chess.gold};
    }
  }

  @container chess-content (max-width: 680px) {
    flex-basis: 100%;
    order: 1;

    a {
      font-size: 13px;
      gap: 5px;
      padding: 0 4px;
    }
  }

  @container chess-content (max-width: 315px) {
    svg {
      display: none;
    }
  }
`;

const ChessNavigation = ({children}: {children?: ReactNode}) => (
  <Bar aria-label="Chess">
    <TextLink to="/games">
      <Icon aria-hidden path={mdiArrowLeft} size="16px" />
      All games
    </TextLink>
    <Sections>
      <NavLink to="/chess/home">
        <Icon aria-hidden path={mdiChessKnight} size="19px" />
        Play
      </NavLink>
      <NavLink to="/chess/puzzles">
        <Icon aria-hidden path={mdiPuzzleOutline} size="18px" />
        Puzzles
      </NavLink>
      <NavLink to="/chess/progress">
        <Icon aria-hidden path={mdiChartLine} size="19px" />
        Progress
      </NavLink>
    </Sections>
    {children}
  </Bar>
);

export default ChessNavigation;
