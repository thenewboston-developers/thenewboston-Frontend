// What a country can build for the attacks, to compare before anything is built: every weapon with what it
// deals, how far it reaches, which countries it could be aimed at from the country's own ground, what it costs and how
// long it takes, and every defense with what it blocks. Both are built from the build menu in World.

import {memo, useMemo} from 'react';
import {Hammer} from 'lucide-react';

import {Tribe, TribesPanelProps, TribesSiteName, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import Category from '../Combat/Category';
import {count, duration, label, plural} from '../common';
import Flag from '../components/Flag';
import {SEA_ITEMS} from '../IsoMap/placement';
import {researchLabel} from '../Research/model';
import * as S from '../Styles';
import {recipeSeconds} from '../Workers/model';

import {homeReach} from './model';
import * as M from './Styles';

const Catalog = ({
  canPlay,
  go,
  state,
  tribe,
}: Pick<TribesPanelProps, 'canPlay' | 'go'> & {
  state: TribesState;
  tribe?: Tribe;
}) => {
  const {catalog} = state;
  const building = !!tribe && canPlay && !!go;
  // The buildings some kinds are made with that the country is known to be without
  const lacking = useMemo(() => {
    const sites = tribe?.sites;
    if (!sites) return [];
    const needed = [...Object.keys(catalog.units), ...Object.keys(catalog.defenses)].flatMap((item) => {
      const facility = catalog.recipes[item]?.facility;
      return facility ? [facility] : [];
    });
    return Array.from(new Set(needed)).filter((facility) => {
      const site = sites[facility as TribesSiteName] ?? (facility === 'workshop' ? sites.factory : null);
      return !site || site.status === 'constructing';
    });
  }, [catalog, tribe?.sites]);
  // Which countries each kind of weapon could be aimed at from the country's own land or sea
  const reach = useMemo(() => (tribe ? homeReach(state, tribe) : null), [state, tribe]);

  const renderCost = (item: string) => {
    const inputs = Object.entries(catalog.recipes[item]?.inputs ?? {});
    return (
      <M.Costs>
        {inputs.map(([good, amount]) => (
          <M.Cost key={good}>
            <ItemIcon item={good} size={18} />
            {count(amount)} {label(good)}
          </M.Cost>
        ))}
      </M.Costs>
    );
  };

  // The building a kind is made with, in red while the country is known to be without one
  const renderNeeds = (item: string) => {
    const facility = catalog.recipes[item]?.facility;
    if (!facility) return null;
    return (
      <M.Needs $missing={lacking.includes(facility)}>
        Needs {/^[aeiou]/i.test(facility) ? 'an' : 'a'} {label(facility).toLowerCase()}
      </M.Needs>
    );
  };

  const renderReach = (item: string) => {
    const countries = reach?.[item];
    if (!countries)
      return <M.Reach $none>{SEA_ITEMS.includes(item) ? 'Needs a sea plot' : 'Needs a land plot'}</M.Reach>;
    if (!countries.length) return <M.Reach $none>No country yet</M.Reach>;
    return (
      <M.Reach>
        {countries.map((country) => (
          <span key={country.id}>
            <Flag code={country.country_code} decorative name={country.name} size={14} /> {country.name}
          </span>
        ))}
      </M.Reach>
    );
  };

  // A weapon that needs the workshop is built faster at each of its levels
  const renderTime = (item: string) => {
    const seconds = recipeSeconds(catalog, tribe, item);
    return seconds ? <M.Whole>{duration(seconds)}</M.Whole> : null;
  };

  return (
    <S.Card>
      <h2>What can be built</h2>
      <S.Muted>
        Range counts whole plots from the weapon to the chosen target. Health equals weapon damage; a damaged weapon
        fires at full strength until knocked out.
        {lacking.map((facility) => (
          <M.Lacking key={facility}>
            {' '}
            Your country has no {label(facility).toLowerCase()} yet, so only what needs none can be built.
          </M.Lacking>
        ))}
      </S.Muted>
      <M.CatalogHead>
        <h3>Weapons</h3>
        {building && (
          <S.Button $secondary $size="small" onClick={() => go('world?build=weapons')} type="button">
            <Hammer size={14} /> Build a weapon
          </S.Button>
        )}
      </M.CatalogHead>
      <S.TableScroll>
        <S.Table>
          <thead>
            <tr>
              <th>Weapon</th>
              <th>Damage</th>
              <th>Range</th>
              {reach && <th>Could reach from your land</th>}
              <th>Build cost</th>
              <th>Build time</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(catalog.units).map(([item, stats]) => (
              <tr data-catalog={item} key={item}>
                <td>
                  <M.CatalogName>
                    <ItemIcon item={item} size={30} />
                    <span>
                      <strong>{label(item)}</strong>
                      <Category catalog={catalog} item={item} />
                      <small>
                        {catalog.recipes[item]?.research_level !== undefined
                          ? researchLabel(catalog, tribe, item)
                          : null}
                      </small>
                      {renderNeeds(item)}
                    </span>
                  </M.CatalogName>
                </td>
                <td>
                  <M.Figure>{count(stats.damage)}</M.Figure>
                </td>
                <td>
                  <M.Whole>{stats.unlimited_range ? 'Anywhere' : plural(stats.range, 'plot')}</M.Whole>
                </td>
                {reach && <td>{renderReach(item)}</td>}
                <td>{renderCost(item)}</td>
                <td>{renderTime(item)}</td>
              </tr>
            ))}
          </tbody>
        </S.Table>
      </S.TableScroll>
      <M.CatalogHead>
        <h3>Defenses</h3>
        {building && (
          <S.Button $secondary $size="small" onClick={() => go('world?build=defense')} type="button">
            <Hammer size={14} /> Build a defense
          </S.Button>
        )}
      </M.CatalogHead>
      <S.TableScroll>
        <S.Table>
          <thead>
            <tr>
              <th>Defense</th>
              <th>Health</th>
              <th>Build cost</th>
              <th>Build time</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(catalog.defenses).map(([item, blocks]) => (
              <tr data-catalog={item} key={item}>
                <td>
                  <M.CatalogName>
                    <ItemIcon item={item} size={30} />
                    <span>
                      <strong>{label(item)}</strong>
                      <Category catalog={catalog} item={item} />
                      <small>
                        {catalog.recipes[item]?.research_level !== undefined
                          ? researchLabel(catalog, tribe, item)
                          : null}
                      </small>
                      {renderNeeds(item)}
                    </span>
                  </M.CatalogName>
                </td>
                <td>
                  <M.Figure>{count(blocks)}</M.Figure>
                </td>
                <td>{renderCost(item)}</td>
                <td>{renderTime(item)}</td>
              </tr>
            ))}
          </tbody>
        </S.Table>
      </S.TableScroll>
    </S.Card>
  );
};

export default memo(Catalog);
