import {useRef, useState} from 'react';

import {DEFAULT_CURRENCY_TICKER} from 'constants/general';
import {ExchangeOrder, SFC} from 'types';
import {longDate} from 'utils/dates';

import * as S from './Styles';
import Tooltip from './Tooltip';

export interface OrderBookProps {
  // The offers to buy, highest price first
  buyOrders: ExchangeOrder[];
  hasFailed: boolean;
  isLoading: boolean;
  // The offers to sell, lowest price first
  sellOrders: ExchangeOrder[];
  ticker: string;
}

/**
 * Every open offer for the currency, for members who want to see more than the best price.
 */
const OrderBook: SFC<OrderBookProps> = ({buyOrders, className, hasFailed, isLoading, sellOrders, ticker}) => {
  const [hoveredOrder, setHoveredOrder] = useState<ExchangeOrder | null>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const spread = (() => {
    if (buyOrders.length === 0 || sellOrders.length === 0) return 0;

    const highestBuy = buyOrders[0]?.price || 0;
    const lowestSell = sellOrders[0]?.price || 0;
    return lowestSell > 0 && highestBuy > 0 ? lowestSell - highestBuy : 0;
  })();

  const renderContent = () => {
    if (hasFailed) return <S.EmptyState role="alert">The offers could not be loaded.</S.EmptyState>;

    if (isLoading) return <S.EmptyState>Loading the offers…</S.EmptyState>;

    if (buyOrders.length === 0 && sellOrders.length === 0) {
      return <S.EmptyState>Nobody is offering to buy or sell {ticker} right now.</S.EmptyState>;
    }

    return (
      <>
        <S.OrderBookContainer>
          {renderOrderSection(buyOrders, 'buy')}
          {renderOrderSection(sellOrders, 'sell')}
        </S.OrderBookContainer>

        {spread > 0 && (
          <S.Spread>
            <S.SpreadLabel>Spread</S.SpreadLabel>
            <S.SpreadValue>
              {spread.toLocaleString()} {DEFAULT_CURRENCY_TICKER}
            </S.SpreadValue>
          </S.Spread>
        )}
      </>
    );
  };

  const renderOrderSection = (sectionOrders: ExchangeOrder[], type: 'buy' | 'sell') => {
    return (
      <S.OrderSection $type={type}>
        <S.SectionHeader>
          <S.SectionTitle $type={type}>{type === 'buy' ? 'Offers to buy' : 'Offers to sell'}</S.SectionTitle>
          <S.OrderCount>{sectionOrders.length}</S.OrderCount>
        </S.SectionHeader>

        <S.ColumnHeaders>
          <S.ColumnHeader>Amount ({ticker})</S.ColumnHeader>
          <S.ColumnHeader>Price ({DEFAULT_CURRENCY_TICKER})</S.ColumnHeader>
          <S.ColumnHeader>Total ({DEFAULT_CURRENCY_TICKER})</S.ColumnHeader>
        </S.ColumnHeaders>

        <S.OrderList>
          {!sectionOrders.length && (
            <S.EmptySide>{type === 'buy' ? 'Nobody is offering to buy.' : 'Nobody is selling.'}</S.EmptySide>
          )}
          {sectionOrders.map((order) => {
            const remaining = order.quantity - order.filled_quantity;
            const total = remaining * order.price;
            const [date, time] = longDate(order.created_date).split('at');

            return (
              <S.OrderRow
                key={order.id}
                onMouseEnter={() => {
                  if (hoverTimeoutRef.current) {
                    clearTimeout(hoverTimeoutRef.current);
                  }
                  hoverTimeoutRef.current = setTimeout(() => {
                    setHoveredOrder(order);
                  }, 500);
                }}
                onMouseLeave={() => {
                  if (hoverTimeoutRef.current) {
                    clearTimeout(hoverTimeoutRef.current);
                    hoverTimeoutRef.current = null;
                  }
                  setHoveredOrder(null);
                }}
              >
                <S.OrderQuantity>{remaining.toLocaleString()}</S.OrderQuantity>
                <S.OrderPrice $type={type}>{order.price.toLocaleString()}</S.OrderPrice>
                <S.OrderTotal>{total.toLocaleString(undefined, {maximumFractionDigits: 2})}</S.OrderTotal>

                {hoveredOrder?.id === order.id && (
                  <Tooltip date={date} order={order} ticker={ticker} time={time} type={type} />
                )}
              </S.OrderRow>
            );
          })}
        </S.OrderList>
      </S.OrderSection>
    );
  };

  return (
    <S.Box className={className}>
      <S.Header>
        <S.Heading>Order book</S.Heading>
        <S.Description>
          Every open offer for {ticker}. The lowest selling price and the highest buying price come first.
        </S.Description>
      </S.Header>
      {renderContent()}
    </S.Box>
  );
};

export default OrderBook;
