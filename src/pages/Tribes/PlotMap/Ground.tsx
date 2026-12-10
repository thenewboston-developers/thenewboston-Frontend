// The key to a plot's ground, under the plot map: every resource that lies in it, standing on a tile in the colour the
// map draws its ground in. A plot holds one amount of each resource. Citizens of the country that holds the plot are
// told how much of it is left of what the ground began with, whether it grows back, and who and what is drawing on it
// right now. A resource is kept to three short lines, with a fourth only while something is taking it. Pointing at a resource outlines its tiles on the map. Everyone else sees which resources the ground holds
// and on how many tiles, which the map shows anyway.

import {Fragment, useState} from 'react';
import {Mountain, Pickaxe, Sprout} from 'lucide-react';

import {Tribe, TribesPlotDetail, TribesState, TribesSupply} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, duration, label, memberAvatar, memberName, plural} from '../common';
import PlayerAvatar from '../components/PlayerAvatar';
import {TERRAIN_COLORS} from '../IsoMap/scenes/terrain';
import {Rect} from '../IsoMap/scenes/types';
import * as S from '../Styles';
import useBarTip from '../useBarTip';

import * as G from './Styles';
import {
  amount,
  buildingsText,
  emptyIn,
  fullness,
  groundRects,
  GroundRow,
  groundRows,
  hourly,
  percent,
  supplyLevel,
} from './supply';

type Catalog = TribesState['catalog'];

// The most pictures of gatherers a resource shows before it only counts them
const FACES = 3;

const names = (state: TribesState, ids: number[]) => {
  const viewer = state.viewer?.id;
  return ids.map((id) => (id === viewer ? 'you' : memberName(state, id)));
};

// "2 gatherers and 1 lumber camp": who and what draws on a resource
const drawnBy = (catalog: Catalog, supply: Pick<TribesSupply, 'buildings' | 'gatherers' | 'resource'>) =>
  [
    supply.gatherers.length ? plural(supply.gatherers.length, 'gatherer') : '',
    supply.buildings ? buildingsText(catalog, supply.resource, supply.buildings) : '',
  ]
    .filter(Boolean)
    .join(' and ');

// A tile of the ground with the resource's icon standing on it
const Tile = ({resource, terrain}: {resource: string; terrain: string}) => (
  <G.GroundTile>
    <svg aria-hidden height={18} viewBox="0 0 40 23" width={32}>
      <path d="M1 10 20 19v3.5L1 13.5Z" fill="#7a5a3c" />
      <path d="M39 10 20 19v3.5l19-9Z" fill="#614730" />
      <path d="M20 1 39 10 20 19 1 10Z" fill={TERRAIN_COLORS[terrain] ?? TERRAIN_COLORS.grass} />
    </svg>
    <ItemIcon item={resource} size={20} />
  </G.GroundTile>
);

const Supply = ({
  catalog,
  onPoint,
  pointed,
  row,
  state,
  supply,
}: {
  catalog: Catalog;
  // The pointer or the focus is on the resource. Null once it has left.
  onPoint: (resource: string | null) => void;
  pointed: boolean;
  row: GroundRow;
  state: TribesState;
  supply: TribesSupply;
}) => {
  const tip = useBarTip();
  const by = drawnBy(catalog, supply);
  const level = supplyLevel(supply);
  const name = label(row.resource);
  const seconds = emptyIn(supply);
  const working = names(state, supply.gatherers);
  // Stone, iron ore, coal and oil never come back. What is taken out of the ground is gone.
  let kind = supply.renewable ? `Grows back ${hourly(supply.regrowth)} an hour` : 'Fixed amount';
  if (!supply.renewable && level === 'empty') kind = 'Fixed amount, used up';

  // Who and what is taking the resource right now. A resource nobody works says nothing here.
  const taking = [
    supply.gatherers.length > 0 && (
      <span key="gatherers" title={working.join(', ')}>
        <b>{count(supply.gatherers.length)}</b> gathering
      </span>
    ),
    supply.buildings > 0 && <span key="buildings">{buildingsText(catalog, row.resource, supply.buildings)}</span>,
    supply.draw > 0 && (
      <span key="draw">
        <b>{hourly(supply.draw)}</b> an hour taken
      </span>
    ),
  ].filter(Boolean);

  return (
    <G.Row
      $pointed={pointed}
      onBlur={() => onPoint(null)}
      onFocus={() => onPoint(row.resource)}
      onMouseEnter={() => onPoint(row.resource)}
      onMouseLeave={() => onPoint(null)}
      tabIndex={0}
    >
      <G.Top>
        <Tile resource={row.resource} terrain={row.terrain} />
        <G.Name>{name}</G.Name>
        <G.Amount>
          <b>{amount(supply.remaining)}</b> of {count(supply.capacity)}
        </G.Amount>
      </G.Top>
      <G.Bar
        {...tip.bar}
        aria-label={`${amount(supply.remaining)} of ${count(supply.capacity)} left, ${percent(supply)}`}
        role="img"
      >
        <G.BarFill $level={level} $renewable={supply.renewable} style={{width: `${fullness(supply) * 100}%`}} />
        {tip.renderTip(() => (
          <>
            <S.TipLabel>{name} in the ground</S.TipLabel>
            <S.TipTitle>
              {amount(supply.remaining)} of {count(supply.capacity)} left · {percent(supply)}
            </S.TipTitle>
            <S.TipLine>
              {supply.renewable
                ? `Grows back ${hourly(supply.regrowth)} an hour`
                : 'A fixed amount. What is taken does not come back.'}
            </S.TipLine>
            {supply.draw > 0 && (
              <S.TipLine>
                {by ? `${by}: ` : ''}
                {hourly(supply.draw)} an hour taken
              </S.TipLine>
            )}
            {seconds !== null && <S.TipLine>Empty in about {duration(seconds)} at this pace</S.TipLine>}
          </>
        ))}
      </G.Bar>
      {supply.chance_based && (
        <G.Fact>
          Uranium is found by chance: 5% base per hour by hand, 10–30% at a mine. Each empty hour adds 1 percentage
          point until a find.
        </G.Fact>
      )}
      <G.Facts>
        <G.Fact title={supply.renewable ? undefined : 'What is taken out of the ground does not come back.'}>
          {supply.renewable ? <Sprout aria-hidden size={13} /> : <Mountain aria-hidden size={13} />}
          <span>{kind}</span>
        </G.Fact>
        <G.Tiles>{plural(row.tiles, 'tile')}</G.Tiles>
      </G.Facts>
      {taking.length > 0 && (
        <G.Fact>
          {supply.gatherers.length ? (
            <G.Avatars>
              {supply.gatherers.slice(0, FACES).map((id) => (
                <PlayerAvatar avatar={memberAvatar(state, id)} key={id} name={memberName(state, id)} size={18} />
              ))}
            </G.Avatars>
          ) : (
            <Pickaxe aria-hidden size={13} />
          )}
          {taking.map((part, index) => (
            <Fragment key={index}>
              {index > 0 && <G.FactBreak aria-hidden>·</G.FactBreak>}
              {part}
            </Fragment>
          ))}
        </G.Fact>
      )}
    </G.Row>
  );
};

const Ground = ({
  detail,
  onShow,
  owner,
  state,
}: {
  detail: TribesPlotDetail;
  // The tiles to outline on the map: those of the resource under the pointer or the focus. Null once the pointer and
  // the focus have left the key.
  onShow?: (rects: Rect[] | null) => void;
  owner?: Tribe;
  state: TribesState;
}) => {
  const [pointed, setPointed] = useState<string | null>(null);
  const {catalog} = state;
  const rows = groundRows(detail, catalog);
  // A sea plot has no ground to speak of: its fish are in the water
  const sea = detail.plot.terrain === 'sea';
  const told = rows.some((row) => row.supply);
  const viewerCountry = state.viewer?.tribe_id ?? null;

  const handlePoint = (resource: string | null) => {
    setPointed(resource);
    onShow?.(resource ? groundRects(detail, catalog, resource) : null);
  };

  if (!rows.length) return null;

  // Why the amounts are missing, for a plot the viewer's country does not hold
  let note = '';
  if (told) note = 'Point at a resource, or tap it, to find it on the map.';
  else if (owner && owner.id !== viewerCountry) note = `Only citizens of ${owner.name} are told how much is left.`;
  else if (!owner)
    note =
      viewerCountry === null
        ? 'Only citizens of the country that holds a plot are told how much is left.'
        : 'How much is left is told once your country holds this plot.';

  return (
    <G.Ground aria-label={sea ? 'What the water holds' : 'What the ground holds'}>
      <G.GroundHead>
        <h3>{sea ? 'In the water' : 'In the ground'}</h3>
        {note && <G.GroundNote>{note}</G.GroundNote>}
      </G.GroundHead>
      <G.Rows $bare={!told}>
        {rows.map((row) =>
          row.supply ? (
            <Supply
              catalog={catalog}
              key={row.resource}
              onPoint={handlePoint}
              pointed={pointed === row.resource}
              row={row}
              state={state}
              supply={row.supply}
            />
          ) : (
            <G.Row
              $bare
              $pointed={pointed === row.resource}
              key={row.resource}
              onMouseEnter={() => handlePoint(row.resource)}
              onMouseLeave={() => handlePoint(null)}
            >
              <G.Top>
                <Tile resource={row.resource} terrain={row.terrain} />
                <G.Name>{label(row.resource)}</G.Name>
                <G.Tiles>{plural(row.tiles, 'tile')}</G.Tiles>
              </G.Top>
            </G.Row>
          ),
        )}
      </G.Rows>
    </G.Ground>
  );
};

export default Ground;
