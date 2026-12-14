import {Trophy} from 'lucide-react';

import {LetItRideHand} from 'types/casino';
import {BETS, getLetItRidePaytable} from 'utils/letItRide';

import * as P from '../Styles';
import {formatTnb} from '../utils';

import * as S from './Styles';

interface PaytableProps {
  bet: number;
  held: LetItRideHand | null;
  riding: number;
  rulesVersion: number;
  won: LetItRideHand | null;
}

const Paytable = ({bet, held, riding, rulesVersion, won}: PaytableProps) => (
  <S.Paytable aria-labelledby="lantern-five-paytable-heading">
    <P.PanelHeading id="lantern-five-paytable-heading">
      <Trophy aria-hidden size={20} />
      Paytable
    </P.PanelHeading>
    <S.Basis>
      {riding === 1 ? '1 bet' : `${riding} bets`} × {formatTnb(bet)}
      <strong>
        {formatTnb(riding * bet)} {riding < BETS ? 'in play' : 'total'}
      </strong>
    </S.Basis>
    <S.Table>
      <thead>
        <tr>
          <th scope="col">Hand</th>
          <th scope="col">Pays</th>
          <th scope="col">Win (TNB)</th>
        </tr>
      </thead>
      <tbody>
        {getLetItRidePaytable(rulesVersion).map(({hand, label, odds}) => {
          const isHeld = hand === held;
          const isWon = hand === won;
          return (
            <S.Row $held={isHeld} $won={isWon} aria-current={isHeld || isWon ? 'true' : undefined} key={hand}>
              <th scope="row">
                {hand === 'tens_or_better' ? 'Pair of 10s+' : label}
                {(isHeld || isWon) && <S.Tag>{isWon ? 'Winner' : 'You have this'}</S.Tag>}
              </th>
              <td>{odds} to 1</td>
              <td>+{(bet * riding * odds).toLocaleString()}</td>
            </S.Row>
          );
        })}
      </tbody>
    </S.Table>
    <S.Footnote>Wins show profit. Winning bets and banked bets are also returned.</S.Footnote>
  </S.Paytable>
);

export default Paytable;
