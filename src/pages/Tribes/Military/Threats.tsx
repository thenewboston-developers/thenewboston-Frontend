// Which other countries have weapons that could reach the viewer's country, and how much damage each could deal. What
// those weapons are aimed at stays hidden until the battle, so the card says what could come, never what will.

import {Tribe, TribesState} from 'types/tribes';

import {count, plural} from '../common';
import Flag from '../components/Flag';
import * as S from '../Styles';

import {defenseGroups, threats} from './model';
import * as M from './Styles';

const Threats = ({state, tribe}: {state: TribesState; tribe: Tribe}) => {
  // What the country's defenses block of the damage that comes in
  const defense = defenseGroups(state, tribe).reduce((total, group) => total + group.total, 0);
  const found = threats(state, tribe);
  const damage = found.reduce((total, threat) => total + threat.damage, 0);

  const renderBlocked = () => {
    if (!defense) return 'You have no defenses to block any of it.';
    if (defense >= damage) return 'Your defenses would block all of it.';
    return `Your defenses would block ${count(defense)} of it.`;
  };

  return (
    <S.Card>
      <h2>Who could reach you</h2>
      <S.Muted>
        Countries with finished weapons in range of your land. Their targets stay hidden until the final battle, so this
        is what could come, not what will. Land cannot be captured: what gets through counts against your score.
      </S.Muted>
      {found.length ? (
        <>
          {found.map(({country, damage: dealt, weapons}) => (
            <S.Row data-threat={country.id} key={country.id}>
              <S.RowMain>
                <Flag code={country.country_code} decorative name={country.name} size={26} />
                <div>
                  <strong>{country.name}</strong>
                  <small>{plural(weapons, 'weapon')} could reach you</small>
                </div>
              </S.RowMain>
              <S.Badge $tone="ember">{count(dealt)} damage</S.Badge>
            </S.Row>
          ))}
          <M.Sum>
            Together they could deal <strong>{count(damage)} damage</strong>. {renderBlocked()}
          </M.Sum>
        </>
      ) : (
        <S.Hint>No other country has a finished weapon that could reach you.</S.Hint>
      )}
    </S.Card>
  );
};

export default Threats;
