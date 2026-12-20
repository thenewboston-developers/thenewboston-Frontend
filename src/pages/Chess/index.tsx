import {useSelector} from 'react-redux';
import {Navigate, Route} from 'react-router-dom';

import SentryRoutes from 'components/SentryRoutes';
import {useIsAuthenticated} from 'hooks';
import {getSelf} from 'selectors/state';

import ChessNavigation from './ChessNavigation';
import Home from './Home';
import Match from './Match';
import Progress from './Progress';
import Puzzles from './Puzzles';
import * as S from './Styles';

const SignIn = () => (
  <S.Panel>
    <S.TitleSmall as="h1">Keep track of your ratings</S.TitleSmall>
    <S.Detail>Sign in to see your game history, puzzle streaks and Elo changes over time.</S.Detail>
    <S.Actions style={{marginTop: 16}}>
      <S.AuthButtons />
      <S.TextLink to="/chess/puzzles">Practice puzzles as a guest →</S.TextLink>
    </S.Actions>
  </S.Panel>
);

const TrainingPage = ({section}: {section: 'puzzles' | 'progress'}) => {
  const authenticated = useIsAuthenticated();
  const self = useSelector(getSelf);
  const progress = authenticated ? <Progress /> : <SignIn />;

  return (
    <S.Page>
      <S.Container key={authenticated ? self.id : 'guest'}>
        <ChessNavigation />
        {section === 'puzzles' ? <Puzzles guest={!authenticated} /> : progress}
      </S.Container>
    </S.Page>
  );
};

const Chess = () => (
  <SentryRoutes>
    <Route element={<Home />} path="/home" />
    <Route element={<Match />} path="/matches/:matchId" />
    <Route element={<TrainingPage section="progress" />} path="/progress" />
    <Route element={<TrainingPage section="puzzles" />} path="/puzzles" />
    <Route element={<Navigate replace to="/chess/home" />} path="*" />
  </SentryRoutes>
);

export default Chess;
