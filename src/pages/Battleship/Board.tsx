import {Fragment, useEffect, useRef, useState} from 'react';

import {Cell, Ship, Shot} from 'types/battleship';

import * as S from './Styles';
import {canPlaceShip, cellLabel, describeScan, shipCells} from './utils';

const CELL_LABELS: Record<S.CellState, string> = {
  hit: 'fish spotted',
  miss: 'open water',
  ship: 'hidden fish',
  sunk: 'shoal mapped',
  water: 'water',
};

interface Props {
  disabled?: boolean;
  label: string;
  onSelect?: (cell: Cell) => void;
  placement?: Pick<Ship, 'id' | 'orientation'>;
  pulseReady?: boolean;
  selected?: Cell | null;
  ships?: Ship[];
  shots?: Shot[];
  subtitle?: string;
}

const Board = ({
  disabled = false,
  label,
  onSelect,
  placement,
  pulseReady,
  selected,
  ships = [],
  shots = [],
  subtitle,
}: Props) => {
  const [effects, setEffects] = useState<Shot[]>([]);
  const [hovered, setHovered] = useState<Cell | null>(null);
  const previousShots = useRef(new Set(shots.map(cellLabel)));
  const latest = effects[effects.length - 1];
  const occupied = new Set(ships.flatMap(shipCells).map(cellLabel));
  const preview = placement && hovered ? {...placement, ...hovered} : null;
  const previewCells = new Set(preview ? shipCells(preview).map(cellLabel) : []);
  const previewValid = preview ? canPlaceShip(preview, ships) : true;
  const shotMap = new Map(shots.map((shot) => [cellLabel(shot), shot]));
  const pulseCenter = pulseReady && hovered && !shotMap.has(cellLabel(hovered)) ? hovered : null;
  const sunk = new Set(
    ships
      .filter((ship) =>
        shipCells(ship).every((cell) => {
          const shot = shotMap.get(cellLabel(cell));
          return shot && shot.result !== 'miss';
        }),
      )
      .flatMap(shipCells)
      .map(cellLabel),
  );

  useEffect(() => {
    const added = shots.filter((shot) => !previousShots.current.has(cellLabel(shot)));
    previousShots.current = new Set(shots.map(cellLabel));
    if (added.length) setEffects((current) => [...current, ...added]);
  }, [shots]);

  useEffect(() => {
    if (!effects.length) return undefined;
    const timer = setTimeout(() => setEffects([]), 1500);
    return () => clearTimeout(timer);
  }, [effects]);

  return (
    <S.BoardFrame>
      <S.BoardTitle>
        <h2>{label}</h2>
        <span>{subtitle}</span>
      </S.BoardTitle>
      <S.BoardGrid
        aria-label={label}
        onBlur={() => setHovered(null)}
        onMouseLeave={() => setHovered(null)}
        role="group"
      >
        <span />
        {Array.from({length: 10}, (_, column) => (
          <S.BoardLabel key={column}>{column + 1}</S.BoardLabel>
        ))}
        {Array.from({length: 10}, (_, row) => (
          <Fragment key={row}>
            <S.BoardLabel>{String.fromCharCode(65 + row)}</S.BoardLabel>
            {Array.from({length: 10}, (__, column) => {
              const cell = {row, column};
              const coordinate = cellLabel(cell);
              const shot = shotMap.get(coordinate);
              const state: S.CellState = sunk.has(coordinate)
                ? 'sunk'
                : (shot?.result ?? (occupied.has(coordinate) ? 'ship' : 'water'));
              const pulseNeighbor =
                !!pulseCenter && Math.max(Math.abs(pulseCenter.row - row), Math.abs(pulseCenter.column - column)) === 1;
              const count = shot?.nearby;
              const clue = count === undefined ? '' : `, ${count} fish nearby`;
              const isSelected = selected?.row === row && selected.column === column;
              const effect = effects.find((event) => cellLabel(event) === coordinate);
              return (
                <S.Cell
                  $aim={!placement && !!onSelect}
                  $invalid={previewCells.has(coordinate) && !previewValid}
                  $preview={previewCells.has(coordinate)}
                  $pulseNeighbor={pulseNeighbor}
                  $selected={isSelected}
                  $state={state}
                  aria-label={`${coordinate}: ${CELL_LABELS[state]}${clue}${isSelected ? ', selected' : ''}`}
                  aria-pressed={placement ? isSelected : undefined}
                  disabled={disabled || !onSelect || (!placement && !!shot)}
                  key={column}
                  onClick={() => onSelect?.(cell)}
                  onFocus={() => setHovered(cell)}
                  onMouseEnter={() => setHovered(cell)}
                  type="button"
                >
                  {state === 'miss' && count === undefined && <span aria-hidden="true">•</span>}
                  {state !== 'water' && state !== 'miss' && (
                    <svg aria-hidden="true" fill="currentColor" viewBox="0 0 28 20" width="78%">
                      <path d="M2 2 9 8Q18 -2 27 10Q18 22 9 12L2 18 4 10Z" />
                      <circle cx="21" cy="9" fill="#072335" r="1.4" />
                    </svg>
                  )}
                  {count !== undefined && <S.PulseCount aria-hidden="true">{count}</S.PulseCount>}
                  {effect && (
                    <S.ShotEffect $result={effect.result} aria-hidden="true" data-shot-effect={effect.result}>
                      <span />
                      <span />
                      <span />
                    </S.ShotEffect>
                  )}
                </S.Cell>
              );
            })}
          </Fragment>
        ))}
      </S.BoardGrid>
      <S.ShotReport aria-live="polite">{latest && `${cellLabel(latest)} · ${describeScan(latest)}`}</S.ShotReport>
      <S.Legend>
        <span>
          <S.Swatch $state="miss" aria-hidden="true" />
          Open water
        </span>
        <span>
          <S.Swatch $state="hit" aria-hidden="true" />
          Fish spotted
        </span>
        <span>
          <S.Swatch $state="sunk" aria-hidden="true" />
          Shoal mapped
        </span>
        {shots.some((scan) => scan.nearby !== undefined) && <span>Numbers count adjacent fish</span>}
        {occupied.size > sunk.size && (
          <span>
            <S.Swatch $state="ship" aria-hidden="true" />
            Hidden fish
          </span>
        )}
      </S.Legend>
    </S.BoardFrame>
  );
};

export default Board;
