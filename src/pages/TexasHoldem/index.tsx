import {useSelector} from 'react-redux';
import {useParams} from 'react-router-dom';
import {ChevronLeft} from 'lucide-react';

import {PATH_TEXAS_HOLDEM} from 'constants/paths';
import {useIsAuthenticated} from 'hooks';
import {getSelf} from 'selectors/state';

import Game from './Game';
import Lobby from './Lobby';
import * as S from './Styles';

const TexasHoldem = () => {
  const authenticated = useIsAuthenticated();
  const {id} = useParams<{id: string}>();
  const self = useSelector(getSelf);
  const viewer = authenticated ? self.id : 'guest';

  return (
    <S.Page>
      <S.Content>
        <S.Back to={id ? PATH_TEXAS_HOLDEM.HOME : '/games'}>
          <ChevronLeft aria-hidden size={17} /> {id ? 'Poker lobby' : 'All games'}
        </S.Back>
        {id ? (
          <Game authenticated={authenticated} id={id} key={`${viewer}:${id}`} />
        ) : (
          <Lobby authenticated={authenticated} key={viewer} />
        )}
        <S.Rules>
          <summary>How to play Texas Hold’em</summary>
          <p>
            Each player starts with 1,000 play chips. They have no cash value and never leave the table. The dealer
            button moves clockwise. The two blinds are 5 and 10. Heads up, the dealer posts the small blind.
          </p>
          <p>
            You get two private cards. After the first bets, three community cards appear on the flop, then one on the
            turn and one on the river. There’s a betting round after each reveal.
          </p>
          <p>
            Check to pass when you owe nothing, call to match the bet, or fold to give up the hand. To raise, choose the
            total you want to put in this round, including chips already bet. An all-in player can win only the part of
            each bet they matched.
          </p>
          <p>
            Win when everyone else folds or make the best five-card hand using any of the seven cards. Tied hands split
            the pot. From strongest to weakest, hands rank as straight flush, four of a kind, full house, flush,
            straight, three of a kind, two pair, one pair and high card.
          </p>
          <p>
            Members have 60 seconds to act. If time runs out, you check when possible and otherwise fold. Computer games
            have no timer. Return through the lobby to keep your seat. Tables close after 24 hours without activity.
          </p>
        </S.Rules>
      </S.Content>
    </S.Page>
  );
};

export default TexasHoldem;
