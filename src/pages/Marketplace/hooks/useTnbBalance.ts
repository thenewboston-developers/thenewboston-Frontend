import {useEffect} from 'react';
import {useDispatch, useSelector} from 'react-redux';

import {DEFAULT_CURRENCY_TICKER} from 'constants/general';
import {getAllUserWallets} from 'dispatchers/wallets';
import {useIsAuthenticated} from 'hooks';
import {getSelf, getWallets} from 'selectors/state';
import {AppDispatch} from 'types';

/**
 * The TNB balance of the signed-in member, which funds the bounties they publish. Null until the wallets load, and 0
 * when the member has no TNB wallet.
 */
const useTnbBalance = (): {balance: number | null; refreshBalance(): void} => {
  const dispatch = useDispatch<AppDispatch>();
  const isAuthenticated = useIsAuthenticated();
  const self = useSelector(getSelf);
  const wallets = useSelector(getWallets);
  const walletList = Object.values(wallets);
  const tnbWallet = walletList.find(
    (wallet) => wallet.currency.ticker === DEFAULT_CURRENCY_TICKER && wallet.owner === self.id,
  );
  const hasLoaded = walletList.length > 0;

  const refreshBalance = () => {
    dispatch(getAllUserWallets()).catch(() => undefined);
  };

  useEffect(() => {
    if (isAuthenticated) dispatch(getAllUserWallets()).catch(() => undefined);
  }, [dispatch, isAuthenticated]);

  if (tnbWallet) return {balance: tnbWallet.balance, refreshBalance};
  return {balance: hasLoaded ? 0 : null, refreshBalance};
};

export default useTnbBalance;
