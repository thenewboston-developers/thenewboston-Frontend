// The key to a plot's ground, under the plot map: every resource that lies in it, standing on a tile in the colour the
// map draws its ground in. Citizens of the country that holds the plot are also told how much is left of what each
// resource began with, how fast it grows back, and who and what is drawing on it right now. A resource's bar has a
// part for each of its deposits, and pointing at the resource or at one part outlines those tiles on the map.
// Everyone else sees which resources the ground holds and on how many tiles, which the map shows anyway.

import {useState} from 'react';
import {Hand, Mountain, Sprout, Users} from 'lucide-react';

import {Tribe, TribesDeposit, TribesPlotDetail, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, duration, label, memberAvatar, memberName, plural} from '../common';
import PlayerAvatar from '../components/PlayerAvatar';
import {PLOT_TILES} from '../IsoMap/placement';
import {TERRAIN_COLORS} from '../IsoMap/scenes/terrain';
import {Rect} from '../IsoMap/scenes/types';
import * as S from '../Styles';
import useBarTip, {BarPointer} from '../useBarTip';

import * as G from './Styles';
import {
  amount,
  buildingsText,
  depositPlace,
  depositRects,
  emptyIn,
  fullness,
  GroundRow,
  groundRows,
  GroundSupply,
  harvesterOf,
  hourly,
  supplyLevel,
} from './supply';

type Catalog = TribesState['catalog'];

// The most pictures of gatherers a resource shows before it only counts them
const FACES = 3;

// "81%", and never "0%" while something is left
const percent = (supply: {capacity: number; remaining: number}) => {
  const share = Math.floor(fullness(supply) * 100);
  return share === 0 && supply.remaining >= 1 ? 'under 1%' : `${share}%`;
};

const names = (state: TribesState, ids: number[]) => {
  const viewer = state.viewer?.id;
  return ids.map((id) => (id === viewer ? 'you' : memberName(state, id)));
};

// "a quarry" but "an oil well"
const withArticle = (name: string, capital = false) => {
  const article = /^[aeiou]/.test(name) ? 'an' : 'a';
  return `${capital ? article.replace('a', 'A') : article} ${name}`;
};

// "2 gatherers and 1 lumber camp": who and what draws on a deposit
const drawnBy = (catalog: Catalog, deposit: Pick<TribesDeposit, 'buildings' | 'gatherers' | 'resource'>) =>
  [
    deposit.gatherers.length ? plural(deposit.gatherers.length, 'gatherer') : '',
    deposit.buildings ? buildingsText(catalog, deposit.resource, deposit.buildings) : '',
  ]
    .filter(Boolean)
    .join(' and ');

// What a screen reader is told about a resource's bar, which a pointer reads part by part
const barText = (supply: GroundSupply, grid: number) =>
  supply.deposits.length === 1
    ? `${amount(supply.remaining)} of ${count(supply.capacity)} left`
    : `${supply.deposits.length} deposits. ${supply.deposits
        .map(
          (deposit) =>
            `${depositPlace(deposit, grid)}: ${amount(deposit.remaining)} of ${count(deposit.capacity)}${
              deposit.by_hand ? ', gathered by hand' : ''
            }`,
        )
        .join('; ')}`;

// A tile of the ground with the resource's icon standing on it
const Tile = ({resource, terrain}: {resource: string; terrain: string}) => (
  <G.GroundTile>
    <svg aria-hidden height={23} viewBox="0 0 40 23" width={40}>
      <path d="M1 10 20 19v3.5L1 13.5Z" fill="#7a5a3c" />
      <path d="M39 10 20 19v3.5l19-9Z" fill="#614730" />
      <path d="M20 1 39 10 20 19 1 10Z" fill={TERRAIN_COLORS[terrain] ?? TERRAIN_COLORS.grass} />
    </svg>
    <ItemIcon item={resource} size={24} />
  </G.GroundTile>
);

const Supply = ({
  catalog,
  grid,
  onPoint,
  pointed,
  row,
  state,
  supply,
}: {
  catalog: Catalog;
  grid: number;
  // The pointer or the focus is on the resource, or on one of its deposits. Null once it has left.
  onPoint: (resource: string | null, deposit?: TribesDeposit) => void;
  pointed: boolean;
  row: GroundRow;
  state: TribesState;
  supply: GroundSupply;
}) => {
  const tip = useBarTip();
  // The one deposit a gather on the plot works
  const hand = supply.deposits.find((deposit) => deposit.by_hand);
  const harvester = label(harvesterOf(catalog, row.resource) ?? 'building').toLowerCase();
  const name = label(row.resource);
  const several = supply.deposits.length > 1;
  const working = names(state, supply.gatherers);

  const renderTip = (pointer: BarPointer) => {
    const deposit = pointer.part === undefined ? undefined : supply.deposits[Number(pointer.part)];
    // The thin gaps between the parts belong to no deposit, so there the tip speaks for all of them
    if (!deposit)
      return (
        <>
          <S.TipLabel>
            {name} · {plural(supply.deposits.length, 'deposit')}
          </S.TipLabel>
          <S.TipTitle>
            {amount(supply.remaining)} of {count(supply.capacity)} left
          </S.TipTitle>
        </>
      );
    const seconds = emptyIn(deposit);
    const by = drawnBy(catalog, deposit);
    return (
      <>
        <S.TipLabel>
          {name} deposit · {depositPlace(deposit, grid)}
        </S.TipLabel>
        <S.TipTitle>
          {amount(deposit.remaining)} of {count(deposit.capacity)} left
        </S.TipTitle>
        <S.TipLine>
          {deposit.renewable ? `Grows back ${hourly(deposit.regrowth)} an hour` : 'Does not grow back'}
        </S.TipLine>
        {deposit.draw > 0 && (
          <S.TipLine>
            {by ? `${by}: ` : ''}
            {hourly(deposit.draw)} an hour taken
          </S.TipLine>
        )}
        {seconds !== null && <S.TipLine>Empty in about {duration(seconds)} at this pace</S.TipLine>}
        {several && (
          <S.TipLine>
            {deposit.by_hand
              ? 'Gathering by hand works this deposit.'
              : `Not gathered by hand. ${withArticle(harvester, true)} on or beside it draws from it.`}
          </S.TipLine>
        )}
      </>
    );
  };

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
        <G.Name>
          <strong>{name}</strong>
          <small>
            {plural(row.tiles, 'tile')}
            {several ? ` in ${count(supply.deposits.length)} deposits` : ''}
          </small>
        </G.Name>
      </G.Top>
      <G.Amount>
        <b>{amount(supply.remaining)}</b>
        <span>
          {supply.renewable ? 'of' : 'left of'} {count(supply.capacity)}
        </span>
        <span>{percent(supply)}</span>
      </G.Amount>
      <G.Bar
        {...tip.bar}
        aria-label={barText(supply, grid)}
        onMouseLeave={() => {
          tip.bar.onMouseLeave();
          onPoint(row.resource);
        }}
        role="img"
      >
        {supply.deposits.map((deposit, index) => (
          <G.BarPart
            data-part={index}
            key={`${deposit.x}:${deposit.y}`}
            onMouseEnter={() => onPoint(row.resource, deposit)}
            style={{flexGrow: Math.max(1, deposit.capacity)}}
          >
            <G.BarFill
              $level={supplyLevel(deposit)}
              $renewable={deposit.renewable}
              style={{width: `${fullness(deposit) * 100}%`}}
            />
          </G.BarPart>
        ))}
        {tip.renderTip(renderTip)}
      </G.Bar>
      <G.Facts>
        {supply.renewable ? (
          <G.Fact>
            <Sprout aria-hidden size={14} />
            <span>
              Grows back <b>{hourly(supply.regrowth)}</b> an hour
            </span>
          </G.Fact>
        ) : (
          <G.Fact>
            <Mountain aria-hidden size={14} />
            <span>Does not grow back</span>
          </G.Fact>
        )}
        {/* Gathering works one deposit of a resource, so with several the bar's first part is all a gatherer reaches */}
        {several && hand && (
          <G.Fact
            onMouseEnter={() => onPoint(row.resource, hand)}
            onMouseLeave={() => onPoint(row.resource)}
            title={`Gathering by hand works one deposit of a resource. The rest of the ${name.toLowerCase()} here is reached by ${withArticle(harvester)} on or beside it.`}
          >
            <Hand aria-hidden size={14} />
            <span>
              <b>{amount(hand.remaining)}</b> left to gather by hand
            </span>
          </G.Fact>
        )}
        <G.Fact $quiet={!supply.gatherers.length && !supply.buildings}>
          {supply.gatherers.length ? (
            <>
              <G.Avatars>
                {supply.gatherers.slice(0, FACES).map((id) => (
                  <PlayerAvatar avatar={memberAvatar(state, id)} key={id} name={memberName(state, id)} size={20} />
                ))}
              </G.Avatars>
              <span title={working.join(', ')}>
                <b>{count(supply.gatherers.length)}</b> gathering
              </span>
            </>
          ) : (
            <>
              <Users aria-hidden size={14} />
              <span>No one gathering</span>
            </>
          )}
          {supply.buildings > 0 && (
            <>
              <G.FactBreak aria-hidden>·</G.FactBreak>
              <span>{buildingsText(catalog, row.resource, supply.buildings)}</span>
            </>
          )}
          {supply.draw > 0 && (
            <>
              <G.FactBreak aria-hidden>·</G.FactBreak>
              <span>
                <b>{hourly(supply.draw)}</b> an hour taken
              </span>
            </>
          )}
        </G.Fact>
      </G.Facts>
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
  // The tiles to outline on the map: the deposits of the resource under the pointer or the focus, or the one deposit
  // under the pointer. Null once the pointer and the focus have left the key.
  onShow?: (rects: Rect[] | null) => void;
  owner?: Tribe;
  state: TribesState;
}) => {
  const [pointed, setPointed] = useState<string | null>(null);
  const {catalog} = state;
  const grid = detail.tile_size || PLOT_TILES;
  const rows = groundRows(detail, catalog);
  // A sea plot has no ground to speak of: its fish are in the water
  const sea = detail.plot.terrain === 'sea';
  const told = rows.some((row) => row.supply);
  const viewerCountry = state.viewer?.tribe_id ?? null;

  const handlePoint = (resource: string | null, deposit?: TribesDeposit) => {
    setPointed(resource);
    const supply = rows.find((row) => row.resource === resource)?.supply;
    onShow?.(supply ? depositRects(deposit ? [deposit] : supply.deposits) : null);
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
              grid={grid}
              key={row.resource}
              onPoint={handlePoint}
              pointed={pointed === row.resource}
              row={row}
              state={state}
              supply={row.supply}
            />
          ) : (
            <G.Row $bare $pointed={false} key={row.resource}>
              <G.Top>
                <Tile resource={row.resource} terrain={row.terrain} />
                <G.Name>
                  <strong>{label(row.resource)}</strong>
                  <small>{plural(row.tiles, 'tile')}</small>
                </G.Name>
              </G.Top>
            </G.Row>
          ),
        )}
      </G.Rows>
    </G.Ground>
  );
};

export default Ground;
