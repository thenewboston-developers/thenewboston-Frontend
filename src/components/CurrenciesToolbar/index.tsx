import {mdiPlus} from '@mdi/js';
import MdiIcon from '@mdi/react';

import ToolbarMenuLink from 'components/ToolbarMenuLink';
import {useIsAuthenticated, useRequireAuthentication, useToggle} from 'hooks';
import CurrencyModal from 'modals/CurrencyModal';
import {SFC} from 'types';

import * as S from './Styles';

const CREATE_CURRENCY_TEXT = 'Create Currency';

/**
 * The one bar above everything that has to do with currencies: finding them, what the member holds of them, and the
 * orders the member has open. Buying and selling needs no place of its own, it happens on the page of each currency.
 */
const CurrenciesToolbar: SFC = ({className}) => {
  const [currencyModalIsOpen, toggleCurrencyModal] = useToggle(false);
  const isAuthenticated = useIsAuthenticated();
  const requireAuthentication = useRequireAuthentication();

  const handleCreateCurrencyClick = () => {
    if (!requireAuthentication('create your own currency')) return;
    toggleCurrencyModal();
  };

  return (
    <>
      <S.Container className={className}>
        <S.MenuItems aria-label="Currencies and wallet">
          <ToolbarMenuLink text="Currencies" to="/currencies/home" />
          {isAuthenticated && <ToolbarMenuLink text="Wallet" to="/wallets/home" />}
          {isAuthenticated && <ToolbarMenuLink text="Orders" to="/wallets/orders" />}
          <ToolbarMenuLink text="Guide" to="/currencies/learn-more" />
        </S.MenuItems>
        <S.Button onClick={handleCreateCurrencyClick} text={CREATE_CURRENCY_TEXT} />
        {/* Four links leave no room for the words of the button on a phone */}
        <S.CompactButton aria-label={CREATE_CURRENCY_TEXT} onClick={handleCreateCurrencyClick} type="button">
          <MdiIcon aria-hidden="true" path={mdiPlus} size="20px" />
        </S.CompactButton>
      </S.Container>
      {currencyModalIsOpen ? <CurrencyModal close={toggleCurrencyModal} /> : null}
    </>
  );
};

export default CurrenciesToolbar;
