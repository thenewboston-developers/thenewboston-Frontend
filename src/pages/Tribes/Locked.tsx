import {ArrowRight, Hourglass} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import ItemIcon from './art/ItemIcon';
import {date, duration} from './common';
import * as S from './Styles';

const COPY: Record<string, {icons: string[]; points: string[]; text: string; title: string}> = {
  military: {
    icons: ['catapult', 'trebuchet', 'stone_wall'],
    points: [
      'Weapons with different damage, footprints and reach',
      'Barricades and walls that absorb incoming damage',
      'Public attacks with time to defend before they land',
    ],
    text: 'Build weapons and defenses, then launch attacks throughout the tournament. Repair damage and re-arm to strike again.',
    title: 'No armies yet',
  },
  jobs: {
    icons: ['lumber', 'tnb', 'treasury'],
    points: [
      'Post a job for the goods you or your country need',
      'Rewards are set aside up front and paid as the goods arrive',
      'Deliver to any country’s job and earn TNB',
    ],
    text: 'Players and governments post the goods they need and the TNB they pay. Anyone in the tournament can deliver.',
    title: 'The job board opens at kickoff',
  },
  inventory: {
    icons: ['pack', 'warehouse', 'treasury'],
    points: [
      'A pack of your own, and a warehouse the whole country shares',
      'A treasury funded with real TNB from your wallet',
      'Every transfer recorded for the country to see',
    ],
    text: 'Goods and the shared treasury open the moment the tournament starts. Your country starts with a house and three days of food for each of its original citizens.',
    title: 'Your inventory opens at kickoff',
  },
  work: {
    icons: ['worker', 'pickaxe', 'workshop'],
    points: [
      'One job at a time, with up to 24 hours of work lined up',
      'Gather eight resources and craft materials and food',
      'Build autonomous production, houses, storage and facilities',
    ],
    text: 'Work starts when the tournament does, and carries on while you are away.',
    title: 'No work to do yet',
  },
  world: {
    icons: ['forest', 'iron_deposit', 'plains'],
    points: [
      'Each country starts in its real geographic region with distinct resources',
      'Buy neighboring land with your shared treasury',
      'Where you stand decides who your weapons can reach',
    ],
    text: 'The world is a connected grid of land and sea with tile-sized building plots.',
    title: 'A new world is being drawn',
  },
};

// Sections that depend on the generated world explain themselves while tribes are still forming
const Locked = ({go, now, section, state, tribe}: TribesPanelProps & {section: string}) => {
  const copy = COPY[section] ?? COPY.world;
  const startsAt = new Date(state.tournament.starts_at).getTime();
  return (
    <S.Card $dark>
      <S.Teaser>
        <S.TeaserArt aria-hidden>
          {copy.icons.map((icon) => (
            <span key={icon}>
              <ItemIcon item={icon} size={56} />
            </span>
          ))}
        </S.TeaserArt>
        <S.Eyebrow $light>
          <Hourglass size={14} /> Opens in {duration((startsAt - now) / 1000, true)}
        </S.Eyebrow>
        <h2>{copy.title}</h2>
        <S.Muted $dark>{copy.text}</S.Muted>
        <ul>
          {copy.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
        <S.Actions style={{justifyContent: 'center'}}>
          <S.Button $variant="accent" onClick={() => go?.('home')}>
            {tribe ? 'Back to your country' : 'View the countries'} <ArrowRight size={16} />
          </S.Button>
          <S.Hint $dark>The tournament starts {date(state.tournament.starts_at)}.</S.Hint>
        </S.Actions>
      </S.Teaser>
    </S.Card>
  );
};

export default Locked;
