import {useState} from 'react';
import {Check} from 'lucide-react';

import {buyComet, flyComet} from 'api/cometline';
import {useRequireAuthentication} from 'hooks';
import {CometId, CometlineHangar, CometlineToday} from 'types/cometline';

import {Heading, PrimaryButton, QuietButton} from '../Styles';
import {COMETS} from '../theme';

import * as S from './Styles';

interface HangarProps {
  isAuthenticated: boolean;
  onChange(hangar: CometlineHangar): void;
  today: CometlineToday | null;
}

const NOTE = 'New comets change how you look, not how you fly. What you pay refills the fund behind the coins.';

const getMessage = (error: any): string => {
  const data = error?.response?.data;
  const detail = Array.isArray(data) ? data[0] : data?.detail;
  return typeof detail === 'string' ? detail : 'That did not work. Check your connection and try again.';
};

const Hangar = ({isAuthenticated, onChange, today}: HangarProps) => {
  const [busy, setBusy] = useState<CometId | null>(null);
  const [chosen, setChosen] = useState<CometId | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const requireAuthentication = useRequireAuthentication();
  if (!today) return null;

  const {comets, flying} = today.hangar;
  const offer = comets.find(({id}) => id === chosen);

  const send = async (id: CometId, request: Promise<CometlineHangar>) => {
    setBusy(id);
    setProblem(null);
    try {
      onChange(await request);
      setChosen(null);
    } catch (error) {
      setProblem(getMessage(error));
    } finally {
      setBusy(null);
    }
  };

  const handlePick = ({id, owned}: CometlineHangar['comets'][number]) => {
    if (busy) return;
    setProblem(null);
    if (id === flying) {
      setChosen(null);
    } else if (!owned) {
      setChosen(id);
    } else if (isAuthenticated) {
      setChosen(null);
      send(id, flyComet(id));
    }
  };

  const handleBuy = () => {
    if (offer && requireAuthentication('buy a comet')) send(offer.id, buyComet(offer.id, offer.price));
  };

  const renderDetails = () => {
    if (problem) return <S.Problem role="alert">{problem}</S.Problem>;
    if (!offer) return <S.Note>{NOTE}</S.Note>;
    return (
      <S.Offer>
        <S.Note>
          Buy <strong>{offer.name}</strong> for {offer.price.toLocaleString()} TNB?
        </S.Note>
        <S.OfferActions>
          <PrimaryButton disabled={!!busy} onClick={handleBuy} type="button">
            {busy ? 'Buying' : 'Buy'}
          </PrimaryButton>
          <QuietButton disabled={!!busy} onClick={() => setChosen(null)} type="button">
            Cancel
          </QuietButton>
        </S.OfferActions>
      </S.Offer>
    );
  };

  return (
    <S.Card aria-labelledby="cometline-hangar">
      <Heading id="cometline-hangar">Your comet</Heading>
      <S.Grid>
        {comets.map((comet) => {
          const {colors, core} = COMETS[comet.id] ?? COMETS.first_light;
          let status = `${comet.price.toLocaleString()} TNB`;
          if (comet.owned) status = comet.id === flying ? 'Flying' : 'Owned';
          return (
            <S.Comet
              $on={comet.id === (chosen ?? flying)}
              aria-pressed={comet.id === flying}
              disabled={!!busy}
              key={comet.id}
              onClick={() => handlePick(comet)}
              type="button"
            >
              <S.Tail
                aria-hidden="true"
                style={{background: `linear-gradient(90deg, transparent, ${[...colors].reverse().join(', ')})`}}
              >
                <S.Core style={{background: core, boxShadow: `0 0 12px 3px ${colors[1]}`}} />
              </S.Tail>
              <S.Name>{comet.name}</S.Name>
              <S.Status>
                {comet.id === flying && <Check aria-hidden="true" size={12} strokeWidth={3} />}
                {status}
              </S.Status>
            </S.Comet>
          );
        })}
      </S.Grid>
      <S.Details>{renderDetails()}</S.Details>
    </S.Card>
  );
};

export default Hangar;
