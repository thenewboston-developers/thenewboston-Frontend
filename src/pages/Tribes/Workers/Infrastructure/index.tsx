import {TribesPanelProps} from 'types/tribes';

import ItemIcon from '../../art/ItemIcon';
import {label, ownedPlots, plotName, plural} from '../../common';

import * as S from './Styles';

// Where buildings live. A building is never an item in a pack or the warehouse: it stands on one of the tribe's
// plots, and this is the list of those plots with what stands, and what is on its way, on each.
const Infrastructure = ({state, tribe}: TribesPanelProps) => {
  const owned = ownedPlots(state, tribe);
  const rising = state.jobs.filter(
    (job) => job.kind === 'build' && job.tribe_id === tribe?.id && ['working', 'queued'].includes(job.status),
  );
  return (
    <S.Card>
      <S.PanelTitle>
        <h2>Your infrastructure</h2>
        <S.Badge $tone="neutral">{plural(owned.length, 'plot')}</S.Badge>
      </S.PanelTitle>
      <S.Muted>
        Buildings stand on your tribe’s plots, up to {state.catalog.building_capacity} on each. They are not kept in a
        pack or the warehouse.
      </S.Muted>
      {!owned.length && <S.Empty>Purchase land from the world map to develop your economy.</S.Empty>}
      {owned.map((plot) => {
        const coming = rising.filter((job) => job.plot_id === plot.id);
        return (
          <S.Row key={plot.id}>
            <S.RowMain>
              <ItemIcon item={plot.terrain} size={32} />
              <div>
                <strong>{plotName(plot)}</strong>
                <small>
                  {plot.buildings.map(label).join(' · ')}
                  {!plot.buildings.length && !coming.length && 'No buildings yet'}
                  {coming.map((job, index) => (
                    <S.RisingNote key={job.id}>
                      {(index > 0 || !!plot.buildings.length) && ' · '}
                      {label(job.item)} ({job.status === 'working' ? 'under construction' : 'queued'})
                    </S.RisingNote>
                  ))}
                </small>
              </div>
            </S.RowMain>
            <S.Structure>
              {plot.buildings.map((entry) => (
                <ItemIcon item={entry} key={entry} size={24} title={label(entry)} />
              ))}
              {coming.map((job) => (
                <S.Rising key={job.id}>
                  <ItemIcon
                    item={job.item}
                    size={20}
                    title={`${label(job.item)} (${job.status === 'working' ? 'under construction' : 'queued'})`}
                  />
                </S.Rising>
              ))}
              <S.Badge $tone="neutral">
                {plot.buildings.length + coming.length}/{state.catalog.building_capacity}
              </S.Badge>
            </S.Structure>
          </S.Row>
        );
      })}
    </S.Card>
  );
};

export default Infrastructure;
