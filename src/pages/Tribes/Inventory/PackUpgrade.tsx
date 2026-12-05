import {useId} from 'react';
import {ChevronsUp, Layers} from 'lucide-react';

import {Tribe, TribesAction, TribesState} from 'types/tribes';

import {count} from '../common';

import {costStore, costText, PackLevel, packLevelText, packOffer} from './model';
import * as S from './Styles';

// The level of the player's pack, and the button that makes it one level bigger. The whole price is paid at once from
// one place: the pack when it holds enough, otherwise the country's storage. The line beside the button says what the
// next level holds, what it costs and where that comes from, or what the player has toward it. It keeps room for two
// lines, so nothing under it moves as the line changes.
const PackUpgrade = ({
  act,
  busy,
  closed,
  pack,
  state,
  tribe,
}: {
  act: TribesAction;
  busy: boolean;
  closed: string | null;
  pack: PackLevel;
  state: TribesState;
  tribe?: Tribe;
}) => {
  const id = useId();
  const next = pack.level + 1;
  const offer = packOffer(state, tribe, pack);

  // The level is named so that a second press, or a page that is a level behind, never buys the level after it
  const handleUpgrade = () => {
    if (offer.source) act('upgrade_pack', {level: next, source: offer.source});
  };

  return (
    <>
      <S.PlaceLevel>
        <Layers aria-hidden size={14} />
        <span>{packLevelText(pack)}</span>
      </S.PlaceLevel>
      {!closed && pack.level < pack.max && (
        <S.Collect>
          <S.Button
            $secondary
            $size="small"
            aria-describedby={id}
            disabled={busy || !offer.source}
            onClick={handleUpgrade}
            type="button"
          >
            <ChevronsUp aria-hidden size={14} />
            Upgrade to level {count(next)}
          </S.Button>
          <S.CollectNote id={id}>
            Holds {count((state.viewer?.storage.capacity ?? 0) + pack.each)} after. Costs {costText(pack.cost)}
            {offer.source
              ? ` from ${offer.source === 'personal' ? 'your pack' : `the ${costStore(state.catalog, pack.cost)}`}.`
              : `. ${offer.blocked}`}
          </S.CollectNote>
        </S.Collect>
      )}
    </>
  );
};

export default PackUpgrade;
