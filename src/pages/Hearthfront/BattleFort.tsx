import {type CSSProperties, useState} from 'react';
import {Crown, Flame, Heart, Layers3, Shield, Swords} from 'lucide-react';

import type {BossState} from './api';
import {worldImageSources} from './worldImageSources';

import './remaining-deck.css';

function StrongholdImage({enemy, imageUrl}: {enemy: boolean; imageUrl?: string | null}) {
  const [useOriginal, setUseOriginal] = useState(false);
  const sources = worldImageSources(`${enemy ? 'enemy' : 'player'}-fort.png`);
  const customImage = !enemy && imageUrl;
  return (
    <picture>
      {!customImage && !useOriginal && (
        <source
          type="image/webp"
          srcSet={sources.srcSet}
          // The painting retains its 3:2 ratio at the stronghold's fixed height.
          sizes="(max-width: 740px) and (max-height: 720px) 69px, (max-width: 740px) 99px, (max-height: 650px) 96px, 132px"
        />
      )}
      <img
        className="stronghold-art"
        src={customImage || sources.original}
        width={sources.width}
        height={sources.height}
        alt=""
        draggable="false"
        decoding="async"
        onError={!customImage && !useOriginal ? () => setUseOriginal(true) : undefined}
      />
    </picture>
  );
}

interface FortStrongholdProps {
  side: 'player' | 'opponent';
  health: number;
  deckCount: number;
  handCount: number;
  benchCount?: number;
  maxHealth?: number;
  name?: string;
  imageUrl?: string | null;
  /** Marks the enemy stronghold as a chapter boss; the banner explains its rule. */
  boss?: BossState | null;
  siegeDamage?: number;
  /** Available only for the owner's live draw pile. */
  onInspectDeck?: () => void;
}

function DrawPile({count, enemy, onInspect}: {count: number; enemy: boolean; onInspect?: () => void}) {
  // The pile itself uses only its count. Only the owner may open its contents.
  const remaining = Math.max(0, Math.floor(count));
  const fullness = Math.min(24, remaining) / 24;
  const layers = remaining ? Math.max(1, Math.ceil(fullness * 8)) : 0;
  const depth = fullness * 16;
  const inspect = !enemy ? onInspect : undefined;
  const Pile = inspect ? 'button' : 'div';
  return (
    <Pile
      type={inspect ? 'button' : undefined}
      className={`draw-pile ${inspect ? 'can-inspect' : ''} ${enemy ? 'enemy-deck' : 'player-deck'} ${remaining ? '' : 'is-empty'}`}
      role={inspect ? undefined : 'img'}
      onClick={inspect}
      aria-haspopup={inspect ? 'dialog' : undefined}
      aria-label={`${inspect ? 'View your remaining deck' : `${enemy ? 'Enemy' : 'Your'} face-down draw pile`}: ${remaining} ${remaining === 1 ? 'card' : 'cards'} remaining${remaining ? '' : '; no more cards will be drawn'}`}
      title={
        inspect
          ? `View your ${remaining} remaining cards. Draw order stays hidden.`
          : remaining
            ? `${remaining} ${remaining === 1 ? 'card' : 'cards'} remaining. Draw 1 each new round.`
            : 'Deck empty. Unplayed cards remain in hand.'
      }
    >
      <div className="draw-pile-cards" aria-hidden="true" style={{'--pile-depth': `${depth}px`} as CSSProperties}>
        {remaining ? (
          <>
            {Array.from({length: layers}, (_, index) => (
              <i
                className="deck-layer"
                key={index}
                style={{
                  transform: `translate(${((layers - index) / layers) * depth * 0.33}px, ${((layers - index) / layers) * depth}px)`,
                }}
              />
            ))}
            <div className="deck-back">
              <span className="deck-corner corner-top">◆</span>
              <svg className="deck-crest" viewBox="0 0 80 98" fill="none">
                <path
                  d="M40 6 69 17v34c0 20-13 32-29 40C24 83 11 71 11 51V17L40 6Z"
                  stroke="currentColor"
                  strokeWidth="1.1"
                />
                <path
                  d="m40 13 23 9v29c0 16-11 28-23 34-12-6-23-18-23-34V22l23-9Z"
                  stroke="currentColor"
                  strokeWidth=".5"
                />
                <path d="M24 62V37h9v8h4V27h7v18h4v-8h9v25H24Z" fill="currentColor" opacity=".82" />
                <path d="M36 62V52a4.5 4.5 0 0 1 9 0v10" fill={enemy ? '#3a2926' : '#193c30'} />
                <path d="M28 69h24M34 74h12M40 17v5M21 27l5 3m33-3-5 3" stroke="currentColor" strokeWidth="1" />
              </svg>
              <span className="deck-back-wordmark">
                HEARTH
                <br />
                FRONT
              </span>
              <span className="deck-corner corner-bottom">◆</span>
            </div>
          </>
        ) : (
          <div className="empty-deck-outline">
            <Layers3 size={24} strokeWidth={1} />
            <span>EMPTY</span>
          </div>
        )}
      </div>
      <div className="draw-pile-count" aria-hidden="true">
        <b>{remaining}</b>
        <span>{inspect ? 'View deck' : remaining === 1 ? 'card left' : 'cards left'}</span>
      </div>
      <span className="draw-pile-label" aria-hidden="true">
        {remaining ? 'DRAW PILE' : 'DECK EXHAUSTED'}
      </span>
    </Pile>
  );
}

export default function FortStronghold({
  side,
  health,
  deckCount,
  handCount,
  benchCount = 0,
  maxHealth = 25,
  name,
  imageUrl,
  boss,
  siegeDamage,
  onInspectDeck,
}: FortStrongholdProps) {
  const enemy = side === 'opponent';
  const fortName = name?.trim() || (enemy ? 'The woodland outpost' : 'The last light keep');
  const currentHealth = Math.max(0, health);
  const fraction = Math.min(1, currentHealth / Math.max(1, maxHealth));
  const condition =
    currentHealth <= 0 ? 'fallen' : fraction <= 0.3 ? 'critical' : fraction <= 0.6 ? 'battered' : 'healthy';
  const conditionLabel = {
    healthy: 'Standing strong',
    battered: 'Battered walls',
    critical: 'Critical damage',
    fallen: 'Fort fallen',
  }[condition];
  const OwnerIcon = boss ? Crown : enemy ? Swords : Shield;
  return (
    <section
      className={`fort-end ${enemy ? 'enemy-end' : 'player-end'}`}
      data-fort-side={side}
      aria-label={`${enemy ? 'Enemy' : 'Your'} stronghold: ${fortName}, and draw pile`}
    >
      <div
        className={`stronghold-scene fort-${condition}${boss ? ` has-boss boss-${boss.ability}` : ''}${boss?.active || boss?.surging ? ' boss-charged' : ''}${siegeDamage !== undefined ? ' is-siege-hit' : ''}`}
      >
        {siegeDamage !== undefined && (
          <span
            className="stronghold-siege-damage"
            aria-label={`${enemy ? 'Enemy' : 'Your'} fort lost ${siegeDamage} health to siege`}
          >
            <Flame size={15} aria-hidden="true" /> Siege −{siegeDamage}
          </span>
        )}
        <div className="stronghold-landscape" aria-hidden="true">
          <StrongholdImage key={(!enemy && imageUrl) || side} enemy={enemy} imageUrl={imageUrl} />
          <div className="stronghold-vignette" />
          <svg className="fort-cracks" viewBox="0 0 300 190" fill="none">
            <path d="m134 37 8 22-13 18 20 17-7 22 12 16-7 27m-3-100 17 9 8 16m-20 10 24 4 6 16m-51-20-13 9 1 18m96-28-14 18 8 20-16 18 5 21" />
          </svg>
          <div className="fort-embers">
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <i key={index} style={{'--ember-index': index} as CSSProperties} />
            ))}
          </div>
        </div>
        <div className="stronghold-info">
          <span className="stronghold-owner">
            <OwnerIcon size={12} />
            {boss ? `BOSS · ${boss.name.toUpperCase()}` : enemy ? 'ENEMY STRONGHOLD' : 'YOUR STRONGHOLD'}
          </span>
          <h3 title={fortName}>{fortName}</h3>
          <p>
            {enemy ? `AI opponent · ${handCount} in hand` : `${benchCount} safely retreated · ${handCount} in hand`}
          </p>
        </div>
        <div className="stronghold-vitals">
          <div className="stronghold-health-numbers">
            <Heart size={16} />
            <strong>
              {currentHealth}
              <small> / {maxHealth}</small>
            </strong>
            <span>FORT HEALTH</span>
          </div>
          <div
            className="stronghold-health-track"
            role="meter"
            aria-label={`${enemy ? 'Enemy' : 'Your'} fort health`}
            aria-valuemin={0}
            aria-valuemax={maxHealth}
            aria-valuenow={Math.min(currentHealth, maxHealth)}
            aria-valuetext={`${currentHealth} of ${maxHealth} health. ${conditionLabel}.`}
          >
            <i style={{width: `${fraction * 100}%`}} />
          </div>
          <span className="stronghold-condition">
            {condition === 'critical' || condition === 'fallen' ? <Flame size={11} /> : <Shield size={10} />}
            {conditionLabel}
          </span>
        </div>
      </div>
      <DrawPile count={deckCount} enemy={enemy} onInspect={onInspectDeck} />
    </section>
  );
}
