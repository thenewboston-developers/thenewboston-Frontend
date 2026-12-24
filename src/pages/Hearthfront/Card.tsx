import type {PointerEventHandler} from 'react';
import {Check, Diamond, Droplets, Flame, Heart, Leaf, Plus, ShieldCheck, Swords, Zap} from 'lucide-react';

import type {CardData} from './api';
import {CharacterArt} from './Art';
import {editionName} from './campaign';
import {cardLore, cardSkill} from './cardText';
import {cardLevelStats, levelProgress, MAX_LEVEL} from './levelProgress';

import './card-meters.css';
import './card-xp.css';
import './card-levels.css';

export function CardDescription({card}: {card: CardData}) {
  const skill = cardSkill(card);
  return (
    <div className="detail-description">
      <section>
        <h3>Lore</h3>
        <p>{cardLore(card)}</p>
      </section>
      {skill && (
        <section className="detail-skill">
          <h3>{card.type === 'item' ? 'Item effect' : 'Special skill'}</h3>
          <p>{skill}</p>
        </section>
      )}
    </div>
  );
}

export function CardLevelStats({card}: {card: CardData}) {
  if (card.type !== 'character') return <p className="detail-item-level-note">Items do not gain XP or levels.</p>;
  const levels = cardLevelStats(card);
  const current = levels.find((level) => level.current);
  const progress = levelProgress(card.xp, card.level);
  return (
    <section className="detail-levels" aria-label={`${card.name} level progression`}>
      <div className="detail-levels-heading">
        <h3>Stats by level</h3>
        <span>{current ? `Level ${current.level} / ${MAX_LEVEL}` : `Levels 1–${MAX_LEVEL}`}</span>
      </div>
      <p className="detail-levels-summary">
        {current
          ? progress.maxed
            ? 'Maximum level reached.'
            : `${progress.remaining} more XP to level ${progress.level + 1}.`
          : 'Each character copy earns its own XP and permanent stat increases.'}{' '}
        XP below is the lifetime total needed.
      </p>
      <div className="detail-level-table-wrap">
        <table className="detail-level-table">
          <caption>{card.name}: permanent attack and maximum health at every level</caption>
          <thead>
            <tr>
              <th scope="col">Level</th>
              <th scope="col">XP</th>
              <th scope="col">
                <Swords size={12} aria-hidden="true" /> Attack
              </th>
              <th scope="col">
                <Heart size={12} aria-hidden="true" /> Health
              </th>
              <th scope="col">Gain</th>
            </tr>
          </thead>
          <tbody>
            {levels.map((level) => (
              <tr key={level.level} className={level.current ? 'is-current' : undefined}>
                <th scope="row">
                  {level.level}
                  {level.current && <span className="detail-level-current">Current</span>}
                </th>
                <td>{level.xp}</td>
                <td>{level.attack}</td>
                <td>{level.maxHealth}</td>
                <td className={level.attackGain || level.healthGain ? 'detail-level-gain' : 'detail-level-unchanged'}>
                  {level.level === 1
                    ? 'Base stats'
                    : level.attackGain
                      ? `+${level.attackGain} attack`
                      : level.healthGain
                        ? `+${level.healthGain} health`
                        : 'No stat change'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="detail-levels-footnote">
        Permanent stats before battle effects. Play cost stays {card.play_cost} energy; attack cost stays{' '}
        {card.attack_cost} energy.
      </p>
    </section>
  );
}

export function ElementIcon({element, size = 13}: {element?: string; size?: number}) {
  const Icon =
    ({fire: Flame, water: Droplets, nature: Leaf, lightning: Zap} as Record<string, typeof Leaf>)[
      element?.toLowerCase() || 'nature'
    ] || Leaf;
  return <Icon size={size} />;
}
function EnergyCost({label, amount}: {label: string; amount: number}) {
  return (
    <span className="card-energy-cost" title={`${label} cost: ${amount} energy`}>
      <span className="card-cost-label">{label}</span>
      <span className="card-cost-value">
        <Zap aria-hidden="true" size={12} />
        <b>{amount}</b>
      </span>
      <span className="card-cost-pips" aria-hidden="true">
        {Array.from({length: Math.max(0, Math.min(amount, 8))}, (_, index) => (
          <i key={index} />
        ))}
      </span>
    </span>
  );
}

export function GameCard({
  card,
  onClick,
  selected = false,
  compact = false,
  badge,
  battleHand = false,
  disabled = false,
  dragEnabled = false,
  dragging = false,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onLostPointerCapture,
}: {
  card: CardData;
  onClick?: () => void;
  selected?: boolean;
  compact?: boolean;
  badge?: string;
  /** Show explicit costs in a battle hand without changing collection cards. */
  battleHand?: boolean;
  disabled?: boolean;
  dragEnabled?: boolean;
  dragging?: boolean;
  onPointerDown?: PointerEventHandler<HTMLButtonElement>;
  onPointerMove?: PointerEventHandler<HTMLButtonElement>;
  onPointerUp?: PointerEventHandler<HTMLButtonElement>;
  onPointerCancel?: PointerEventHandler<HTMLButtonElement>;
  onLostPointerCapture?: PointerEventHandler<HTMLButtonElement>;
}) {
  const maxHealth = Math.max(0, card.max_health || 0);
  const health = Math.max(0, card.health || 0);
  const healthPercent = maxHealth ? Math.min(100, (health / maxHealth) * 100) : 0;
  const healthState = healthPercent <= 30 ? 'critical' : healthPercent < 100 ? 'wounded' : 'healthy';
  const rarity = card.rarity?.toLowerCase() || 'common';
  const progress = card.type === 'character' ? levelProgress(card.xp, card.level) : null;
  const lore = cardLore(card);
  const skill = cardSkill(card);
  const abilityRule = card.type === 'character' ? skill : null;
  const itemEffect = card.type === 'item' ? cardSkill(card, compact) : null;
  return (
    <button
      type="button"
      className={`game-card trading-card ${card.element?.toLowerCase() || 'item'} rarity-frame-${rarity} ${compact ? 'compact' : ''} ${selected ? 'selected' : ''}`}
      data-battle-hand={battleHand || undefined}
      onClick={onClick}
      disabled={disabled}
      draggable={false}
      data-drag-enabled={dragEnabled || undefined}
      data-dragging={dragging || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onLostPointerCapture={onLostPointerCapture}
      title={`${lore}${skill ? `\n${card.type === 'item' ? 'Item effect' : 'Special skill'}: ${skill}` : ''}`}
      aria-pressed={onClick ? selected : undefined}
      aria-label={`${card.name}, ${rarity}${selected ? ', selected' : ''}, ${card.play_cost} energy to play${card.type === 'character' ? `, ${card.effective_attack ?? card.attack} attack, ${health} of ${maxHealth} health, ${card.attack_cost} energy to attack` : ''}. Lore: ${lore}${skill ? ` ${card.type === 'item' ? 'Item effect' : 'Special skill'}: ${skill}` : ''}${card.starter ? ', starter, cannot be traded' : ''}${progress ? `, ${progress.description}` : ''}`}
    >
      <div className="card-titlebar">
        <span className="energy-gem" title={`Play cost: ${card.play_cost} energy`} aria-hidden="true">
          <Zap size={10} />
          <b>{card.play_cost}</b>
        </span>
        <span className="card-name">{card.name}</span>
      </div>
      {battleHand && (
        <span className="hand-play-cost">
          <Zap size={13} aria-hidden="true" /> Play: {card.play_cost} energy
        </span>
      )}
      <div className="card-art">
        <CharacterArt name={card.name} element={card.element} item={card.type === 'item'} />
      </div>
      <div className="card-type">
        <span className="card-element">
          <ElementIcon element={card.element} size={12} />
          <span>{card.type === 'item' ? 'Item' : card.element}</span>
        </span>
        <span className={`rarity rarity-${rarity}`}>
          <Diamond size={8} aria-hidden="true" />
          {rarity}
        </span>
      </div>
      <span className="card-edition-mark">{editionName(card.edition_id)} edition</span>
      <div className="card-body">
        <div className="card-rules">
          <p className="flavor-rule">{lore}</p>
          {abilityRule && (
            <p className="ability-rule">
              <b>Special skill</b>
              {abilityRule}
            </p>
          )}
        </div>
        {card.type === 'character' ? (
          <>
            <div className={`card-meters ${healthState}`}>
              <div className="card-combat-numbers">
                <span className="card-attack-number" title={`Attack damage: ${card.effective_attack ?? card.attack}`}>
                  <Swords size={15} aria-hidden="true" />
                  <b>{card.effective_attack ?? card.attack}</b>
                  <span>{battleHand ? 'Damage' : 'ATK'}</span>
                </span>
                <span className="card-health-number" title={`Health: ${health} of ${maxHealth}`}>
                  <Heart size={15} aria-hidden="true" />
                  <b>
                    {health}
                    <span>/{maxHealth}</span>
                  </b>
                  <span>HP</span>
                </span>
              </div>
              <div
                className="card-health-track"
                role="meter"
                aria-label={`${card.name} health`}
                aria-valuemin={0}
                aria-valuemax={maxHealth || 1}
                aria-valuenow={Math.min(health, maxHealth || 1)}
                aria-valuetext={`${health} of ${maxHealth} health points`}
              >
                <span style={{width: `${healthPercent}%`}} />
              </div>
              <div className="card-energy-costs" aria-label="Energy costs">
                {battleHand ? (
                  <span className="hand-attack-cost">Attack: {card.attack_cost} energy</span>
                ) : (
                  <EnergyCost label="Attack" amount={card.attack_cost} />
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="card-item-meters">
            <div className="item-effect">
              <b>Item effect</b>
              {itemEffect}
            </div>
          </div>
        )}
      </div>
      <div className={`card-footer ${progress ? 'has-card-xp' : ''}`}>
        {progress ? (
          <span className="card-level-progress" title={progress.description}>
            <span className="card-level-caption">
              <span className="card-provenance">
                {card.starter && (
                  <>
                    <ShieldCheck size={11} aria-hidden="true" />
                    <span className="card-starter-label">Starter ·</span>
                  </>
                )}
                <span>Lv. {progress.level}</span>
              </span>
              <span className={`card-xp-label ${progress.maxed ? 'is-max' : ''}`}>{progress.maxed ? 'MAX' : 'XP'}</span>
            </span>
            <span
              className={`card-xp-track ${progress.maxed ? 'is-max' : ''} ${progress.required > 12 ? 'is-dense' : ''}`}
              role="meter"
              aria-label={`${card.name} ${progress.maxed ? 'maximum level' : 'experience toward the next level'}`}
              aria-valuemin={0}
              aria-valuemax={progress.maxed ? 1 : progress.required}
              aria-valuenow={progress.maxed ? 1 : progress.earned}
              aria-valuetext={progress.description}
            >
              {Array.from({length: progress.maxed ? 5 : progress.required}, (_, index) => (
                <i
                  key={index}
                  className={progress.maxed || index < progress.earned ? 'is-filled' : undefined}
                  aria-hidden="true"
                />
              ))}
            </span>
          </span>
        ) : (
          <span className="card-provenance">Single use</span>
        )}
        {badge && <span className="card-badge">{badge}</span>}
        {selected && (
          <span className="selected-mark" aria-hidden="true">
            <Check size={12} />
          </span>
        )}
        {!progress && (
          <span className="card-footer-flourish" aria-hidden="true">
            ◆
          </span>
        )}
      </div>
    </button>
  );
}
export function EmptyCard({onClick}: {onClick?: () => void}) {
  return (
    <button className="empty-card" onClick={onClick}>
      <Plus size={24} />
      <span>Add a card</span>
    </button>
  );
}
