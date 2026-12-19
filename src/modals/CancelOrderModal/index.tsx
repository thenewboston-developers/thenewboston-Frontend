import {useState} from 'react';

import {updateExchangeOrder} from 'api/exchangeOrders';
import {ExchangeOrderStatus, ToastType} from 'enums';
import ConfirmationModal from 'modals/ConfirmationModal';
import {ExchangeOrder, SFC} from 'types';
import {getSetAside, isBuyOrder} from 'utils/exchangeOrders';
import {extractErrorMessage} from 'utils/forms';
import {displayToast} from 'utils/toasts';

export interface CancelOrderModalProps {
  close(): void;
  onCancelled(order: ExchangeOrder): void;
  order: ExchangeOrder;
}

/**
 * Asks before an open order is cancelled, and says what comes back to the wallet.
 */
const CancelOrderModal: SFC<CancelOrderModalProps> = ({className, close, onCancelled, order}) => {
  const [isCancelling, setIsCancelling] = useState(false);
  const {ticker} = order.asset_pair.primary_currency;

  const handleConfirm = async () => {
    if (isCancelling) return;
    setIsCancelling(true);

    try {
      const cancelled = await updateExchangeOrder(order.id, {status: ExchangeOrderStatus.CANCELLED});
      displayToast('Order cancelled', ToastType.SUCCESS);
      onCancelled(cancelled);
      close();
    } catch (error: any) {
      const data = error?.response?.data;
      const message = extractErrorMessage(data?.status ?? data?.non_field_errors ?? data?.detail ?? data);
      displayToast(message || 'The order could not be cancelled', ToastType.ERROR);
      setIsCancelling(false);
    }
  };

  return (
    <ConfirmationModal
      cancelText="Keep order"
      className={className}
      close={close}
      confirmText="Cancel order"
      header={`Cancel your order to ${isBuyOrder(order) ? 'buy' : 'sell'} ${ticker}?`}
      message={`The ${getSetAside(
        order,
      )} set aside for it go back to your wallet. What was already traded stays traded.`}
      onConfirm={handleConfirm}
    />
  );
};

export default CancelOrderModal;
