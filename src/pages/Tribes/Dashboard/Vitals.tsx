import {ReactNode, useId} from 'react';
import {ArrowRight, Swords} from 'lucide-react';

import {Tribe, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, label, plural} from '../common';
import AnimatedNumber from '../components/AnimatedNumber';
import Progress from '../components/Progress';
import {daysText} from '../Inventory/model';

import {armyVital, housesVital, landVital, mealsVital, Note, Tally} from './model';
import * as S from './Styles';

// More houses than this are drawn as one bar. Up to here every house is its own block.
const HOUSES_DRAWN = 24;
// The kinds pictured before the rest are summed up as "+3"
const LINEUP_SHOWN = 5;

const Lineup = ({empty, entries, name}: {empty: string; entries: Tally[]; name: string}) => {
  const shown = entries.length > LINEUP_SHOWN ? entries.slice(0, LINEUP_SHOWN - 1) : entries;
  const hidden = entries.slice(shown.length);
  if (!entries.length)
    return (
      <S.Lineup aria-label={empty}>
        {[0, 1, 2].map((slot) => (
          <S.LineupItem $empty aria-hidden key={slot} />
        ))}
      </S.Lineup>
    );
  return (
    <S.Lineup aria-label={name}>
      {shown.map(({item, quantity}) => (
        <S.LineupItem key={item} title={`${label(item)} × ${count(quantity)}`}>
          <ItemIcon item={item} size={20} />
          <span className="sr-only">
            {label(item)} × {count(quantity)}
          </span>
          {quantity > 1 && <S.LineupCount aria-hidden>{count(quantity)}</S.LineupCount>}
        </S.LineupItem>
      ))}
      {hidden.length > 0 && (
        <S.LineupItem title={hidden.map(({item, quantity}) => `${label(item)} × ${count(quantity)}`).join(', ')}>
          <span aria-hidden>+{hidden.length}</span>
          <span className="sr-only">and {plural(hidden.length, 'more kind')}</span>
        </S.LineupItem>
      )}
    </S.Lineup>
  );
};

const Vital = ({
  children,
  hue,
  icon,
  name,
  note,
  onOpen,
  section,
  value,
}: {
  children: ReactNode;
  hue: S.Hue;
  icon: string;
  name: string;
  note: Note;
  onOpen?: () => void;
  // The name of the section the card opens, as the navigation spells it
  section: string;
  value: ReactNode;
}) => {
  const id = useId();
  return (
    <S.Vital aria-labelledby={id}>
      <S.VitalHead>
        <S.VitalIcon $hue={hue}>
          <ItemIcon item={icon} size={32} />
        </S.VitalIcon>
        <div>
          <S.VitalLabel id={id}>{name}</S.VitalLabel>
          <S.VitalValue>{value}</S.VitalValue>
        </div>
      </S.VitalHead>
      <S.VitalVisual>{children}</S.VitalVisual>
      <S.VitalFoot>
        <S.VitalNote $signal={note.signal}>{note.text}</S.VitalNote>
        {onOpen && (
          <S.VitalGo aria-label={`Open ${section}`} onClick={onOpen} title={`Open ${section}`} type="button">
            <ArrowRight aria-hidden size={14} strokeWidth={2.4} />
          </S.VitalGo>
        )}
      </S.VitalFoot>
    </S.Vital>
  );
};

// The four things a country lives on: houses for its citizens, meals for them, land to work and arms for the final
// battle
const Vitals = ({
  go,
  now,
  state,
  tribe,
}: {
  go?: (section: string) => void;
  now: number;
  state: TribesState;
  tribe: Tribe;
}) => {
  const army = armyVital(state, tribe);
  const land = landVital(state, tribe);
  const meals = mealsVital(state, tribe, now);
  const homes = housesVital(tribe);
  const open = (section: string) => (go ? () => go(section) : undefined);

  const renderHouses = () => {
    const text = `${count(homes.citizens)} of ${plural(homes.houses, 'house')} taken, ${count(homes.free)} free`;
    if (homes.houses > HOUSES_DRAWN || homes.houses === 0)
      return <Progress color="#a4673a" label={`Houses: ${text}`} max={homes.houses} thick value={homes.citizens} />;
    return (
      <S.Houses
        aria-label="Houses"
        aria-valuemax={homes.houses}
        aria-valuemin={0}
        aria-valuenow={Math.min(homes.citizens, homes.houses)}
        aria-valuetext={text}
        role="meter"
      >
        {Array.from({length: homes.houses}, (_, index) => (
          <S.House $taken={index < homes.citizens} key={index} />
        ))}
      </S.Houses>
    );
  };

  const renderRunway = () => {
    let text = meals.days === null ? 'Nobody to feed' : `Meals last ${daysText(meals.days)}`;
    if (meals.mark !== null) text = `${text}. The final battle is ${daysText(meals.left)} away.`;
    return (
      <S.Runway
        aria-label="Meals"
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={Math.round(meals.fill * 100)}
        aria-valuetext={text}
        role="meter"
        title={text}
      >
        <S.RunwayTrack>
          <S.RunwayFill $signal={meals.note.signal} style={{width: `${meals.fill * 100}%`}} />
        </S.RunwayTrack>
        {meals.mark !== null && (
          <S.RunwayMark aria-hidden style={{left: `clamp(6px, ${meals.mark * 100}%, calc(100% - 6px))`}}>
            <Swords size={11} strokeWidth={2.4} />
          </S.RunwayMark>
        )}
      </S.Runway>
    );
  };

  return (
    <S.Vitals aria-label="Your country at a glance" role="group">
      <Vital
        hue="houses"
        icon="house"
        name="Houses"
        note={homes.note}
        onOpen={open('rosters')}
        section="Countries"
        value={
          <>
            <AnimatedNumber value={homes.citizens} />
            <small>of {count(homes.houses)} taken</small>
          </>
        }
      >
        {renderHouses()}
      </Vital>
      <Vital
        hue="meals"
        icon="bread"
        name="Meals"
        note={meals.note}
        onOpen={open('production')}
        section="Production"
        value={
          <>
            <AnimatedNumber value={meals.stock} />
            <small>in the food store</small>
          </>
        }
      >
        {renderRunway()}
      </Vital>
      <Vital
        hue="land"
        icon="plains"
        name="Land"
        note={land.note}
        onOpen={open('world')}
        section="World"
        value={
          <>
            <AnimatedNumber value={land.plots} />
            <small>{land.plots === 1 ? 'plot' : 'plots'}</small>
          </>
        }
      >
        <Lineup empty="No buildings yet" entries={land.buildings} name="Buildings on your land" />
      </Vital>
      <Vital
        hue="army"
        icon="catapult"
        name="Army"
        note={army.note}
        onOpen={open('military')}
        section="Military"
        value={
          <>
            <AnimatedNumber value={army.weapons} />
            <small>{army.weapons === 1 ? 'weapon' : 'weapons'}</small>
          </>
        }
      >
        <Lineup empty="No weapons or defenses yet" entries={army.lineup} name="Weapons and defenses" />
      </Vital>
    </S.Vitals>
  );
};

export default Vitals;
