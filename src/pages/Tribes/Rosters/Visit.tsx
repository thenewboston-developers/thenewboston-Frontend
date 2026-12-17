import {ArrowRight} from 'lucide-react';

import {Tribe, TribesPanelProps} from 'types/tribes';

import CountryCard from './CountryCard';
import * as S from './Styles';

const Visit = ({act, busy, country, go, now, state, tribe}: TribesPanelProps & {country: Tribe}) => (
  <S.Visit>
    <CountryCard act={act} busy={busy} country={country} from={tribe} now={now} state={state} />
    {go && (
      <div>
        <S.Button $secondary $size="small" onClick={() => go('rosters')} type="button">
          See every country <ArrowRight aria-hidden size={14} />
        </S.Button>
      </div>
    )}
  </S.Visit>
);

export default Visit;
