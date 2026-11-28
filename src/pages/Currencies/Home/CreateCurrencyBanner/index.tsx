import {mdiPlus} from '@mdi/js';
import MdiIcon from '@mdi/react';

import BannerArt from 'components/BannerArt';
import {BannerArtVariant} from 'enums';
import {SFC} from 'types';
import {analyticsTarget} from 'utils/analyticsAttributes';

import * as S from './Styles';

export interface CreateCurrencyBannerProps {
  onCreateClick(): void;
}

const CreateCurrencyBanner: SFC<CreateCurrencyBannerProps> = ({className, onCreateClick}) => {
  return (
    <S.Container aria-labelledby="create-currency-title" className={className}>
      <BannerArt variant={BannerArtVariant.ribbon} />
      <S.Copy>
        <S.Eyebrow>Your turn</S.Eyebrow>
        <S.Title id="create-currency-title">Launch a currency of your own.</S.Title>
        <S.Description>All it takes is a ticker, a logo, and a minute.</S.Description>
      </S.Copy>
      <S.Button {...analyticsTarget('Create currency banner')} onClick={onCreateClick} type="button">
        <MdiIcon aria-hidden="true" path={mdiPlus} size="18px" />
        Create currency
      </S.Button>
    </S.Container>
  );
};

export default CreateCurrencyBanner;
