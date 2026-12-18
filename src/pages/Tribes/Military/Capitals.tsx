// Every country's capital side by side: the health each has left, and how many of the viewer's own weapons could
// reach it from where they stand. A capital is the one target every country has from kickoff, so this is where a
// country sees what it has to defend and what it could strike.

import {Shield} from 'lucide-react';

import {Tribe, TribesPanelProps} from 'types/tribes';

import {weaponsInRange} from '../Combat/Attack';
import {capitalRows} from '../Combat/capital';
import Health from '../Combat/Health';
import {plural} from '../common';
import Flag from '../components/Flag';
import * as S from '../Styles';

import * as M from './Styles';

const Capitals = ({go, state, tribe}: Pick<TribesPanelProps, 'go' | 'state'> & {tribe?: Tribe}) => {
  const rows = capitalRows(state, tribe);
  if (!rows.length) return null;

  // What stands between the viewer's country and a rival's capital
  const renderReach = (country: Tribe, plotId: number, fallen: boolean, targeted: boolean) => {
    if (fallen) return 'Fallen. It cannot be attacked again.';
    const plot = state.plots.find((entry) => entry.id === plotId);
    const reach = tribe && plot ? weaponsInRange(state, plot).length : 0;
    const flight = targeted ? ' An attack is on its way to it.' : '';
    if (country.id === tribe?.id) return `Only the defenses on its plot protect it.${flight}`;
    if (!tribe) return flight.trim() || null;
    return `${reach ? `${plural(reach, 'armed weapon')} of yours in range.` : 'None of your armed weapons reach it.'}${flight}`;
  };

  return (
    <S.Card aria-label="Capitals">
      <S.Eyebrow>
        <Shield aria-hidden size={14} /> Capitals
      </S.Eyebrow>
      <h2>Every country has a capital to defend</h2>
      <S.Muted>
        A capital stands or falls with its town hall, and it can be attacked from kickoff. The health it loses scores
        for the attacker and never comes back: a capital cannot be repaired. At zero it has fallen and cannot be hit
        again.
      </S.Muted>
      {rows.map(({capital, country, own}) => {
        const name = own ? 'Your capital' : `${country.name}’s capital`;
        const note = renderReach(country, capital.plot_id, capital.health === 0, capital.targeted);
        return (
          <S.Row key={country.id}>
            <S.RowMain>
              <Flag code={country.country_code} decorative name={country.name} size={28} />
              <div>
                <strong>{name}</strong>
                {note && <small>{note}</small>}
              </div>
            </S.RowMain>
            <M.CapitalEnd>
              <Health compact down="Fallen" entity={capital} name={name} />
              {go && (
                <S.Button
                  $secondary
                  $size="small"
                  aria-label={`Open ${own ? 'your capital' : name}`}
                  onClick={() => go(`world?plot=${capital.plot_id}&target=${capital.building_id}`)}
                  type="button"
                >
                  Open
                </S.Button>
              )}
            </M.CapitalEnd>
          </S.Row>
        );
      })}
    </S.Card>
  );
};

export default Capitals;
