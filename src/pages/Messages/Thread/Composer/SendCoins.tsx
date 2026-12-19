import {useEffect, useId, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';

import Button, {ButtonColor} from 'components/Button';
import {ModalFooter} from 'components/Modal';
import {getAllUserWallets} from 'dispatchers/wallets';
import {getManager, getWallets} from 'selectors/state';
import {AppDispatch, SFC} from 'types';
import {DirectMessageTransfer} from 'types/directMessages';
import {MESSAGE_MAX_LENGTH} from 'utils/directMessages';

import * as S from './Styles';

interface SendCoinsProps {
  close(): void;
  draft: string;
  onSend(note: string, transfer: DirectMessageTransfer): void;
  username: string;
}

const getAmountError = (value: string, balance: number) => {
  if (!value) return '';
  const amount = Number(value);
  if (!/^\d+$/.test(value) || amount < 1) return 'Enter a positive whole number.';
  if (!Number.isSafeInteger(amount)) return 'Amount is too large.';
  if (amount > balance) return 'Insufficient funds.';
  return '';
};

const SendCoins: SFC<SendCoinsProps> = ({close, draft, onSend, username}) => {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState(draft);
  const [status, setStatus] = useState<'failed' | 'loaded' | 'loading'>('loading');
  const activeWalletId = useSelector(getManager).activeWallet?.id;
  const [walletId, setWalletId] = useState(activeWalletId);
  const dispatch = useDispatch<AppDispatch>();
  const errorId = useId();
  const wallets = useSelector(getWallets);
  const wallet = walletId ? wallets[walletId] : undefined;
  const error = getAmountError(amount, wallet?.balance ?? 0);
  const canSend = !!wallet && !!amount && !error && status === 'loaded';

  // Choose once on opening. Live balance updates must never switch the currency being sent.
  useEffect(() => {
    let cancelled = false;
    dispatch(getAllUserWallets())
      .then((results) => {
        if (cancelled) return;
        const funded = results.filter((item) => item.balance > 0);
        setWalletId((current) => (funded.some((item) => item.id === current) ? current : funded[0]?.id));
        setStatus('loaded');
      })
      .catch(() => {
        if (!cancelled) setStatus('failed');
      });
    return () => {
      cancelled = true;
    };
  }, [dispatch]);

  const handleSend = () => {
    if (!canSend || !wallet) return;
    const {id, logo, ticker} = wallet.currency;
    onSend(note.trim(), {amount: Number(amount), currency: {id, logo, ticker}});
  };

  const renderBody = () => {
    if (status === 'loading') return <div role="status">Loading wallets…</div>;
    if (status === 'failed') return <div role="alert">Could not load your wallets. Please try again.</div>;
    if (!wallet) return <div role="status">You need a wallet with a positive balance to send coins.</div>;

    return (
      <>
        <S.Field>
          Wallet
          <select onChange={(event) => setWalletId(Number(event.target.value))} value={wallet.id}>
            {Object.values(wallets).map(({balance, currency, id}) => (
              <option disabled={!balance} key={id} value={id}>
                {currency.ticker} · {balance.toLocaleString()} available
              </option>
            ))}
          </select>
        </S.Field>
        <S.Field>
          Amount
          <input
            aria-describedby={error ? errorId : undefined}
            aria-invalid={!!error}
            autoComplete="off"
            inputMode="numeric"
            onChange={(event) => setAmount(event.target.value)}
            placeholder="0"
            type="text"
            value={amount}
          />
          {error ? (
            <S.Error id={errorId} role="alert">
              {error}
            </S.Error>
          ) : null}
        </S.Field>
        <S.Field>
          Message (optional)
          <textarea
            maxLength={MESSAGE_MAX_LENGTH}
            onChange={(event) => setNote(event.target.value)}
            rows={2}
            value={note}
          />
        </S.Field>
        <S.Summary aria-live="polite">
          {canSend
            ? `Send ${Number(amount).toLocaleString()} ${wallet.currency.ticker} to @${username}?`
            : `Private transfer to @${username}`}
        </S.Summary>
      </>
    );
  };

  return (
    <S.Modal className="ph-no-capture" close={close} header="Send coins">
      <S.Body data-private="">{renderBody()}</S.Body>
      <ModalFooter>
        <Button color={ButtonColor.secondary} onClick={close} text="Cancel" />
        <Button analyticsName="send_dm_coins" disabled={!canSend} onClick={handleSend} text="Send coins" />
      </ModalFooter>
    </S.Modal>
  );
};

export default SendCoins;
