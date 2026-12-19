import {useEffect, useState} from 'react';
import {matchPath, Navigate, useLocation} from 'react-router-dom';

import {getAssetPair} from 'api/assetPairs';

const CURRENCIES_PATH = '/currencies/home';

// The exchange had a page per trading pair. Trading now happens on the page of the currency that the pair sells
const TradeRedirect = ({assetPairId}: {assetPairId: string}) => {
  const [path, setPath] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;

    (async () => {
      try {
        const assetPair = await getAssetPair(assetPairId);
        if (isCurrent) setPath(`/currencies/${assetPair.primary_currency.id}`);
      } catch (error) {
        if (isCurrent) setPath(CURRENCIES_PATH);
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [assetPairId]);

  return path ? <Navigate replace to={path} /> : null;
};

/**
 * Keeps the links to the former exchange working: saved links, old notifications and links in posts all land on the
 * page that took over.
 */
const LegacyExchangeRedirect = () => {
  const {pathname} = useLocation();
  const trade = matchPath('/exchange/trade/:assetPairId', pathname);

  if (trade?.params.assetPairId) return <TradeRedirect assetPairId={trade.params.assetPairId} />;
  if (matchPath('/exchange/orders', pathname)) return <Navigate replace to="/wallets/orders" />;
  if (matchPath('/exchange/learn-more', pathname)) return <Navigate replace to="/currencies/learn-more" />;
  return <Navigate replace to={CURRENCIES_PATH} />;
};

export default LegacyExchangeRedirect;
