import {ArrowRight, Medal, ScrollText, Shield, Swords, Target, Trophy} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, label, memberName, tribeName} from '../common';
import AnimatedNumber from '../components/AnimatedNumber';
import EmptyState from '../components/EmptyState';
import Flag from '../components/Flag';

import {isTied, podiumSteps} from './podium';
import * as S from './Styles';

const signed = (score: number) => `${score > 0 ? '+' : ''}${count(score)}`;

const History = ({state, tribe}: TribesPanelProps) => {
  const standings = state.battle?.standings ?? [];
  const result = standings.find((row) => row.tribe_id === tribe?.id);
  const team = (id: number) => state.tribes.find((entry) => entry.id === id);
  const strongest = Math.max(1, ...standings.map((row) => Math.max(row.outgoing, row.raw_incoming)));
  const heaviest = Math.max(1, ...(state.battle?.attacks.map((attack) => attack.raw_damage) ?? []));
  return (
    <S.Stack>
      <S.Card $dark>
        <S.Intro>
          <S.Eyebrow $light>
            <Trophy size={14} /> Tournament {state.tournament.id} / The Great War
          </S.Eyebrow>
          <h2>{state.battle ? 'The decisions. The damage. The history.' : 'Every decision. One final battle.'}</h2>
          <S.Muted $dark style={{marginBottom: 0}}>
            Final score = effective damage dealt − effective damage received. Defense absorbs incoming damage
            proportionally across attackers. Equal scores share a rank.
          </S.Muted>
        </S.Intro>
        {!state.battle ? (
          <EmptyState dark scene="podium" title="The podium is waiting">
            The final leaderboard appears when this tournament ends. Open a finished tournament from the tournament list
            to revisit its story.
          </EmptyState>
        ) : (
          <S.Podium>
            {podiumSteps(standings).map(({rank, rows}) => (
              <S.Step $rank={rank} $size={rows.length} aria-label={`Rank ${rank}`} key={rank} role="group">
                <S.Winners>
                  {rows.map((row) => {
                    const entry = team(row.tribe_id);
                    return (
                      <S.Winner key={row.tribe_id}>
                        <Flag code={entry?.country_code} name={entry?.name ?? row.name} size={rank === 1 ? 66 : 52} />
                        <strong>{row.name}</strong>
                      </S.Winner>
                    );
                  })}
                </S.Winners>
                <S.StepScore $shared={rows.length > 1}>
                  {rows.length > 1 ? `Tied at ${signed(rows[0].score)} net` : `${signed(rows[0].score)} net`}
                </S.StepScore>
                <S.Pedestal $rank={rank}>{rank}</S.Pedestal>
              </S.Step>
            ))}
          </S.Podium>
        )}
      </S.Card>
      {state.battle && (
        <S.Card>
          <S.Eyebrow>
            <Medal size={14} /> Final standings
          </S.Eyebrow>
          <h2>The leaderboard</h2>
          <S.TableScroll>
            <S.Table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Country</th>
                  <th>Dealt</th>
                  <th>Received</th>
                  <th>Blocked</th>
                  <th>Net score</th>
                </tr>
              </thead>
              <tbody>
                {state.battle.standings.map((row) => {
                  const entry = team(row.tribe_id);
                  return (
                    <tr key={row.tribe_id}>
                      <td>
                        <S.Rank $rank={row.rank}>#{row.rank}</S.Rank>
                      </td>
                      <td>
                        <S.Side>
                          <Flag code={entry?.country_code} name={entry?.name ?? row.name} size={30} />
                          <strong>{row.name}</strong>
                        </S.Side>
                      </td>
                      <td style={{minWidth: 110}}>
                        {count(row.outgoing)}
                        <S.Bar $color="#d9573b" $value={(row.outgoing / strongest) * 100} />
                      </td>
                      <td style={{minWidth: 110}}>
                        {count(row.incoming)}
                        <S.Bar $color="#8d978f" $value={(row.incoming / strongest) * 100} />
                      </td>
                      <td>{count(row.blocked)}</td>
                      <td>
                        <S.Score $positive={row.score >= 0}>{signed(row.score)}</S.Score>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </S.Table>
          </S.TableScroll>
        </S.Card>
      )}
      {result && (
        <S.Stats>
          <S.Stat>
            <S.StatIcon $tone="gold">
              <Trophy size={20} />
            </S.StatIcon>
            <div>
              <span>Your country rank</span>
              <strong>#{result.rank}</strong>
              {isTied(standings, result) && <small>tied</small>}
            </div>
          </S.Stat>
          <S.Stat>
            <S.StatIcon $tone="ember">
              <Swords size={20} />
            </S.StatIcon>
            <div>
              <span>Raw incoming damage</span>
              <strong>
                <AnimatedNumber value={result.raw_incoming} />
              </strong>
            </div>
          </S.Stat>
          <S.Stat>
            <S.StatIcon $tone="sky">
              <Shield size={20} />
            </S.StatIcon>
            <div>
              <span>Defense absorbed</span>
              <strong>
                <AnimatedNumber value={result.blocked} />
              </strong>
            </div>
          </S.Stat>
          <S.Stat>
            <S.StatIcon>
              <Target size={20} />
            </S.StatIcon>
            <div>
              <span>Country’s effective damage</span>
              <strong>
                <AnimatedNumber value={result.outgoing} />
              </strong>
            </div>
          </S.Stat>
        </S.Stats>
      )}
      {state.battle && (
        <S.Card>
          <S.Eyebrow>
            <Target size={14} /> Every secret, revealed
          </S.Eyebrow>
          <h2>The targeting reveal</h2>
          <S.Muted>
            Every valid attack under the elected leaders’ control, revealed together. No online advantage at the cutoff.
          </S.Muted>
          {!state.battle.attacks.length ? (
            <EmptyState scene="truce" title="Not a single shot was fired">
              No military units had valid targets at the final cutoff.
            </EmptyState>
          ) : (
            state.battle.attacks.map((attack) => {
              const attacker = team(attack.tribe_id);
              const defender = team(attack.target_id);
              return (
                <S.Attack key={attack.unit_id}>
                  <S.Side>
                    <Flag code={attacker?.country_code} name={attacker?.name} size={30} />
                    <div>
                      <strong>{tribeName(state, attack.tribe_id)}</strong>
                      <small>
                        {attack.controller_id === null ? (
                          `${tribeName(state, attack.tribe_id)} · no elected leader`
                        ) : (
                          <>
                            Leader:{' '}
                            <S.ProfileLink to={`/profile/${attack.controller_id}`}>
                              {memberName(state, attack.controller_id)}
                            </S.ProfileLink>
                          </>
                        )}
                      </small>
                    </div>
                  </S.Side>
                  <ArrowRight size={18} />
                  <S.Side>
                    <Flag code={defender?.country_code} name={defender?.name} size={30} />
                    <strong>{tribeName(state, attack.target_id)}</strong>
                  </S.Side>
                  <S.Damage>
                    {count(attack.effective_damage)}
                    <small>of {count(attack.raw_damage)} landed</small>
                    <S.Bar $color="#d9573b" $value={(attack.effective_damage / heaviest) * 100} />
                  </S.Damage>
                </S.Attack>
              );
            })
          )}
        </S.Card>
      )}
      {state.viewer && (
        <S.Card>
          <S.Eyebrow>
            <ScrollText size={14} /> Your tournament
          </S.Eyebrow>
          <h2>Your economic contribution</h2>
          <S.Muted>Everything you have produced this tournament.</S.Muted>
          {!Object.keys(state.viewer.production).length && (
            <EmptyState scene="camp" title="Nothing produced yet">
              Your completed production will be recorded here.
            </EmptyState>
          )}
          <S.Cards $min={190}>
            {Object.entries(state.viewer.production).map(([item, quantity]) => (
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
