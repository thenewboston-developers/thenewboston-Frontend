// What the country makes by itself, on the Work page: every good its buildings turn out and its standing work uses in
// an hour, then each building with what stands between its goods and the store. A full building has stopped, one that
// wagons reach needs nobody, and the rest wait for a citizen. A country with nothing built yet is shown how production
// works instead.

import {memo} from 'react';
import {ArrowRight, CircleAlert, Factory, Hammer, Hand, Map, Moon, Pause, Repeat2, Sun, Truck} from 'lucide-react';

import {TribesOutput, TribesPanelProps, TribesStandingOrder} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, label, storeOf} from '../common';
import {pluralName} from '../Inventory/model';
import {placeName} from '../places';
import {hourly} from '../PlotMap/supply';

import * as S from './BuildingsStyles';
import {outputRows, outputStatus, productionFlow} from './flow';
import {standingStatus} from './Standing';

const Buildings = ({go, state, tribe}: Pick<TribesPanelProps, 'go' | 'state' | 'tribe'>) => {
  const {catalog} = state;
  const flow = productionFlow(catalog, tribe);
  const orders = tribe?.orders ?? [];
  const rows = outputRows(catalog, tribe);
  const byHand = rows.some((entry) => outputStatus(entry) === 'hand');
  const place = (plotId: number) => {
    const plot = state.plots.find((entry) => entry.id === plotId);
    return plot ? placeName(state, plot) : '';
  };

  const handleOpen = (plotId: number, id: number) => go?.(`world?plot=${plotId}&target=${id}`);

  const renderBadge = (entry: TribesOutput) => {
    const status = outputStatus(entry);
    if (status === 'full')
      return (
        <S.Badge $tone="gold">
          <CircleAlert aria-hidden size={12} /> Full · stopped
        </S.Badge>
      );
    if (status === 'idle')
      return (
        <S.Badge $tone="gold">
          <CircleAlert aria-hidden size={12} /> Making nothing
        </S.Badge>
      );
    if (status === 'wagons')
      return (
        <S.Badge>
          <Truck aria-hidden size={12} /> Wagons collect
        </S.Badge>
      );
    return (
      <S.Badge $tone="neutral">
        <Hand aria-hidden size={12} /> {entry.stored >= 1 ? `${count(Math.floor(entry.stored))} to collect` : 'By hand'}
      </S.Badge>
    );
  };

  const renderIntro = () => (
    <S.Card>
      <S.BuildingsCard>
        <div>
          <S.Eyebrow>
            <Hammer size={14} /> Buildings
          </S.Eyebrow>
          <h2>Work that runs on its own</h2>
          <S.Muted>
            Farms, docks, mines and camps keep producing without you. Each works the ground around it, holds what it
            makes and stops when it is full, until someone collects it into the warehouse or the food store. A wagon
            yard collects for you, and a furnace or workshop can keep making goods by itself. Buildings are placed and
            upgraded on the world map.
          </S.Muted>
          <S.BuildingsAction>
            <S.Button onClick={() => go?.('world')} type="button">
              <Map size={16} />
              Open world map
            </S.Button>
          </S.BuildingsAction>
        </div>
        <S.Production>
          <S.ProductionHeading>
            <Moon aria-hidden="true" size={14} />
            Away from the game. Still producing.
          </S.ProductionHeading>
          <S.ProductionSteps>
            <li>
              <S.StepArt aria-hidden="true">
                <ItemIcon item="farm" size={64} />
              </S.StepArt>
              <S.FlowArrow aria-hidden="true">
                <ArrowRight size={18} />
              </S.FlowArrow>
              <span>Build once</span>
            </li>
            <li>
              <S.StepArt aria-hidden="true">
                <S.DayNight>
                  <Sun size={23} />
                  <Repeat2 size={29} />
                  <Moon size={21} />
                </S.DayNight>
              </S.StepArt>
              <S.FlowArrow aria-hidden="true">
                <ArrowRight size={18} />
              </S.FlowArrow>
              <span>Produce while away</span>
            </li>
            <li>
              <S.StepArt aria-hidden="true">
                <S.Harvest>
                  <ItemIcon item="wheat" size={36} />
                  <ItemIcon item="wheat" size={48} />
                  <ItemIcon item="wheat" size={36} />
                </S.Harvest>
              </S.StepArt>
              <span>Collect later</span>
            </li>
          </S.ProductionSteps>
          <figcaption>
            Your queue stays free. Goods wait at the building.
            <br />
            Production pauses when full.
          </figcaption>
        </S.Production>
      </S.BuildingsCard>
    </S.Card>
  );

  const renderOrder = (order: TribesStandingOrder) => {
    const store = label(storeOf(catalog, order.item)).toLowerCase();
    return (
      <S.Site key={order.building_id} onClick={() => handleOpen(order.plot_id, order.building_id)} type="button">
        <ItemIcon item={order.building} size={28} />
        <S.SiteMain>
          {label(order.building)} · keeps {count(order.keep)} {pluralName(catalog, order.item)}
          <small>{standingStatus(order, store)}</small>
        </S.SiteMain>
        {order.state === 'working' && (
          <S.Badge>
            <Hammer aria-hidden size={12} /> Working
          </S.Badge>
        )}
        {order.state === 'kept' && (
          <S.Badge $tone="neutral">
            <Pause aria-hidden size={12} /> Resting
          </S.Badge>
        )}
        {order.state === 'waiting' && (
          <S.Badge $tone="gold">
            <CircleAlert aria-hidden size={12} /> Waiting
          </S.Badge>
        )}
      </S.Site>
    );
  };

  const renderSite = (entry: TribesOutput) => {
    const facts = [
      place(entry.plot_id),
      entry.rate !== undefined ? `${hourly(entry.rate)} an hour` : '',
      entry.worked != null && entry.work_area != null
        ? `works ${count(entry.worked)} of ${count(entry.work_area)} tiles`
        : '',
    ].filter(Boolean);
    return (
      <S.Site key={entry.id} onClick={() => handleOpen(entry.plot_id, entry.id)} type="button">
        <ItemIcon item={entry.item} size={28} />
        <S.SiteMain>
          {label(entry.item)}
          {entry.level ? ` · level ${count(entry.level)}` : ''}
          <small>{facts.join(' · ')}</small>
        </S.SiteMain>
        {renderBadge(entry)}
      </S.Site>
    );
  };

  if (!rows.length && !orders.length) return renderIntro();

  return (
    <S.Card>
      <S.Eyebrow>
        <Factory size={14} /> Production
      </S.Eyebrow>
      <h2>What your country makes by itself</h2>
      <S.Muted>
        Farms, camps, mines and docks work the ground around them and hold what they make until it is collected. A wagon
        yard collects for you. A furnace, workshop or plant can keep making goods out of the country’s stores.
      </S.Muted>
      <S.FlowScroll>
        <S.Flow>
          <caption>In an hour, as things stand now</caption>
          <thead>
            <tr>
              <th scope="col">Good</th>
              <th scope="col">Made</th>
              <th scope="col">Used</th>
              <th scope="col">Left over</th>
              <th scope="col">
                <S.VisuallyHidden>Trouble</S.VisuallyHidden>
              </th>
            </tr>
          </thead>
          <tbody>
            {flow.map((row) => {
              const net = row.made - row.used;
              return (
                <tr key={row.item}>
                  <th scope="row">
                    <S.Good>
                      <ItemIcon item={row.item} size={22} />
                      {label(row.item)}
                    </S.Good>
                  </th>
                  <td>{row.made > 0 ? hourly(row.made) : '–'}</td>
                  <td>{row.used > 0 ? hourly(row.used) : '–'}</td>
                  <td>
                    <S.Net $short={net < 0}>{net < 0 ? `${hourly(-net)} short` : hourly(net)}</S.Net>
                  </td>
                  <td>
                    {row.trouble && (
                      <S.Badge $tone="gold">
                        <CircleAlert aria-hidden size={12} /> {row.trouble}
                      </S.Badge>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </S.Flow>
      </S.FlowScroll>
      {rows.length > 0 && (
        <S.Group>
          <h3>Buildings</h3>
          <S.Sites>{rows.map(renderSite)}</S.Sites>
          {byHand && (
            <S.Muted>
              A wagon yard collects from every building within {count(catalog.haul_reach ?? 3)} tiles of its walls, so
              those never fill up while the warehouse and the food store have room.
            </S.Muted>
          )}
        </S.Group>
      )}
      {orders.length > 0 && (
        <S.Group>
          <h3>Standing work</h3>
          <S.Sites>{orders.map(renderOrder)}</S.Sites>
        </S.Group>
      )}
      <S.BuildingsAction>
        <S.Button $secondary onClick={() => go?.('world')} type="button">
          <Map size={16} />
          Open world map
        </S.Button>
      </S.BuildingsAction>
    </S.Card>
  );
};

export default memo(Buildings);
