import {ArrowRight, Medal, ScrollText, Shield, Swords, Target, Trophy} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, label, memberName, plural, tribeName} from '../common';
import AnimatedNumber from '../components/AnimatedNumber';
import EmptyState from '../components/EmptyState';
import Flag from '../components/Flag';

import {AWARD_KINDS, ordinal, wonAwards} from './awardKinds';
import Awards from './Awards';
import {clashes, defense, offense, signed, verdict} from './battle';
import {isTied, podiumSteps} from './podium';
import * as S from './Styles';

const History = ({state, tribe}: TribesPanelProps) => {
  const standings = state.battle?.standings ?? [];
  const attacks = state.battle?.attacks ?? [];
  const result = standings.find((row) => row.tribe_id === tribe?.id);
  const team = (id: number) => state.tribes.find((entry) => entry.id === id);
  const strongest = Math.max(1, ...standings.map((row) => Math.max(row.outgoing, row.raw_incoming)));
  const pairs = clashes(attacks, tribe?.id);
  const heaviest = Math.max(1, ...pairs.map((clash) => clash.raw));
  const headline = state.battle ? verdict(standings, result) : null;
  const won = wonAwards(state.awards);
  // What the country's weapons were aimed with, before any defense took its share
  const aimed = attacks.reduce((total, attack) => total + (attack.tribe_id === tribe?.id ? attack.raw_damage : 0), 0);
  const produced = Object.entries(state.viewer?.production ?? {}).sort(([, a], [, b]) => b - a);
  const own = (id: number) => tribe?.id === id && <S.Mine $tone="gold">Your country</S.Mine>;
  return (
    <S.Stack>
      <S.Card $dark>
        <S.Intro>
          <S.Eyebrow $light>
            <Trophy size={14} /> Tournament {state.tournament.id} / The Great War
          </S.Eyebrow>
          <h2>{headline?.title ?? 'Every decision. One final battle.'}</h2>
          <S.Muted $dark style={{marginBottom: 0}}>
            {headline?.note ??
              'Final score = effective damage dealt − effective damage received. Defense absorbs incoming damage ' +
                'proportionally across attackers. Equal scores share a rank.'}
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
      {state.battle && <Awards state={state} />}
      {state.battle && (
        <S.Card>
          <S.Eyebrow>
            <Medal size={14} /> Final standings
          </S.Eyebrow>
          <h2>The leaderboard</h2>
          <S.Muted>
            Net score is the damage a country dealt minus the damage it received, after defenses. Equal scores share a
            rank.
          </S.Muted>
          <S.TableScroll>
            <S.Table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Country</th>
                  <th>Net score</th>
                  <th>Dealt</th>
                  <th>Received</th>
                  <th>Blocked</th>
                </tr>
              </thead>
              <tbody>
                {standings.map((row) => {
                  const entry = team(row.tribe_id);
                  return (
                    <S.Standing $own={row.tribe_id === tribe?.id} key={row.tribe_id}>
                      <td>
                        <S.Rank $rank={row.rank}>#{row.rank}</S.Rank>
                      </td>
                      <td>
                        <S.Side>
                          <Flag code={entry?.country_code} name={entry?.name ?? row.name} size={30} />
                          <strong>{row.name}</strong>
                          {own(row.tribe_id)}
                        </S.Side>
                      </td>
                      <td>
                        <S.Score $positive={row.score >= 0}>{signed(row.score)}</S.Score>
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
                    </S.Standing>
                  );
                })}
              </tbody>
            </S.Table>
          </S.TableScroll>
        </S.Card>
      )}
      {result && (
        <S.Card>
          <S.Eyebrow>
            <Swords size={14} /> Your country’s battle
          </S.Eyebrow>
          <h2>
            How {result.name} scored {signed(result.score)}
          </h2>
          <S.Ledger>
            <S.Sum>
              <strong>
                <AnimatedNumber value={result.outgoing} />
              </strong>
              <span>Damage dealt</span>
            </S.Sum>
            <S.Operator aria-hidden>−</S.Operator>
            <S.Sum>
              <strong>
                <AnimatedNumber value={result.incoming} />
              </strong>
              <span>Damage received</span>
            </S.Sum>
            <S.Operator aria-hidden>=</S.Operator>
            <S.Sum $tone={result.score >= 0 ? 'green' : 'ember'}>
              <strong>{signed(result.score)}</strong>
              <span>
                Net score, {ordinal(result.rank)} place{isTied(standings, result) ? ' (tied)' : ''}
              </span>
            </S.Sum>
          </S.Ledger>
          <S.Reasons>
            <li>
              <Target size={16} />
              {offense(result, aimed)}
            </li>
            <li>
              <Shield size={16} />
              {defense(result)}
            </li>
          </S.Reasons>
        </S.Card>
      )}
      {state.battle && (
        <S.Card>
          <S.Eyebrow>
            <Target size={14} /> Every secret, revealed
          </S.Eyebrow>
          <h2>The targeting reveal</h2>
          <S.Muted>
            Every aim the elected leaders set, revealed together. Each line adds up the weapons one country aimed at
            another. No online advantage at the cutoff.
          </S.Muted>
          {!pairs.length ? (
            <EmptyState scene="truce" title="Not a single shot was fired">
              No military units had valid targets at the final cutoff.
            </EmptyState>
          ) : (
            pairs.map((clash) => {
              const attacker = team(clash.tribe_id);
              const defender = team(clash.target_id);
              return (
                <S.Attack
                  $own={clash.tribe_id === tribe?.id || clash.target_id === tribe?.id}
                  key={`${clash.tribe_id}:${clash.target_id}`}
                >
                  <S.Side>
                    <Flag code={attacker?.country_code} name={attacker?.name} size={30} />
                    <div>
                      <strong>{tribeName(state, clash.tribe_id)}</strong>
                      <small>
                        {clash.controller_id === null ? (
                          `${tribeName(state, clash.tribe_id)} · no elected leader`
                        ) : (
                          <>
                            Leader:{' '}
                            <S.ProfileLink to={`/profile/${clash.controller_id}`}>
                              {memberName(state, clash.controller_id)}
                            </S.ProfileLink>
                          </>
                        )}
                      </small>
                    </div>
                    {own(clash.tribe_id)}
                  </S.Side>
                  <ArrowRight size={18} />
                  <S.Side>
                    <Flag code={defender?.country_code} name={defender?.name} size={30} />
                    <strong>{tribeName(state, clash.target_id)}</strong>
                    {own(clash.target_id)}
                  </S.Side>
                  <S.Damage>
                    {count(clash.landed)}
                    <small>of {count(clash.raw)} landed</small>
                    <S.Weapons>{plural(clash.weapons, 'weapon')}</S.Weapons>
                    <S.Bar
                      $color="#d9573b"
                      $ghost={(clash.raw / heaviest) * 100}
                      $value={(clash.landed / heaviest) * 100}
                    />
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
          <h2>What you produced</h2>
          <S.Muted>Everything you gathered, crafted and built this tournament, the most first.</S.Muted>
          {!produced.length && (
            <EmptyState scene="camp" title="Nothing produced yet">
              Your completed production will be recorded here.
            </EmptyState>
          )}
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
