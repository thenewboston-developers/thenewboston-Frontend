import {Building2, Factory, MapPin} from 'lucide-react';

import {Tribe, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, ITEM_NOTES, label} from '../common';

import {Good, goodsName, itemFacts, listText, pluralName} from './model';
import * as S from './Styles';

const possessive = (name: string) => (name.endsWith('s') ? `${name}'` : `${name}'s`);

// What a good is and what it is good for, in a sentence or two
const about = (state: TribesState, good: Good) => {
  const lines = ITEM_NOTES[good.item] ? [ITEM_NOTES[good.item]] : [];
  const facts = itemFacts(state.catalog, good.item);
  if (good.kind === 'meal')
    lines.push(
      `Citizens eat ${state.catalog.food_per_member_day} meals each a day, and only from the food store. Meals in a ` +
        'pack feed no one. With none in the food store, gathering anything but wheat and fish slows to half speed.',
    );
  if (good.kind === 'food') {
    const meals = listText(facts.makes.map((entry) => pluralName(state.catalog, entry.item)));
    lines.push(`Citizens cannot eat it raw. Make it into ${meals} first.`);
  }
  if (good.kind === 'tool')
    lines.push('A tool in the warehouse helps no one until a citizen takes it into their pack.');
  return lines;
};

// Where a good comes from, what it goes into, and how many of it are held out of reach in sell listings or set aside
// for work
const About = ({good, state, tribe}: {good: Good; state: TribesState; tribe?: Tribe}) => {
  const facts = itemFacts(state.catalog, good.item);
  const held = [
    good.packListed > 0 && `${count(good.packListed)} in your sell listings`,
    good.countryListed > 0 && tribe && `${count(good.countryListed)} in ${possessive(tribe.name)} sell listings`,
    good.packReserved > 0 && `${count(good.packReserved)} set aside for your work`,
    good.countryReserved > 0 && tribe && `${count(good.countryReserved)} set aside for ${possessive(tribe.name)} work`,
  ].filter(Boolean) as string[];
  const lines = about(state, good);
  const outside = [
    held.length > 0 && `Also ${listText(held)}.`,
    good.packListed + good.countryListed > 0 &&
      'Listed goods still take space and cannot move until they sell or the listing is cancelled in the Marketplace.',
    good.packReserved + good.countryReserved > 0 &&
      'Goods set aside for work still take space. The work uses them up as it runs, and cancelling it returns what ' +
        'is left.',
  ]
    .filter(Boolean)
    .join(' ');
  const uses = facts.makes.length > 0 || facts.buildings.amount > 0 || facts.arms.length > 0;

  return (
    <S.About>
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {(facts.madeFrom || facts.gatheredOn.length > 0 || facts.producedBy.length > 0) && (
        <S.Facts>
          <b>{facts.madeFrom ? 'Each takes' : 'Comes from'}</b>
          {facts.madeFrom ? (
            <>
              {facts.madeFrom.inputs.map(([input, amount]) => (
                <S.Fact key={input}>
                  <ItemIcon item={input} size={18} />
                  {goodsName(input, amount)}
                </S.Fact>
              ))}
              {facts.madeFrom.facility && (
                <S.Fact>
                  <ItemIcon item={facts.madeFrom.facility} size={18} />
                  At a {label(facts.madeFrom.facility).toLowerCase()}
                </S.Fact>
              )}
            </>
          ) : (
            <>
              {facts.gatheredOn.map((terrain) => (
                <S.Fact key={terrain}>
                  <MapPin aria-hidden size={13} />
                  {label(terrain)} land
                </S.Fact>
              ))}
              {facts.producedBy.map((building) => (
                <S.Fact key={building}>
                  <Factory aria-hidden size={13} />
                  {label(building)}
                </S.Fact>
              ))}
            </>
          )}
        </S.Facts>
      )}
      {uses && (
        <S.Facts>
          <b>Used for</b>
          {facts.makes.map((entry) => (
            <S.Fact key={entry.item}>
              <ItemIcon item={entry.item} size={18} />
              {label(entry.item)} ({entry.amount} each)
            </S.Fact>
          ))}
          {facts.buildings.amount > 0 && (
            <S.Fact>
              <Building2 aria-hidden size={13} />
              {facts.buildings.every ? 'Every building' : 'Buildings'} ({facts.buildings.amount} each)
            </S.Fact>
          )}
          {facts.arms.map((weapon) => (
            <S.Fact key={weapon}>
              <ItemIcon item={weapon} size={18} />
              {label(weapon)} ({state.catalog.recipes[weapon]?.inputs[good.item] ?? 0} each)
            </S.Fact>
          ))}
        </S.Facts>
      )}
      {outside && <p>{outside}</p>}
    </S.About>
  );
};

export default About;
