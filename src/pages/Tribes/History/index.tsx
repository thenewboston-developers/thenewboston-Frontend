import {memo} from 'react';

import ShareResult from 'components/GameShare/ShareResult';
import {TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import CareerResult from '../Career/CareerResult';
import {targetName} from '../Combat/capital';
import Forecast from '../Combat/Forecast';
import {count, date, label, tribeName} from '../common';
import EmptyState from '../components/EmptyState';
import Flag from '../components/Flag';

import {AWARD_KINDS, wonAwards} from './awardKinds';
import Awards from './Awards';
import {podiumSteps} from './podium';
import {decidingFigure, placedBy, plotTiebreak, signed, standingsFor, tiebreakRule} from './standings';
import * as S from './Styles';

const StandingsTable = ({go, state, tribe}: Pick<TribesPanelProps, 'go' | 'state' | 'tribe'>) => {
  const standings = standingsFor(state);
  const plots = plotTiebreak(standings);
  return (
    <S.Card>
      <h2>{state.tournament.status === 'finished' ? 'Final standings' : 'Running standings'}</h2>
      <S.Muted>
        Score is health taken from rival capitals, weapons and production buildings minus health lost by your own.
        Damage to defenses never counts. {standings.length > 0 && tiebreakRule(plots)}
      </S.Muted>
      {!standings.length ? (
        <S.Muted>Scores appear when the tournament begins.</S.Muted>
      ) : (
        <S.TableScroll>
          <S.Table>
            <thead>
              <tr>
                <th>Rank</th>
                <th>Country</th>
                <th>Score</th>
                <th>Dealt</th>
                <th>Received</th>
                {plots && (
                  <>
                    {plots === 'new_plots' ? (
                      <th title="Land and sea plots claimed since kickoff. Starting plots are excluded.">New plots</th>
                    ) : (
                      <th title="Plots of land and sea the country holds, including starting plots.">Land held</th>
                    )}
                    <th title="Units of goods gathered, made or crafted since kickoff.">Goods produced</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {standings.map((row) => {
                const country = state.tribes.find((entry) => entry.id === row.tribe_id);
                const placed = placedBy(row);
                return (
                  <S.Standing $own={row.tribe_id === tribe?.id} key={row.tribe_id}>
                    <td>#{row.rank}</td>
                    <td>
                      <S.Side>
                        <Flag code={country?.country_code} name={row.name} size={24} />
                        <div>
                          {row.name}
                          {placed && <small>{placed}</small>}
                        </div>
                      </S.Side>
                    </td>
                    <td>
                      <S.Score $positive={row.score >= 0}>{signed(row.score)}</S.Score>
                    </td>
                    <td>{count(row.outgoing)}</td>
                    <td>{count(row.incoming)}</td>
                    {plots && (
                      <>
                        <S.Decider $decides={row.decided_by === plots}>{count(row[plots])}</S.Decider>
                        <S.Decider $decides={row.decided_by === 'production'}>{count(row.production)}</S.Decider>
                      </>
                    )}
                  </S.Standing>
                );
              })}
            </tbody>
          </S.Table>
        </S.TableScroll>
      )}
      {go && (
        <S.Button $secondary onClick={() => go('history')} type="button">
          Open war log
        </S.Button>
      )}
    </S.Card>
  );
};

export const Standings = memo(StandingsTable);

const History = ({go, state, tribe}: TribesPanelProps) => {
  const attacks = [...(state.attacks ?? [])].sort(
    (a, b) => Date.parse(b.launched_at) - Date.parse(a.launched_at) || b.id - a.id,
  );
  const standings = standingsFor(state);
  const finished = state.tournament.status === 'finished';
  const own = standings.find((row) => row.tribe_id === tribe?.id);
  const shared = own && standings.some((row) => row.rank === own.rank && row.tribe_id !== own.tribe_id);
  const won = wonAwards(state.awards);
  const produced = Object.entries(state.viewer?.production ?? {}).sort(([, a], [, b]) => b - a);
  return (
    <S.Stack>
      {finished && (
        <S.Card $dark>
          <S.PanelTitle>
            <div>
              <S.Eyebrow $light>Tournament complete</S.Eyebrow>
              <h2>The final standings</h2>
            </div>
            <ShareResult
              detail={
                own
                  ? `My country ${shared ? 'tied for' : 'finished'} #${own.rank} of ${standings.length} · ${signed(own.score)} net damage`
                  : 'Final standings'
              }
              game="tribes"
              matchPath={`/tribes/tournaments/${state.tournament.id}/history`}
              outcome={own?.rank === 1 && !shared ? 'win' : 'complete'}
            />
          </S.PanelTitle>
          <S.Muted $dark>
            The tournament has ended. Every attack that landed before the clock stopped is included.
          </S.Muted>
          {won.length > 0 && (
            <S.Honors aria-label="Awards you won">
              <span>You won</span>
              {won.map((award) => (
                <S.Honor key={award.key}>
                  <ItemIcon item={AWARD_KINDS[award.key].icon} size={20} />
                  {AWARD_KINDS[award.key].title}
                  {award.winners > 1 && <small>shared</small>}
                </S.Honor>
              ))}
            </S.Honors>
          )}
          <S.Podium>
            {podiumSteps(standings).map(({rank, rows}) => (
              <S.Step $rank={rank} $size={rows.length} aria-label={`Rank ${rank}`} key={rank} role="group">
                <S.Winners>
                  {rows.map((row) => (
                    <S.Winner key={row.tribe_id}>
                      <Flag
                        code={state.tribes.find((entry) => entry.id === row.tribe_id)?.country_code}
                        name={row.name}
                        size={rank === 1 ? 66 : 52}
                      />
                      <strong>{row.name}</strong>
                    </S.Winner>
                  ))}
                </S.Winners>
                <S.StepScore $shared={rows.length > 1}>
                  {rows.length > 1 ? `Tied at ${signed(rows[0].score)} net` : `${signed(rows[0].score)} net`}
                  {rows.length === 1 && decidingFigure(rows[0]) && <span>{decidingFigure(rows[0])}</span>}
                </S.StepScore>
                <S.Pedestal $rank={rank}>{rank}</S.Pedestal>
              </S.Step>
            ))}
          </S.Podium>
        </S.Card>
      )}
      {finished && <CareerResult career={state.career} />}
      <Standings state={state} tribe={tribe} />
      {finished && <Awards state={state} />}
      <S.Card>
        <h2>War log</h2>
        <S.Muted>
          Every attack, newest launch first. The result records the defenses and target as they stood when it arrived.
        </S.Muted>
        {!attacks.length && (
          <EmptyState scene="truce" title="No attacks have landed">
            Attacks in flight are visible on Military and the world map.
          </EmptyState>
        )}
        {attacks.map((attack) => (
          <S.Card key={attack.id}>
            <h3>
              {tribeName(state, attack.attacker_id)} → {tribeName(state, attack.target_tribe_id)}
            </h3>
            <S.Muted>
              {targetName(attack.target_item)} · {date(attack.lands_at)} · attack #{attack.id}
            </S.Muted>
            <p>Sent: {attack.weapons.map((weapon) => `${label(weapon.item)} (${count(weapon.damage)})`).join(' + ')}</p>
            <S.Badge>
              {attack.status === 'in_flight' ? 'In flight · current forecast' : 'Landed · final result'}
            </S.Badge>
            <Forecast forecast={attack.result ?? attack.forecast} />
            {go && (
              <S.Button
                $secondary
                onClick={() => go(`world?plot=${attack.target_plot_id}&target=${attack.target_id}`)}
                type="button"
              >
                Open target plot
              </S.Button>
            )}
          </S.Card>
        ))}
      </S.Card>
      {state.viewer && (
        <S.Card>
          <h2>What you produced</h2>
          <S.Cards $min={190}>
            {produced.map(([item, quantity]) => (
              <S.Tile key={item}>
                <ItemIcon item={item} size={36} />
                <div>
                  <span>{label(item)}</span>
                  <strong>{count(quantity)}</strong>
                </div>
              </S.Tile>
            ))}
          </S.Cards>
        </S.Card>
      )}
    </S.Stack>
  );
};

export default History;
