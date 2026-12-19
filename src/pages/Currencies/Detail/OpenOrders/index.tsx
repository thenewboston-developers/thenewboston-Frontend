import {Link} from 'react-router-dom';

import OrderRow from 'components/OrderRow';
import {ExchangeOrder, SFC} from 'types';

import * as S from './Styles';

export interface OpenOrdersProps {
  onCancelClick(order: ExchangeOrder): void;
  orders: ExchangeOrder[];
  ticker: string;
}

/**
 * The orders of the member that still wait for somebody to trade with. What they hold has left the wallet, so this is
 * where the member finds it again and can take it back.
 */
const OpenOrders: SFC<OpenOrdersProps> = ({className, onCancelClick, orders, ticker}) => {
  return (
    <S.Container aria-label={`Your open ${ticker} orders`} className={className}>
      <S.Header>
        <S.Heading>Your open orders</S.Heading>
        <Link to="/wallets/orders">All orders</Link>
      </S.Header>
      <S.Note>These wait for somebody to trade with. What they hold comes back when you cancel.</S.Note>
      <S.List>
        {orders.map((order) => (
          <li key={order.id}>
            <OrderRow hideCurrency onCancelClick={onCancelClick} order={order} />
          </li>
        ))}
      </S.List>
    </S.Container>
  );
};

export default OpenOrders;
