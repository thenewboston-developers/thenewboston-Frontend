import {useCallback} from 'react';
import {ArrowRight, Eye, Globe, Shield, Swords, Target} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import Activity from '../Activity';
import ItemIcon from '../art/ItemIcon';
import {count, distance, label, plural, tribeName} from '../common';
import Emblem from '../components/Emblem';
import EmptyState from '../components/EmptyState';
import PlayerAvatar from '../components/PlayerAvatar';
import {requestItem} from '../itemRequest';
import Messages from '../Messages';
import {WorkerQueue} from '../Workers';
import {buildOrder} from '../Workers/opening';
import TeammateQueues from '../Workers/Queue/Teammates';
import WorldMap from '../WorldMap';

import * as S from './Styles';

const Dashboard = (props: TribesPanelProps) => {
  const {canPlay, go, now, state, tribe} = props;
  // A move about one thing to build or make opens Production on that thing
  const handleMove = (section: string, item?: string) => {
    if (item) requestItem(item);
    go?.(section);
  };
  const handleOpenWorld = useCallback(() => go?.('world'), [go]);
  const damage = (item: string) => state.catalog.units[item]?.damage ?? 0;
  const threats = state.tribes
    .filter((team) => team.id !== tribe?.id)
    .map((team) => ({
      team,
      damage: state.units
        .filter((unit) => unit.tribe_id === team.id && unit.valid_target_ids.includes(tribe?.id ?? -1))
        .reduce((total, unit) => total + damage(unit.item) * unit.quantity, 0),
    }))
    .filter((entry) => entry.damage > 0)
    .sort((a, b) => b.damage - a.damage);
  const plans = state.units.filter((unit) => unit.tribe_id === tribe?.id && state.catalog.units[unit.item]);
  const powers = state.tribes
    .map((team) => {
      const units = state.units.filter((unit) => unit.tribe_id === team.id);
      return {
        attack: units.reduce((total, unit) => total + damage(unit.item) * unit.quantity, 0),
        defense: units.reduce((total, unit) => total + (state.catalog.defenses[unit.item] ?? 0) * unit.quantity, 0),
        land: state.plots.filter((plot) => plot.tribe_id === team.id).length,
        team,
      };
    })
    .sort((a, b) => b.attack + b.defense - (a.attack + a.defense) || b.land - a.land);

  const working = state.jobs.some(
    (job) => job.user_id === state.viewer?.id && ['working', 'queued'].includes(job.status),
  );
  const untargeted = plans.filter((unit) => unit.controller_id === state.viewer?.id && !unit.target_id).length;
  const frontier = state.plots.filter(
    (plot) =>
      plot.tribe_id === null &&
      !plot.claim &&
      state.plots.some((entry) => entry.tribe_id === tribe?.id && distance(entry, plot) === 1),
  );
  const cheapest = Math.min(...frontier.map((plot) => plot.price));
  const incoming = threats.reduce((total, entry) => total + entry.damage, 0);
  const moves: {action: string; detail: string; icon: string; item?: string; section: string; text: string}[] = [];
  // What to build comes before everything else until the tribe has been through its opening
  const step = buildOrder(state, tribe).find((entry) => entry.stage === 'now');
  if (step)
    moves.push({
      action: step.action.text,
      detail: step.why,
      icon: step.icon,
      item: step.action.item,
      section: step.action.section ?? 'production',
      text: step.headline,
    });
  if (!working)
    moves.push({
      action: 'Queue work',
      detail: 'Queue gathering or a recipe so your work carries on while you are away.',
      icon: 'me',
      section: 'production',
      text: 'You have nothing queued.',
    });
  if (untargeted)
    moves.push({
      action: 'Set targets',
      detail: 'Units without a target sit out the final battle.',
      icon: 'catapult',
      section: 'military',
      text: `${untargeted} of your weapon ${untargeted === 1 ? 'batch has' : 'batches have'} no target.`,
    });
  if (
    frontier.length &&
    !state.plots.some((plot) => plot.claim?.tribe_id === tribe?.id && plot.claim) &&
    (tribe?.treasury ?? 0) >= cheapest
  )
    moves.push({
      action: 'Expand',
      detail: `Settlement needs TNB, lumber, stone, bread and time in your worker queue. Neighboring land starts at ${count(cheapest)} TNB.`,
      icon: 'forest',
      section: 'world',
      text: 'There is land within reach.',
    });
  if (incoming)
    moves.push({
      action: 'Review defenses',
      detail: 'Walls and barricades absorb damage before it counts against you.',
      icon: 'stone_wall',
      section: 'military',
      text: `${count(incoming)} enemy damage can reach your land.`,
    });
  if (!moves.length)
    moves.push({
      action: 'Visit the market',
      detail: 'Build your economy, explore the world, and discuss a plan with your team.',
      icon: 'tnb',
      section: 'market',
      text: 'Everything is in motion.',
    });

  return (
    <S.Stack>
      {tribe && (
        <S.Card $dark>
          <S.Briefing>
            <Emblem color={tribe.color} emblem={tribe.emblem} image={tribe.emblem_image} size={52} />
            <div>
              <S.Eyebrow $light style={{marginBottom: 2}}>
                {tribe.name}
              </S.Eyebrow>
              <h2>Make your next hour count.</h2>
            </div>
          </S.Briefing>
          <S.Moves>
            {moves.slice(0, 4).map((move) => (
              <S.Move key={move.text}>
                <span>
                  {move.icon === 'me' ? (
                    <PlayerAvatar avatar={state.viewer?.avatar} name={state.viewer?.username ?? '?'} size={32} />
                  ) : (
                    <ItemIcon item={move.icon} size={32} />
                  )}
                </span>
                <div>
                  <strong>{move.text}</strong>
                  <small>{move.detail}</small>
                </div>
                {canPlay && (
                  <S.Button $size="small" $variant="accent" onClick={() => handleMove(move.section, move.item)}>
                    {move.action} <ArrowRight size={14} />
                  </S.Button>
                )}
              </S.Move>
            ))}
          </S.Moves>
        </S.Card>
      )}
      {tribe && <Messages {...props} />}
      <S.Grid>
        <S.Stack>
          {!!state.plots.length && (
            <S.Card $dark $flush>
              <S.PanelTitle style={{margin: 0, padding: '18px 20px 12px'}}>
                <div>
                  <S.Eyebrow $light>
                    <Globe size={14} /> The world today
                  </S.Eyebrow>
                  <h2>
                    {plural(state.plots.length, 'plot')}, {plural(state.tribes.length, 'tribe')}
                  </h2>
                </div>
                <S.Button $size="small" $variant="accent" onClick={handleOpenWorld}>
                  Open the map <ArrowRight size={14} />
                </S.Button>
              </S.PanelTitle>
              <div style={{padding: '0 10px 10px'}}>
                <WorldMap compact onSelect={handleOpenWorld} state={state} tribe={tribe} />
              </div>
            </S.Card>
          )}
          {tribe && <WorkerQueue {...props} />}
          <TeammateQueues state={state} tribe={tribe} />
          {tribe && <Activity now={now} state={state} />}
        </S.Stack>
        <S.Stack>
          <S.Card>
            <S.Eyebrow>
              <Swords size={14} /> Balance of power
            </S.Eyebrow>
            <h2>Powers of the world</h2>
            <S.Muted>Armies are public. What they are aimed at is not.</S.Muted>
            {!powers.length && (
              <EmptyState scene="banners" title="No banners raised yet">
                Tribes appear here once the organizer assigns players to them.
              </EmptyState>
            )}
            {powers.map(({attack, defense, land, team}) => (
              <S.Power $own={team.id === tribe?.id} key={team.id}>
                <Emblem color={team.color} emblem={team.emblem} image={team.emblem_image} size={30} />
                <div>
                  <strong>{team.name}</strong>
                  <small>
                    {plural(team.members.length, 'player')} · {plural(land, 'plot')}
                  </small>
                </div>
                <S.PowerStats>
                  <S.Badge $tone="ember" title="Attack power">
                    <Swords size={11} /> {count(attack)}
                  </S.Badge>
                  <S.Badge $tone="sky" title="Defense">
                    <Shield size={11} /> {count(defense)}
                  </S.Badge>
                </S.PowerStats>
              </S.Power>
            ))}
          </S.Card>
          {tribe && (
            <S.Card>
              <S.Eyebrow>
                <Eye size={14} /> Neighborhood watch
              </S.Eyebrow>
              <h2>Military intelligence</h2>
              <S.Muted>Potential enemy damage within reach of your land. Their actual targets remain secret.</S.Muted>
              {!threats.length && (
                <EmptyState scene="watch" title="All quiet on the border">
                  No enemy weapon can reach your land right now.
                </EmptyState>
              )}
              {threats.map((threat) => (
                <S.Row key={threat.team.id}>
                  <S.RowMain>
                    <Emblem
                      color={threat.team.color}
                      emblem={threat.team.emblem}
                      image={threat.team.emblem_image}
                      size={26}
                    />
                    <strong>{threat.team.name}</strong>
                  </S.RowMain>
                  <S.Badge $tone="ember">{count(threat.damage)} potential damage</S.Badge>
                </S.Row>
              ))}
            </S.Card>
          )}
          {tribe && (
            <S.Card>
              <S.Eyebrow>
                <Target size={14} /> For our eyes only
              </S.Eyebrow>
              <h2>Our targeting plan</h2>
              {!plans.length && (
                <EmptyState scene="range" title="No weapons to aim yet">
                  Your first military units will appear here, with the tribe each one is aimed at.
                </EmptyState>
              )}
              {plans.map((unit) => (
                <S.Row key={unit.id}>
                  <S.RowMain>
                    <ItemIcon item={unit.item} size={30} />
                    <div>
                      <strong>
                        {count(unit.quantity)} {label(unit.item)}
                      </strong>
                      <small>{unit.target_id ? `Aimed at ${tribeName(state, unit.target_id)}` : 'No target yet'}</small>
                    </div>
                  </S.RowMain>
                  <S.Badge $tone={unit.target_id ? 'ember' : 'neutral'}>
                    {count(unit.quantity * damage(unit.item))} damage
                  </S.Badge>
                </S.Row>
              ))}
            </S.Card>
          )}
        </S.Stack>
      </S.Grid>
    </S.Stack>
  );
};

export default Dashboard;
