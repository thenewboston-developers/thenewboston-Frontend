import {FormEvent, useEffect, useId, useMemo, useState} from 'react';
import {useSelector} from 'react-redux';

import {createExchangeOrder} from 'api/exchangeOrders';
import AuthButtons from 'components/AuthButtons';
import Loader from 'components/Loader';
import {DEFAULT_CURRENCY_TICKER} from 'constants/general';
import {ExchangeOrderSide, ToastType} from 'enums';
import {useIsAuthenticated} from 'hooks';
import {getSelf} from 'selectors/state';
import {ExchangeOrder, SFC} from 'types';
import {extractErrorMessage} from 'utils/forms';
import {displayToast} from 'utils/toasts';

import * as S from './Styles';
import {
  cleanAmount,
  getMaxQuantity,
  getOrderPrice,
  getPriceLevels,
  getTotal,
  getTradeStatus,
  TradeSide,
  TradeStatusParams,
} from './utils';

export interface TradePanelProps {
  assetPairId: number;
  // The offers to buy, highest price first
  buyOrders: ExchangeOrder[];
  // Coins of the currency the member can sell
  coinBalance: number;
  // The offers are still on their way, so nothing can be worked out yet
  isLoading: boolean;
  onOrderPlaced(order: ExchangeOrder): void;
  // The offers to sell, lowest price first
  sellOrders: ExchangeOrder[];
  ticker: string;
  // What the member can pay with
  tnbBalance: number;
}

const TNB = DEFAULT_CURRENCY_TICKER;

const getErrorText = (error: any): string => {
  const data = error?.response?.data;
  if (!data) return 'The order could not be placed. Check your connection and try again.';
  if (typeof data === 'string') return data;

  const first = Array.isArray(data) ? data[0] : (data.non_field_errors ?? data.detail ?? Object.values(data)[0]);
  return extractErrorMessage(first) || 'The order could not be placed.';
};

/**
 * Buying and selling on the page of the currency. The member says how many coins and gets the best price the others
 * offer, with what that comes to before anything is placed. A price of their own is one click away and leaves an order
 * that waits for somebody to accept it.
 */
const TradePanel: SFC<TradePanelProps> = ({
  assetPairId,
  buyOrders,
  className,
  coinBalance,
  isLoading,
  onOrderPlaced,
  sellOrders,
  ticker,
  tnbBalance,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [setsOwnPrice, setSetsOwnPrice] = useState(false);
  const [side, setSide] = useState(TradeSide.BUY);
  const isAuthenticated = useIsAuthenticated();
  const priceId = useId();
  const quantityId = useId();
  const self = useSelector(getSelf);
  const asks = useMemo(() => getPriceLevels(sellOrders), [sellOrders]);
  const bids = useMemo(() => getPriceLevels(buyOrders), [buyOrders]);
  const isBuying = side === TradeSide.BUY;
  // A buyer takes the offers to sell and a seller the offers to buy
  const levels = isBuying ? asks : bids;
  // With nobody on the other side there is no price to take, so the member names one
  const hasOwnPrice = setsOwnPrice || !levels.length;

  const params: TradeStatusParams = {
    coinBalance,
    levels,
    ownPrice: hasOwnPrice ? Number(price) : null,
    quantity: quantity ? Number(quantity) : null,
    side,
    ticker,
    tnbBalance,
  };
  // The most the member can buy or sell here, which one click fills in
  const maxQuantity = getMaxQuantity(params);
  const orderPrice = getOrderPrice(params);
  // The first order of the member's own among the offers this order would reach
  const ownOrder =
    orderPrice && self.id
      ? (isBuying ? sellOrders : buyOrders).find(
          (order) =>
            order.owner === self.id &&
            order.quantity > order.filled_quantity &&
            (isBuying ? order.price <= orderPrice : order.price >= orderPrice),
        )
      : undefined;
  const status = getTradeStatus({...params, ownOrderPrice: ownOrder ? ownOrder.price : null});
  const total = getTotal(params);

  // Another currency starts from an empty form
  useEffect(() => {
    setPrice('');
    setQuantity('');
    setSetsOwnPrice(false);
    setSide(TradeSide.BUY);
  }, [assetPairId]);

  const handleSideClick = (newSide: TradeSide) => {
    if (newSide === side) return;
    setPrice('');
    setQuantity('');
    setSide(newSide);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!status.canSubmit || isSubmitting || isLoading || !orderPrice || !params.quantity) return;

    setIsSubmitting(true);

    try {
      const order = await createExchangeOrder({
        asset_pair: assetPairId,
        price: orderPrice,
        quantity: params.quantity,
        side: isBuying ? ExchangeOrderSide.BUY : ExchangeOrderSide.SELL,
      });

      displayToast(
        `${isBuying ? 'Buy' : 'Sell'} order for ${params.quantity.toLocaleString()} ${ticker} placed`,
        ToastType.SUCCESS,
      );
      setPrice('');
      setQuantity('');
      onOrderPlaced(order);
    } catch (error) {
      displayToast(getErrorText(error), ToastType.ERROR);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderMarket = () => {
    const figures = [
      // Short enough to stay on one line in the column beside the page
      {label: 'Lowest for sale', level: asks[0]},
      {label: 'Highest offer', level: bids[0]},
    ];

    return (
      <S.Market>
        {figures.map(({label, level}) => (
          <S.MarketFigure key={label}>
            <S.MarketLabel>{label}</S.MarketLabel>
            {level ? (
              <S.MarketValue>
                {level.price.toLocaleString()} <S.Unit>{TNB}</S.Unit>
              </S.MarketValue>
            ) : (
              <S.MarketValue $isEmpty>{isLoading ? '…' : 'None'}</S.MarketValue>
            )}
          </S.MarketFigure>
        ))}
      </S.Market>
    );
  };

  const renderPrice = () => {
    if (hasOwnPrice) {
      return (
        <S.Control>
          <S.Input
            autoComplete="off"
            id={priceId}
            inputMode="numeric"
            onChange={(event) => setPrice(cleanAmount(event.target.value))}
            placeholder="0"
            value={price}
          />
          <S.Suffix>{TNB}</S.Suffix>
        </S.Control>
      );
    }

    // An amount that takes more than the cheapest offer is bought at several prices
    const bestPrice = levels.length ? levels[0].price : null;
    const spansPrices = orderPrice !== null && bestPrice !== null && orderPrice !== bestPrice;
    let priceText = '…';
    // Short enough to stay whole next to the price on the narrowest phone
    let note = isBuying ? 'Lowest for sale' : 'Highest offer';

    if (spansPrices) {
      priceText = `${bestPrice.toLocaleString()} to ${orderPrice.toLocaleString()}`;
      note = 'Cheapest first';
    } else if (orderPrice !== null) {
      priceText = orderPrice.toLocaleString();
    }

    return (
      <S.FixedPrice id={priceId}>
        <span>{priceText}</span>
        <S.FixedPriceNote>{note}</S.FixedPriceNote>
        <S.Suffix>{TNB}</S.Suffix>
      </S.FixedPrice>
    );
  };

  const renderForm = () => {
    if (!isAuthenticated) {
      return (
        <S.Guest>
          <S.GuestText>Sign in or create an account to buy or sell {ticker}.</S.GuestText>
          <AuthButtons />
        </S.Guest>
      );
    }

    const balance = isBuying ? `${tnbBalance.toLocaleString()} ${TNB}` : `${coinBalance.toLocaleString()} ${ticker}`;
    const action = isBuying ? 'Buy' : 'Sell';

    return (
      <form noValidate onSubmit={handleSubmit}>
        <S.Sides role="tablist">
          <S.Side
            $isActive={isBuying}
            $side={TradeSide.BUY}
            aria-selected={isBuying}
            onClick={() => handleSideClick(TradeSide.BUY)}
            role="tab"
            type="button"
          >
            Buy
          </S.Side>
          <S.Side
            $isActive={!isBuying}
            $side={TradeSide.SELL}
            aria-selected={!isBuying}
            onClick={() => handleSideClick(TradeSide.SELL)}
            role="tab"
            type="button"
          >
            Sell
          </S.Side>
        </S.Sides>
        <S.Field>
          <S.LabelRow>
            <S.Label htmlFor={quantityId}>How many {ticker}</S.Label>
            {/* Keeps its place when there is nothing to fill in, so the fields do not move */}
            <S.MaxButton
              $isHidden={!maxQuantity}
              disabled={!maxQuantity}
              onClick={() => setQuantity(cleanAmount(String(maxQuantity)))}
              title={isBuying ? `As many ${ticker} as your ${TNB} pays for` : `All the ${ticker} you can sell`}
              type="button"
            >
              Max
            </S.MaxButton>
          </S.LabelRow>
          <S.Control>
            <S.Input
              autoComplete="off"
              id={quantityId}
              inputMode="numeric"
              onChange={(event) => setQuantity(cleanAmount(event.target.value))}
              placeholder="0"
              value={quantity}
            />
            <S.Suffix>{ticker}</S.Suffix>
          </S.Control>
        </S.Field>
        <S.Field>
          <S.LabelRow>
            <S.Label as={hasOwnPrice ? 'label' : 'span'} htmlFor={hasOwnPrice ? priceId : undefined}>
              Price per coin
            </S.Label>
            {/* The switch keeps its place when there is nothing to switch to, so the fields do not move */}
            <S.PriceSwitch
              $isHidden={!levels.length}
              disabled={!levels.length}
              onClick={() => {
                setPrice('');
                setSetsOwnPrice(!setsOwnPrice);
              }}
              type="button"
            >
              {setsOwnPrice ? `Use the ${isBuying ? 'lowest' : 'highest'} price` : 'Set your own price'}
            </S.PriceSwitch>
          </S.LabelRow>
          {renderPrice()}
        </S.Field>
        <S.Summary>
          <S.SummaryRow>
            <span>{isBuying ? 'You pay' : 'You receive'}</span>
            <S.SummaryValue $isEmpty={total === null}>
              {total === null ? '—' : `${total.toLocaleString()} ${TNB}`}
            </S.SummaryValue>
          </S.SummaryRow>
          <S.SummaryRow>
            <span>You have</span>
            <span>{balance}</span>
          </S.SummaryRow>
        </S.Summary>
        {/* Always there and as tall as its longest text, so what it says never moves the button */}
        <S.Status $isError={status.isError} aria-live="polite" role="status">
          {isLoading ? 'Loading the offers…' : status.text}
        </S.Status>
        <S.Submit $side={side} disabled={!status.canSubmit || isSubmitting || isLoading} type="submit">
          {isSubmitting ? <Loader size={12} /> : `${action} ${ticker}`}
        </S.Submit>
      </form>
    );
  };

  return (
    <S.Container aria-label={`Buy or sell ${ticker}`} className={className}>
      <S.Heading>Buy or sell {ticker}</S.Heading>
      {renderMarket()}
      {renderForm()}
    </S.Container>
  );
};

export default TradePanel;
