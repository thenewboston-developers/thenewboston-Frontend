import {ReactNode, useId} from 'react';
import {ArrowRight, Swords} from 'lucide-react';

import {Tribe, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, label, plural} from '../common';
import AnimatedNumber from '../components/AnimatedNumber';
import PlayerAvatar from '../components/PlayerAvatar';
import {daysText} from '../Inventory/model';

import {armyVital, citizensVital, landVital, mealsVital, Note, Tally, VitalAction} from './model';
import * as S from './Styles';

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

// One figure, what it means for the country, and a button for the move that follows from it. The button says what it
// does and opens the page where that is done; the card itself is not a link.
const Vital = ({
  action,
  children,
  go,
  hue,
  icon,
  name,
  note,
  value,
}: {
  action: VitalAction;
  children: ReactNode;
  go?: (section: string) => void;
  hue: S.Hue;
  icon: string;
  name: string;
  note: Note;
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
      <S.VitalNote $signal={note.signal}>{note.text}</S.VitalNote>
      {go && (
        <S.VitalAction>
          <S.Button $secondary={!action.primary} $size="small" onClick={() => go(action.section)} type="button">
            {action.text}
            <ArrowRight aria-hidden size={14} />
          </S.Button>
        </S.VitalAction>
      )}
    </S.Vital>
  );
};

// The country's citizens, food, land and army at a glance.
const Vitals = ({
  canPlay,
  go,
  now,
  state,
  tribe,
}: {
  canPlay: boolean;
  go?: (section: string) => void;
  now: number;
  state: TribesState;
  tribe: Tribe;
}) => {
  const army = armyVital(state, tribe, canPlay);
  const land = landVital(state, tribe, canPlay);
  const meals = mealsVital(state, tribe, now, canPlay);
  const population = citizensVital(state, tribe, canPlay);
  const shown = tribe.members.length > LINEUP_SHOWN ? LINEUP_SHOWN - 1 : LINEUP_SHOWN;

  const renderRunway = () => {
    let text = meals.days === null ? 'Nobody to feed' : `Meals last ${daysText(meals.days)}`;
    if (meals.mark !== null) text = `${text}. The tournament ends in ${daysText(meals.left)}.`;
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
        action={population.action}
        go={go}
        hue="citizens"
        icon="house"
        name="Citizens"
        note={{signal: 'plain', text: 'Every citizen can vote in an open election.'}}
        value={<AnimatedNumber value={population.citizens} />}
      >
        <S.Lineup aria-label="Citizens of your country">
          {tribe.members.slice(0, shown).map((member) => (
            <li key={member.id}>
              <PlayerAvatar avatar={member.avatar} name={member.username} size={28} title={member.username} />
            </li>
          ))}
          {population.citizens > shown && <S.LineupItem>+{count(population.citizens - shown)}</S.LineupItem>}
        </S.Lineup>
      </Vital>
      <Vital
        action={meals.action}
        go={go}
        hue="meals"
        icon="bread"
        name="Meals"
        note={meals.note}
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
        action={land.action}
        go={go}
        hue="land"
        icon="plains"
        name="Land"
        note={land.note}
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
        action={army.action}
        go={go}
        hue="army"
        icon="catapult"
        name="Army"
        note={army.note}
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
