// Every country side by side: how big and how strong each is, and where the player's own country stands among them.
// It answers what a player looks for on the Countries page: who leads, who is close, and which country to join.

import {memo, useId, useMemo, useState} from 'react';
import {ArrowDown, Trophy, Utensils} from 'lucide-react';

import {Tribe, TribesState} from 'types/tribes';

import {count} from '../common';
import Flag from '../components/Flag';
import {ordinal} from '../History/awardKinds';
import {plotTiebreak, standingsFor, tiebreakRule} from '../History/standings';

import CapitalLink from './CapitalLink';
import {compareCountries, CountryRow, Measure, measuresFor, rankIn, sharesPlace, sortRows} from './standings';
import * as S from './Styles';

const Compare = ({state, tribe}: {state: TribesState; tribe?: Tribe}) => {
  const rows = useMemo(() => compareCountries(state), [state]);
  const measures = measuresFor(rows);
  const [sortBy, setSortBy] = useState<Measure>(measures[0].key === 'score' ? 'score' : 'attack');
  const heading = useId();
  const own = rows.find((row) => row.country.id === tribe?.id);
  const scoreRule = measures[0].key === 'score' ? tiebreakRule(plotTiebreak(standingsFor(state))) : '';
  const sorted = sortRows(rows, sortBy);
  const tops = Object.fromEntries(measures.map(({key}) => [key, Math.max(0, ...rows.map((row) => row[key] ?? 0))]));

  // Where the player's own country stands in each measure, as places: "1st of 5"
  const renderStanding = (row: CountryRow) => (
    <S.Placings aria-label={`Where ${row.country.name} stands`}>
      {measures.map(({key, name}) => {
        const value = row[key] ?? 0;
        const place = rankIn(rows, row, key);
        const level = sharesPlace(rows, row, key);
        // A zero score can rank above a negative score. Other columns count assets or citizens.
        const empty = key !== 'score' && value === 0;
        let text = `${level ? 'joint ' : ''}${ordinal(place)}`;
        if (empty) text = rows.some((other) => (other[key] ?? 0) > 0) ? 'None yet' : 'No one yet';
        const first = place === 1 && (key === 'score' || value > 0);
        return (
          <S.Placing $first={first} $none={empty} key={key}>
            <strong>
              {first && <Trophy aria-hidden size={16} />}
              {text}
            </strong>
            <span>{name}</span>
          </S.Placing>
        );
      })}
    </S.Placings>
  );

  const renderValue = (row: CountryRow, key: Measure) => {
    const value = row[key] ?? 0;
    const top = tops[key];
    const leads = key === 'score' && row.rank !== null ? row.rank === 1 : value > 0 && value === top;
    const title = key === 'score' ? 'First place in the standings' : 'The most of any country';
    return (
      <S.CompareValue $top={leads}>
        <span>
          {count(value)}
          {leads && (
            <S.Lead aria-label={title} role="img" title={title}>
              <Trophy aria-hidden size={12} />
            </S.Lead>
          )}
        </span>
        <S.CompareBar aria-hidden>
          <span style={{width: `${top > 0 ? Math.max(value > 0 ? 4 : 0, (value / top) * 100) : 0}%`}} />
        </S.CompareBar>
      </S.CompareValue>
    );
  };

  return (
    <S.Card aria-labelledby={heading}>
      <S.Eyebrow>
        <Trophy aria-hidden size={14} /> Standings
      </S.Eyebrow>
      <h2 id={heading}>How the countries compare</h2>
      <S.Muted>
        {own
          ? `Where ${own.country.name} stands among ${count(rows.length)} countries. Sort by any column.`
          : 'Compare the strength and size of each country. Sort by any column.'}
      </S.Muted>
      {own && renderStanding(own)}
      <S.CompareScroll>
        <S.CompareTable>
          <thead>
            <tr>
              <th scope="col">Country</th>
              {measures.map(({key, name, note}) => (
                <th aria-sort={sortBy === key ? 'descending' : undefined} key={key} scope="col">
                  <S.SortButton aria-pressed={sortBy === key} onClick={() => setSortBy(key)} title={note} type="button">
                    {name}
                    {sortBy === key && <ArrowDown aria-hidden size={12} />}
                  </S.SortButton>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => {
              const mine = row === own;
              return (
                <S.CompareRow $mine={mine} key={row.country.id}>
                  <th scope="row">
                    <S.CompareCountry>
                      <S.Rank
                        $place={rankIn(rows, row, sortBy)}
                        aria-label={`${ordinal(rankIn(rows, row, sortBy))} place`}
                      >
                        {rankIn(rows, row, sortBy)}
                      </S.Rank>
                      <Flag code={row.country.country_code} name={row.country.name} size={28} />
                      <span>
                        <strong>
                          <CapitalLink country={row.country} state={state}>
                            {row.country.name}
                          </CapitalLink>
                        </strong>
                        {(mine || row.country.hungry) && (
                          <small>
                            {mine && <S.YourCountry>Your country</S.YourCountry>}
                            {row.country.hungry && (
                              <S.Badge $tone="ember" title="Its food store has no meals. Its citizens gather slowly.">
                                <Utensils aria-hidden size={11} /> Hungry
                              </S.Badge>
                            )}
                          </small>
                        )}
                      </span>
                    </S.CompareCountry>
                  </th>
                  {measures.map(({key}) => (
                    <td key={key}>{renderValue(row, key)}</td>
                  ))}
                </S.CompareRow>
              );
            })}
          </tbody>
        </S.CompareTable>
      </S.CompareScroll>
      <S.Hint>
        Attack excludes weapons for sale. See Military for health and ammunition. Treasuries, warehouses and food stores
        are private, so they are not compared. {scoreRule}
      </S.Hint>
    </S.Card>
  );
};

export default memo(Compare);
