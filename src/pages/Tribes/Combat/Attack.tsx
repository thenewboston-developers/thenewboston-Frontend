import {useEffect, useMemo, useState} from 'react';

import {checkTribesAttack} from 'api/tribes';
import {TribesAttackForecast, TribesBuilding, TribesPanelProps, TribesPlot, TribesState} from 'types/tribes';

import {count, date, distance, duration, label, tribeName} from '../common';
import {isOperational} from '../Military/model';
import * as S from '../Styles';
import {errorMessage} from '../useTribes';

import {CAPITAL} from './capital';
import Forecast from './Forecast';
import Health from './Health';
import {goods} from './Recovery';

export const weaponsInRange = (state: TribesState, plot: TribesPlot) =>
  state.units.filter((unit) => {
    const weapon = state.catalog.units[unit.item];
    const origin = state.plots.find((entry) => entry.id === unit.plot_id);
    return (
      unit.tribe_id === state.viewer?.tribe_id &&
      weapon &&
      origin &&
      isOperational(unit) &&
      (weapon.unlimited_range || distance(origin, plot) <= weapon.range)
    );
  });

const Attack = ({
  act,
  busy,
  canPlay,
  now,
  plot,
  state,
  target,
  tribe,
}: TribesPanelProps & {
  plot: TribesPlot;
  target: TribesBuilding;
}) => {
  const [answer, setAnswer] = useState<{key: string; forecast?: TribesAttackForecast; error?: string} | null>(null);
  const [opened, setOpened] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [version, setVersion] = useState(0);
  const choices = useMemo(() => weaponsInRange(state, plot), [plot, state]);
  const eligible = selected.filter((id) => choices.some((unit) => unit.id === id));
  const leader = !!tribe && tribe.leader_id === state.viewer?.id;
  const key =
    opened && eligible.length
      ? JSON.stringify([state.tournament.id, target.id, eligible, state.server_time, version])
      : null;
  const forecast = answer?.key === key ? answer?.forecast : undefined;
  const problem = answer?.key === key ? answer?.error : undefined;

  useEffect(() => {
    if (!key) return undefined;
    const controller = new AbortController();
    const [tournamentId, targetId, ids] = JSON.parse(key);
    checkTribesAttack(tournamentId, targetId, ids, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setAnswer({key, forecast: result});
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setAnswer({key, error: errorMessage(failure)});
      });
    return () => controller.abort();
  }, [key]);

  if (!canPlay || !leader || plot.tribe_id === tribe?.id || !target.targetable) return null;
  return (
    <S.Stack>
      <S.Button aria-expanded={opened} onClick={() => setOpened((value) => !value)} type="button">
        {opened ? 'Close attack plan' : 'Plan attack'}
      </S.Button>
      {opened && (
        <section aria-label="Plan attack">
          <h3>Attack {target.item === CAPITAL ? 'the capital' : label(target.item).toLowerCase()}</h3>
          <S.Hint>
            {tribeName(state, plot.tribe_id)} · Choose the weapons to send. Travel takes two hours per plot, and all
            arrive with the furthest weapon.
          </S.Hint>
          {target.item === CAPITAL && (
            <S.Hint>A capital is never repaired, so every point of health it loses stays in your score.</S.Hint>
          )}
          {!choices.length && <S.Hint>No armed weapons in range. Re-arm or move a weapon closer.</S.Hint>}
          {choices.map((unit) => (
            <S.Row key={unit.id}>
              <label>
                <input
                  checked={eligible.includes(unit.id)}
                  onChange={() => {
                    setSelected((current) =>
                      current.includes(unit.id) ? current.filter((id) => id !== unit.id) : [...current, unit.id],
                    );
                  }}
                  type="checkbox"
                />{' '}
                {label(unit.item)} #{unit.id} · {count(state.catalog.units[unit.item].damage)} damage
              </label>
              <Health compact entity={unit} name={label(unit.item)} />
            </S.Row>
          ))}
          {!!key && !forecast && !problem && <S.Hint role="status">Checking the current forecast…</S.Hint>}
          {problem && (
            <>
              <S.Hint role="alert">{problem}</S.Hint>
              <S.Button $secondary onClick={() => setVersion((value) => value + 1)} type="button">
                Retry forecast
              </S.Button>
            </>
          )}
          {forecast && (
            <>
              <p>
                Travel takes {duration(forecast.distance * 2 * 3600)} ·{' '}
                {date(new Date(now + forecast.distance * 2 * 3600000).toISOString())}
              </p>
              <Forecast forecast={forecast} />
              <S.Hint>Ammunition to fire these again: {goods(forecast.ammunition)}.</S.Hint>
              <S.Hint>
                This is exact for the plot as it stands. Repairs, new defenses and earlier attacks can change the result
                before landing. A launched attack cannot be recalled.
              </S.Hint>
            </>
          )}
          <S.Button
            disabled={busy || !forecast}
            onClick={async () => {
              if (!forecast) return;
              if (await act('launch_attack', {target_id: target.id, unit_ids: eligible})) {
                setOpened(false);
                setSelected([]);
              }
            }}
            type="button"
          >
            Launch attack
          </S.Button>
        </section>
      )}
    </S.Stack>
  );
};

export default Attack;
