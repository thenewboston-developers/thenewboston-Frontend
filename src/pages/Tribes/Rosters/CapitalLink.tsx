// A country's capital is the same plot the world map marks with a star. Before kickoff the map is closed.

import {ReactNode} from 'react';
import {ArrowUpRight} from 'lucide-react';

import {Tribe, TribesState} from 'types/tribes';

import {capitalOf} from '../WorldMap/terrain';

import * as S from './Styles';

const CapitalLink = ({children, country, state}: {children?: ReactNode; country: Tribe; state: TribesState}) => {
  const capital = capitalOf(state.plots, country.id, country.country_code, country.capital_id);
  if (!capital || state.tournament.status === 'upcoming') return <>{children}</>;
  return (
    <S.CapitalLink
      aria-label={`Visit ${country.name}’s capital`}
      to={`/tribes/tournaments/${state.tournament.id}/world?plot=${capital.id}`}
    >
      {children ?? 'Visit capital'}
      <ArrowUpRight aria-hidden size={14} />
    </S.CapitalLink>
  );
};

export default CapitalLink;
