import {useState} from 'react';
import {
  ArrowDown,
  BookOpen,
  ChevronDown,
  Crown,
  Flag,
  Flame,
  Heart,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Users,
  Zap,
} from 'lucide-react';

import type {CardData, CombatEvent, Match} from './api';
import {getElementAdvantage} from './attackPresentation';
import {siegeHealthLost} from './siege';

import './element-advantage.css';

function roundsFor(match: Match) {
  const rounds = new Map<number, CombatEvent[]>();
  for (const event of match.log || []) {
    if (['start', 'round', 'reveal'].includes(event.type)) continue;
    rounds.set(event.round, [...(rounds.get(event.round) || []), event]);
  }
  // A reveal still deserves a recap when everyone waited without playing a card.
  for (const event of match.log || []) {
    if (event.type === 'reveal' && !rounds.has(event.round)) rounds.set(event.round, []);
  }
  return [...rounds.entries()].sort(([a], [b]) => b - a);
}

function cardIndex(match: Match) {
  const cards = new Map<string, CardData>();
  for (const side of Object.values(match.sides)) {
    for (const card of [...(side.hand || []), ...side.lanes, ...side.bench, ...(side.fallen || []), ...side.spent]) {
      if (card) cards.set(card.id, card);
    }
  }
  return cards;
}

function ownership(side?: string, playerName?: string) {
  return side === 'player'
    ? playerName
      ? `${playerName}'s`
      : 'Your'
    : side === 'opponent'
      ? playerName
        ? "Opponent's"
        : 'Enemy'
      : '';
}

function eventText(event: CombatEvent, cards: Map<string, CardData>, playerName?: string) {
  const name = event.card_name || cards.get(event.card_id || '')?.name;
  // A boss fort strike comes from the stronghold itself, not a character.
  const actor =
    event.source_type === 'fort'
      ? `${ownership(event.side, playerName)} fort · ${name || 'Boss'}`.trim()
      : `${ownership(event.side, playerName)} ${name || 'character'}`.trim();
  const targetSide =
    event.target_side || (event.type === 'attack' ? (event.side === 'player' ? 'opponent' : 'player') : event.side);
  const targetName = event.target_name || cards.get(event.target_id || '')?.name;
  const fort = event.target_type === 'fort' || (event.type === 'attack' && event.target_id === null);
  const target = fort
    ? playerName
      ? `${ownership(targetSide, playerName)} fort`
      : targetSide === 'player'
        ? 'your fort'
        : 'enemy fort'
    : `${ownership(targetSide, playerName)} ${targetName || 'character'}`.trim();
  const amount = event.amount ?? 0;
  switch (event.type) {
    case 'attack': {
      const actualLoss =
        event.health_lost ??
        (event.health_before !== undefined && event.health_after !== undefined
          ? Math.max(0, event.health_before - event.health_after)
          : undefined);
      const damage = actualLoss === undefined ? `${amount} damage` : `${actualLoss} HP lost`;
      const excess = actualLoss !== undefined ? Math.max(0, amount - actualLoss) : 0;
      return {
        title: `${actor} → ${target}`,
        detail: `${damage}${amount === 0 ? ' · fully blocked' : excess ? ` · ${excess} excess damage` : ''}`,
      };
    }
    case 'item':
      return {
        title: `${name || 'Item'} → ${target}`,
        detail:
          event.item_type === 'heal'
            ? `Restored ${amount} health`
            : event.item_type === 'shield'
              ? `Ward absorbs up to ${amount} damage this round`
              : `+${amount} Attack this round`,
      };
    case 'rest':
      return {
        title: `${actor} rests`,
        detail: amount ? `Recovered ${amount} health` : 'Already at full health',
      };
    case 'guard':
      return {
        title: `${actor} guards`,
        detail: 'Incoming damage halved this round',
      };
    case 'place':
      return {
        title: `${actor} enters the battle`,
        detail: 'Ready to act this round',
      };
    case 'retreat':
      return {
        title: `${actor} retreats`,
        detail: 'Safe on the bench · cannot return this match',
      };
    case 'death':
      return {
        title: `${actor} falls`,
        detail:
          event.side === 'opponent'
            ? `${playerName ? 'Opponent' : 'Enemy'} character defeated · lane now open`
            : 'Defeated · unavailable for the rest of this battle',
      };
    case 'ability':
      return {
        title: `${actor} gains +${amount} Attack`,
        detail: 'Lasts for the rest of this match',
      };
    case 'fatigue':
      return {
        title: `Siege deals ${amount} damage to both forts`,
        detail: 'End-of-round damage · bypasses defenders, Guard, and Ward',
      };
    case 'boss':
      return {
        title: `${name || 'Boss ability'}: ${ownership(event.side, playerName).toLowerCase() || 'the'} characters gain +${amount} Attack`,
        detail: 'Lasts for the rest of this battle, including new arrivals',
      };
    default:
      return {title: event.message, detail: ''};
  }
}

function CombatEntry({
  event,
  cards,
  playerName,
}: {
  event: CombatEvent;
  cards: Map<string, CardData>;
  playerName?: string;
}) {
  const Icon =
    (
      {
        attack: event.source_type === 'fort' ? Zap : Swords,
        boss: Crown,
        item: event.item_type === 'heal' ? Heart : event.item_type === 'shield' ? Shield : Zap,
        rest: Heart,
        guard: Shield,
        place: Users,
        retreat: Flag,
        death: Skull,
        ability: Sparkles,
        fatigue: Flame,
        finish: Flag,
      } as Record<string, typeof Swords>
    )[event.type] || Sparkles;
  const text = eventText(event, cards, playerName);
  const advantage = getElementAdvantage(event, cards.get(event.card_id || ''), cards.get(event.target_id || ''));
  const hasHealth = event.health_before !== undefined && event.health_after !== undefined;
  return (
    <li className={`combat-entry combat-${event.type}`}>
      <span className="combat-event-icon" aria-hidden="true">
        <Icon size={14} />
      </span>
      <div>
        <div className="combat-event-meta">
          <span className={event.side === 'opponent' ? 'enemy-event' : ''}>
            {event.side === 'player' ? playerName || 'YOU' : event.side === 'opponent' ? 'OPPONENT' : 'BATTLE'}
          </span>
          {event.lane !== undefined && <span>LANE {event.lane + 1}</span>}
        </div>
        <p className="combat-event-title">{text.title}</p>
        {text.detail && <p className="combat-event-detail">{text.detail}</p>}
        {advantage && (
          <div className="element-advantage-history" data-element={advantage.source?.toLowerCase()}>
            <strong>
              <Sparkles size={12} aria-hidden="true" />
              {advantage.label}
            </strong>
            <span>{advantage.calculation}</span>
          </div>
        )}
        {hasHealth && (
          <span className={`combat-health-change ${event.health_after! < event.health_before! ? 'damage' : 'healing'}`}>
            <Heart size={11} /> {event.health_before} → {event.health_after} HP
          </span>
        )}
        {!!(event.barrier_prevented || event.guard_prevented || event.shield_absorbed) && (
          <p className="combat-mitigation">
            {[
              event.barrier_prevented ? `Barrier blocked ${event.barrier_prevented}` : '',
              event.guard_prevented ? `Guard blocked ${event.guard_prevented}` : '',
              event.shield_absorbed ? `Ward absorbed ${event.shield_absorbed}` : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}
      </div>
    </li>
  );
}

export function CombatRecap({match, onOpenHistory}: {match: Match; onOpenHistory: () => void}) {
  const latest = roundsFor(match)[0];
  if (!latest) return null;
  const [round, events] = latest;
  const attacks = events.filter((e) => e.type === 'attack');
  const cards = cardIndex(match);
  const advantages = [
    ...new Set(
      attacks.flatMap((event) => {
        const advantage = getElementAdvantage(event, cards.get(event.card_id || ''), cards.get(event.target_id || ''));
        return advantage ? [advantage.label] : [];
      }),
    ),
  ];
  const lost = events.filter((e) => e.type === 'death').length;
  const siege = events.find((event) => event.type === 'fatigue');
  const damageTo = (side: 'player' | 'opponent') =>
    attacks
      .filter(
        (e) =>
          (e.target_type === 'fort' || e.target_id === null) &&
          (e.target_side || (e.side === 'player' ? 'opponent' : 'player')) === side,
      )
      .reduce((sum, e) => sum + (e.health_lost ?? e.amount ?? 0), 0) +
    events.filter((e) => e.type === 'fatigue').reduce((sum, e) => sum + siegeHealthLost(e, side), 0);
  return (
    <div className="combat-recap" role="status">
      <Swords size={18} aria-hidden="true" />
      <div>
        <strong>Round {round} resolved</strong>
        <p>
          {attacks.length} attack{attacks.length === 1 ? '' : 's'} · Your fort −{damageTo('player')} · Enemy fort −
          {damageTo('opponent')}
          {siege ? ` · Includes siege (${siege.amount ?? 0} damage to each fort)` : ''}
          {lost ? ` · ${lost} fallen` : ''}
        </p>
        {!!advantages.length && (
          <p className="element-advantage-recap">
            <Sparkles size={12} aria-hidden="true" />
            {advantages.join(' · ')}
            <span>Bonus applied before defenses</span>
          </p>
        )}
      </div>
      <button className="text-button" onClick={onOpenHistory}>
        See what happened <ArrowDown size={13} />
      </button>
    </div>
  );
}

export default function CombatHistory({match, playerName}: {match: Match; playerName?: string}) {
  const rounds = roundsFor(match);
  const cards = cardIndex(match);
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  return (
    <aside className="combat-history" id="combat-history" aria-label="Combat history">
      <header>
        <BookOpen size={17} />
        <h3>Combat history</h3>
        <span>
          {rounds.length} round{rounds.length === 1 ? '' : 's'}
        </span>
      </header>
      <p className="combat-history-intro">Latest round first. Attacks within each round land simultaneously.</p>
      <div className="combat-history-scroll">
        {rounds.length ? (
          rounds.map(([round, events], index) => {
            const open = expanded[round] ?? index === 0;
            return (
              <section className="combat-round" key={round}>
                <button
                  className="combat-round-toggle"
                  aria-expanded={open}
                  aria-controls={`combat-round-${round}`}
                  onClick={() => setExpanded((value) => ({...value, [round]: !open}))}
                >
                  <strong>Round {round}</strong>
                  <span>{events.filter((e) => e.type === 'attack').length} attacks</span>
                  <ChevronDown size={14} className={open ? 'open' : ''} />
                </button>
                {open && (
                  <ol id={`combat-round-${round}`} className="combat-events">
                    {events.length ? (
                      events.map((event, eventIndex) => (
                        <CombatEntry key={eventIndex} event={event} cards={cards} playerName={playerName} />
                      ))
                    ) : (
                      <li className="combat-empty-round">Both sides held position. No damage dealt.</li>
                    )}
                  </ol>
                )}
              </section>
            );
          })
        ) : (
          <div className="combat-history-empty">
            <Shield size={27} />
            <strong>Waiting for the first clash.</strong>
            <p>After plans reveal, see every attack, heal, block, and loss here.</p>
          </div>
        )}
      </div>
    </aside>
  );
}
