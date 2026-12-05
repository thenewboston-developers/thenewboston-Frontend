// What another country's town hall shows a visitor: that country's card, with the button that applies to join it

import {useState} from 'react';
import {ArrowRight, Info} from 'lucide-react';

import {Tribe, TribesPanelProps} from 'types/tribes';

import CountryCard from './CountryCard';
import {applyNotice, mayApply} from './membership';
import * as S from './Styles';

const Visit = ({act, busy, country, go, state, tribe}: TribesPanelProps & {country: Tribe}) => {
  const [applying, setApplying] = useState(false);
  const notice = applyNotice(state);

  return (
    <S.Visit>
      <CountryCard
        act={act}
        applying={applying}
        busy={busy}
        canApply={mayApply(state, tribe)}
        country={country}
        from={tribe}
        onSent={() => setApplying(false)}
        onToggle={() => setApplying(!applying)}
        state={state}
      />
      {notice && (
        <S.GroupNote>
          <Info aria-hidden size={14} />
          <span>{notice}</span>
        </S.GroupNote>
      )}
      {go && (
        <div>
          <S.Button $secondary $size="small" onClick={() => go('rosters')} type="button">
            See every country <ArrowRight aria-hidden size={14} />
          </S.Button>
        </div>
      )}
    </S.Visit>
  );
};

export default Visit;
