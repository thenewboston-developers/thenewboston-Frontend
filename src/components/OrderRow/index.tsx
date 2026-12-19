import {Link} from 'react-router-dom';

import CurrencyLogo from 'components/CurrencyLogo';
import {ExchangeOrderStatus} from 'enums';
import {ExchangeOrder, SFC} from 'types';
import {longDate} from 'utils/dates';
import {getSetAside, isBuyOrder, isOpenOrder} from 'utils/exchangeOrders';

import * as S from './Styles';

export interface OrderRowProps {
  // Leaves out the logo and the link to the currency, on the page of the currency itself
  hideCurrency?: boolean;
  // Only open orders can be cancelled, so only they get the button
  onCancelClick?(order: ExchangeOrder): void;
  onTradesClick?(order: ExchangeOrder): void;
  order: ExchangeOrder;
}

const STATUS_LABELS: Record<number, string> = {
  [ExchangeOrderStatus.CANCELLED]: 'Cancelled',
  [ExchangeOrderStatus.FILLED]: 'Filled',
  [ExchangeOrderStatus.OPEN]: 'Waiting',
  [ExchangeOrderStatus.PARTIALLY_FILLED]: 'Partly filled',
};

/**
 * One order of the member on a single line: what it buys or sells and at what price, how far it has been filled, and
 * what can be done with it.
 */
const OrderRow: SFC<OrderRowProps> = ({className, hideCurrency = false, onCancelClick, onTradesClick, order}) => {
  const {asset_pair, created_date, filled_quantity, price, quantity, status} = order;
  const {primary_currency, secondary_currency} = asset_pair;
  const isBuying = isBuyOrder(order);
  const isOpen = isOpenOrder(order);
  const summary = `${isBuying ? 'buy' : 'sell'} ${quantity.toLocaleString()} ${primary_currency.ticker}`;

  const renderMeta = () => {
    const parts: string[] = [
      status === ExchangeOrderStatus.FILLED
        ? 'All filled'
        : `${filled_quantity.toLocaleString()} of ${quantity.toLocaleString()} filled`,
    ];

    if (isOpen) parts.push(`${getSetAside(order)} set aside`);

    return (
      <S.Meta>
        {parts.join(' · ')} ·{' '}
        <time dateTime={new Date(created_date).toISOString()} title={longDate(created_date)}>
          {new Date(created_date).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'})}
        </time>
      </S.Meta>
    );
  };

  const renderTitle = () => {
    const text = (
      <>
        <S.Side $isBuying={isBuying}>{isBuying ? 'Buy' : 'Sell'}</S.Side> {quantity.toLocaleString()}{' '}
        {primary_currency.ticker}
      </>
    );

    return (
      <S.Title>
        {hideCurrency ? text : <Link to={`/currencies/${primary_currency.id}`}>{text}</Link>}
        {/* A sale trades at exactly its price. A purchase pays what the sellers ask, which can be less */}
        <S.Price>
          {' '}
          {isBuying ? 'at up to' : 'at'} {price.toLocaleString()} {secondary_currency.ticker} each
        </S.Price>
      </S.Title>
    );
  };

  return (
    <S.Container className={className}>
      {!hideCurrency && <CurrencyLogo logo={primary_currency.logo} width="36px" />}
      <S.Body>
        {renderTitle()}
        {renderMeta()}
      </S.Body>
      <S.Status $status={status}>{STATUS_LABELS[status] || 'Unknown'}</S.Status>
      <S.Actions>
        {onTradesClick && filled_quantity > 0 && (
          <S.Action aria-label={`Trades of the order to ${summary}`} onClick={() => onTradesClick(order)} type="button">
            Trades
          </S.Action>
        )}
        {onCancelClick && isOpen && (
          <S.Action
            $isDanger
            aria-label={`Cancel the order to ${summary}`}
            onClick={() => onCancelClick(order)}
            type="button"
          >
            Cancel
          </S.Action>
        )}
      </S.Actions>
    </S.Container>
  );
};

export default OrderRow;
