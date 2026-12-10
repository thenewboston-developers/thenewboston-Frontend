import {useId} from 'react';
import {ChevronsUp, CircleCheck, Crown, Layers, TriangleAlert} from 'lucide-react';

import {Tribe, TribesAction, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count} from '../common';
import {UpgradeGains, UpgradeLadder} from '../components/Upgrade';
import * as U from '../components/Upgrade/Styles';
import useBlockerTracking from '../useBlockerTracking';
import {listWords} from '../World/Build';

import {costStore, costText, PackLevel, packLevelText, packOffer, pluralName} from './model';
import * as S from './Styles';

// The next level of the player's pack, offered under it: the room it adds, from now to then, beside a ladder of every
// level, and the button that buys it at once. The whole price is paid from one place: the pack when it holds enough,
// otherwise the country's storage. The line under the button says where the price comes from, or what the player has
// toward it, with the way to craft what is missing. It keeps room for two lines, so nothing under it moves as it
// changes. A pack at the top level says so, and while play is closed only its level is said.
const PackUpgrade = ({
  act,
  busy,
  closed,
  onCraft,
  pack,
  screen,
  state,
  tribe,
}: {
  act: TribesAction;
  busy: boolean;
  closed: string | null;
  // Opens the Work tab on crafting a good, as the leather a pack is paid in
  onCraft?: (item: string) => void;
  pack: PackLevel;
  screen: 'inventory' | 'world';
  state: TribesState;
  tribe?: Tribe;
}) => {
  const costId = useId();
  const headingId = useId();
  const noteId = useId();
  const next = pack.level + 1;
  const top = pack.level >= pack.max;
  const offer = packOffer(state, tribe, pack);
  const capacity = state.viewer?.storage.capacity ?? 0;
  // What a level-one pack holds: the room every level after it adds is known, so the first is what is left
  const first = capacity - pack.each * (pack.level - 1);
  const ladder = Array.from({length: pack.max}, (_, index) => first + pack.each * index);
  const craftable = pack.cost.find(([item]) => state.catalog.recipes[item])?.[0];
  const ladderLabel = `Level ${pack.level} of ${pack.max}. Spaces at each level: ${listWords(ladder.map(count))}.`;

  const trackRemedy = useBlockerTracking({
    action: 'upgrade_pack',
    conditions: {insufficient_materials: !offer.source},
    screen,
    scope: `${state.viewer?.id}:${pack.level}`,
    tournamentId: state.tournament.id,
    visible: !top && !closed,
  });

  const handleCraft = () => {
    if (!craftable) return;
    trackRemedy('insufficient_materials', 'craft_materials');
    onCraft?.(craftable);
  };

  // The level is named so that a second press, or a page that is a level behind, never buys the level after it
  const handleUpgrade = () => {
    if (offer.source) act('upgrade_pack', {level: next, source: offer.source});
  };

  if (top)
    return (
      <U.PackOffer $top aria-labelledby={headingId}>
        <U.OfferHead>
          <U.OfferTitle>
            <U.OfferEyebrow $dark $tone="top">
              <U.OfferBadge $tone="top">
                <Crown aria-hidden size={13} />
              </U.OfferBadge>
              Top level
            </U.OfferEyebrow>
            <U.PackHeadline id={headingId}>As big as a pack gets</U.PackHeadline>
            <U.PackLead>
              Level {count(pack.level)} of {count(pack.max)}, with room for {count(capacity)}.
            </U.PackLead>
          </U.OfferTitle>
          <UpgradeLadder dark label={ladderLabel} level={pack.level} max={pack.max} values={ladder} />
        </U.OfferHead>
      </U.PackOffer>
    );

  // Nothing can be bought while play is closed, so only the level is said
  if (closed)
    return (
      <S.PlaceLevel>
        <Layers aria-hidden size={14} />
        <span>{packLevelText(pack)}</span>
      </S.PlaceLevel>
    );

  return (
    <U.PackOffer aria-labelledby={headingId}>
      <U.OfferHead>
        <U.OfferTitle>
          <U.OfferEyebrow $dark $tone="offer">
            <U.OfferBadge $tone="offer">
              <ChevronsUp aria-hidden size={14} />
            </U.OfferBadge>
            Upgrade to level {count(next)}
          </U.OfferEyebrow>
          <U.PackHeadline id={headingId}>Room for {count(pack.each)} more goods</U.PackHeadline>
          <U.PackLead>Yours in every country, and ready the moment you pay.</U.PackLead>
        </U.OfferTitle>
        <UpgradeLadder dark label={ladderLabel} level={pack.level} max={pack.max} values={ladder} />
      </U.OfferHead>
      <UpgradeGains
        dark
        gains={[{delta: 'percent', kind: 'space', label: 'Spaces', next: capacity + pack.each, now: capacity}]}
      />
      <U.PackFoot>
        <S.Button
          $size="small"
          $variant="accent"
          aria-describedby={`${costId} ${noteId}`}
          disabled={busy || !offer.source}
          onClick={handleUpgrade}
          type="button"
        >
          <ChevronsUp aria-hidden size={14} />
          Upgrade to level {count(next)}
        </S.Button>
        <U.Costs id={costId}>
          {pack.cost.map(([item, amount]) => (
            <U.Chip $short={!offer.source} key={item}>
              <ItemIcon item={item} size={18} />
              {costText([[item, amount]])}
            </U.Chip>
          ))}
        </U.Costs>
      </U.PackFoot>
      <U.Note $dark $problem={!offer.source}>
        {offer.source ? <CircleCheck aria-hidden size={15} /> : <TriangleAlert aria-hidden size={15} />}
        <span id={noteId}>
          {offer.source
            ? `Paid from ${offer.source === 'personal' ? 'your pack' : `the ${costStore(state.catalog, pack.cost)}`}.`
            : offer.blocked}
        </span>
        {!offer.source && craftable && onCraft && (
          <U.NoteActions>
            <S.Button $secondary $size="small" onClick={handleCraft} type="button">
              Craft {pluralName(state.catalog, craftable)}
            </S.Button>
          </U.NoteActions>
        )}
      </U.Note>
    </U.PackOffer>
  );
};

export default PackUpgrade;
