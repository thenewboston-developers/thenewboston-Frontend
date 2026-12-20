import {useSelector} from 'react-redux';
import {useParams} from 'react-router-dom';
import {ChevronLeft} from 'lucide-react';

import {useIsAuthenticated} from 'hooks';
import {getSelf} from 'selectors/state';

import Game from './Game';
import Lobby from './Lobby';
import Rules from './Rules';
import * as S from './Styles';

const TexasHoldem = () => {
  const authenticated = useIsAuthenticated();
  const {id} = useParams<{id: string}>();
  const self = useSelector(getSelf);
  const viewer = authenticated ? self.id : 'guest';

  return (
    <S.Page>
      <S.Content $table={!!id}>
        {id ? (
          <Game authenticated={authenticated} id={id} key={`${viewer}:${id}`} />
        ) : (
          <>
            <S.Back to="/games">
              <ChevronLeft aria-hidden size={17} /> All games
            </S.Back>
            <Lobby authenticated={authenticated} key={viewer} />
          </>
        )}
        <Rules />
      </S.Content>
    </S.Page>
  );
};

export default TexasHoldem;
