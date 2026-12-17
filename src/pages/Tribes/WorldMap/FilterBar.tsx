// Chooses what the world map lights up: one resource, or one kind of building. The buttons for the buildings carry the
// markers the map draws, so they are the key to them as well. The line under them says what was found, and keeps its
// place while nothing is being looked for, so the map under it never moves.

import {memo, useMemo} from 'react';
import {X} from 'lucide-react';

import {Tribe, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, label, plural} from '../common';
import {supplyColors} from '../Workers/Styles';

import {SiteSample} from './Board';
import {findMatches, GROUP_LABELS, MapFilter, SITE_GROUPS, worldResources} from './filters';
import * as W from './Styles';

const same = (first: MapFilter | null, second: MapFilter) =>
  first?.kind === 'resource' && second.kind === 'resource'
    ? first.item === second.item
    : first?.kind === 'buildings' && second.kind === 'buildings' && first.group === second.group;

const FilterBar = ({
  filter,
  onFilter,
  state,
  tribe,
}: {
  filter: MapFilter | null;
  onFilter: (filter: MapFilter | null) => void;
  state: TribesState;
  tribe?: Tribe;
}) => {
  const resources = useMemo(() => worldResources(state), [state]);

  // Pressing the one that is lit puts it out again
  const handleFilter = (next: MapFilter) => onFilter(same(filter, next) ? null : next);

  const renderFound = () => {
    if (!filter) return 'Choose a resource or a kind of building to light up the plots that have it.';
    const {available, ids, others, own, unclaimed} = findMatches(state, filter, tribe);
    const name = filter.kind === 'resource' ? label(filter.item) : GROUP_LABELS[filter.group];
    if (!ids.size) return `${name}: on none of the world’s plots yet.`;
    const parts = [
      tribe ? `${count(own)} yours` : null,
      filter.kind === 'resource' && unclaimed
        ? `${count(unclaimed)} unclaimed${available ? `, ${count(available)} next to you` : ''}`
        : null,
      others ? `${count(others)} ${tribe ? 'in other countries' : 'in a country'}` : null,
    ].filter(Boolean);
    return (
      <>
        <strong>{name}</strong> on {plural(ids.size, 'plot')}: {parts.join(' · ')}
      </>
    );
  };

  return (
    <W.Filters aria-label="Light up the map" role="group">
      {resources.length > 0 && (
        <W.FilterRow>
          <W.FilterTitle>Resources</W.FilterTitle>
          <W.FilterChips>
            {resources.map((item) => {
              const next: MapFilter = {item, kind: 'resource'};
              return (
                <W.FilterChip
                  aria-pressed={same(filter, next)}
                  key={item}
                  onClick={() => handleFilter(next)}
                  type="button"
                >
                  <ItemIcon item={item} size={18} />
                  {label(item)}
                </W.FilterChip>
              );
            })}
          </W.FilterChips>
        </W.FilterRow>
      )}
      <W.FilterRow>
        <W.FilterTitle>Buildings</W.FilterTitle>
        <W.FilterChips>
          {SITE_GROUPS.map((group) => {
            const next: MapFilter = {group, kind: 'buildings'};
            return (
              <W.FilterChip
                aria-pressed={same(filter, next)}
                key={group}
                onClick={() => handleFilter(next)}
                type="button"
              >
                <SiteSample group={group} />
                {GROUP_LABELS[group]}
              </W.FilterChip>
            );
          })}
        </W.FilterChips>
      </W.FilterRow>
      <W.FilterFound>
        <span aria-live="polite" role="status">
          {renderFound()}
        </span>
        {filter?.kind === 'resource' && (
          <W.FilterShades aria-hidden>
            Less
            <span>
              {supplyColors(filter.item).map((color) => (
                <i key={color} style={{background: color}} />
              ))}
            </span>
            More
          </W.FilterShades>
        )}
        {filter && (
          <W.FilterClear onClick={() => onFilter(null)} type="button">
            <X aria-hidden size={13} /> Show everything
          </W.FilterClear>
        )}
      </W.FilterFound>
    </W.Filters>
  );
};

export default memo(FilterBar);
