import {type CSSProperties, type RefObject, useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  ArrowRight,
  ArrowUp,
  Castle,
  Check,
  ChevronDown,
  Crown,
  Eye,
  Shield,
  ShieldOff,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';

import type {Match, NextStage, XpAward} from './api';
import {CharacterArt} from './Art';
import AsyncButton from './AsyncButton';
import {CoinIcon} from './CoinIcon';
import EditionCrest from './EditionCrest';
import {gameScrollElement} from './host';
import {levelProgress} from './levelProgress';

import './battle-result.css';

const outcomes = {
  player: {
    className: 'victory',
    title: 'Victory',
    subtitle: 'The field is yours.',
    description: 'A battle won. A story for the keep.',
    Icon: Castle,
  },
  opponent: {
    className: 'defeat',
    title: 'Defeat',
    subtitle: 'Every legend has a setback.',
    description: 'Gather your team. Your next chapter awaits.',
    Icon: ShieldOff,
  },
  draw: {
    className: 'draw',
    title: 'Draw',
    subtitle: 'No fort left standing.',
    description: 'An even match. An unforgettable final stand.',
    Icon: Swords,
  },
};

function awardProgress(award: XpAward) {
  if (award.level_after > award.level_before) return `Level up! Lv. ${award.level_after}`;
  const progress = levelProgress(award.xp_after, award.level_after);
  return progress.maxed ? 'Max level' : `${progress.remaining} XP to Lv. ${award.level_after + 1}`;
}

function XpAwards({awards}: {awards: XpAward[]}) {
  const survivors = awards.filter((award) => !award.fallen);
  const fallen = awards.length - survivors.length;
  if (!awards.length) return null;
  return (
    <div className="result-xp">
      <h3>Experience earned</h3>
      {survivors.length ? (
        <ul className="result-xp-awards">
          {survivors.map((award, index) => {
            const levelUp = award.level_after > award.level_before;
            return (
              <li
                key={award.card_id}
                className={levelUp ? 'is-level-up' : undefined}
                style={{'--i': index} as CSSProperties}
              >
                <span className="xp-award-portrait" aria-hidden="true">
                  <CharacterArt name={award.name} element={award.element} sizes="48px" />
                </span>
                <span className="xp-award-copy">
                  <b title={award.name}>{award.name}</b>
                  <span>
                    <strong>+{award.xp_gained} XP</strong> · {awardProgress(award)}
                  </span>
                </span>
                {levelUp && (
                  <span className="xp-award-level" aria-hidden="true">
                    <ArrowUp size={11} strokeWidth={2.6} />
                    {award.level_after}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="result-xp-note">No survivors this time. Characters must survive to earn XP.</p>
      )}
      {fallen > 0 && survivors.length > 0 && (
        <p className="result-xp-note">
          {fallen} fallen {fallen === 1 ? 'character' : 'characters'} earned no XP.
        </p>
      )}
    </div>
  );
}

function StagePath({match, next}: {match: Match; next: NextStage | null | undefined}) {
  const cleared = match.stage_cleared;
  const path = match.chapter_path;
  if (!cleared || !path?.length) return null;
  const completed = path.filter((stage) => stage.completed).length;
  return (
    <ol
      className="result-stage-path"
      aria-label={`${match.chapter_name}: ${completed} of ${path.length} stages complete`}
    >
      {path.map((stage) => {
        const current = stage.number === cleared.stage_number;
        const upcoming = !!next && !next.new_chapter && stage.number === next.stage_number;
        return (
          <li
            key={stage.number}
            className={[
              stage.completed ? 'is-complete' : '',
              current ? 'is-current' : '',
              current && cleared.first_clear ? 'is-new' : '',
              upcoming ? 'is-next' : '',
              stage.is_boss ? 'is-boss' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-current={current ? 'step' : undefined}
          >
            <span className="result-stage-node">
              {stage.is_boss ? (
                <Crown size={14} strokeWidth={2.2} />
              ) : stage.completed ? (
                <Check size={14} strokeWidth={2.6} />
              ) : (
                stage.number
              )}
            </span>
            <small>{stage.is_boss ? 'Boss' : `Stage ${stage.number}`}</small>
          </li>
        );
      })}
    </ol>
  );
}

export default function BattleResult({
  match,
  onReview,
  onExit,
  onContinue,
  returnFocus,
}: {
  match: Match;
  onReview: () => void;
  onExit: () => void;
  onContinue?: (next: NextStage) => Promise<boolean>;
  returnFocus: RefObject<HTMLButtonElement | null>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [continuing, setContinuing] = useState(false);
  const outcome = outcomes[match.winner as keyof typeof outcomes] ?? outcomes.opponent;
  const {Icon} = outcome;
  const defeated = match.sides.player.fallen?.length ?? 0;
  const war = match.mode === 'war';
  const cleared = !war && match.winner === 'player' ? match.stage_cleared : null;
  const next = !war && match.winner === 'player' ? match.next_stage : null;
  const awards = war ? [] : (match.xp_awards?.player ?? []);
  const totalXp = awards.reduce((total, award) => total + award.xp_gained, 0);
  const levelUps = awards.filter((award) => award.level_after > award.level_before).length;
  const coins = war ? 0 : (match.coin_reward?.amount ?? 0);
  const supplies = !war && match.winner === 'player' ? (match.supply_rewards ?? []) : [];
  const crest = !war && match.winner === 'player' ? match.crest_earned : null;

  useEffect(() => {
    const element = dialog.current;
    const previousFocus = document.activeElement as HTMLElement | null;
    const fallbackFocus = returnFocus.current;
    const scrollElement = gameScrollElement();
    const {overflow} = scrollElement.style;
    scrollElement.style.overflow = 'hidden';
    element?.showModal();
    heading.current?.focus({preventScroll: true});
    return () => {
      element?.close();
      scrollElement.style.overflow = overflow;
      if (previousFocus?.isConnected && previousFocus !== document.body) previousFocus.focus({preventScroll: true});
      else if (fallbackFocus?.isConnected) fallbackFocus.focus({preventScroll: true});
    };
  }, [returnFocus]);

  async function continueStage() {
    if (!next || !onContinue || continuing) return;
    setContinuing(true);
    // On success the next battle replaces this one. On failure, close the
    // dialog so the explanation shown by the page is visible.
    if (!(await onContinue(next))) {
      setContinuing(false);
      onReview();
    }
  }

  const eyebrow = war
    ? 'ALLIANCE WAR · BATTLE COMPLETE'
    : crest
      ? 'CHAPTER COMPLETE'
      : cleared?.boss
        ? 'BOSS DEFEATED'
        : cleared
          ? `STAGE ${cleared.stage_number} CLEARED`
          : match.chapter_id
            ? `STAGE ${match.stage_number} · BATTLE COMPLETE`
            : 'Battle complete';
  const subtitle = cleared ? `You defeated ${match.opponent_name}.` : outcome.subtitle;
  const description = war
    ? match.winner === 'player'
      ? 'Your opponent is out of this war. Return to your alliance to see the remaining defenders.'
      : match.winner === 'draw'
        ? "Both defenders are out of this war. Your alliance's remaining members can keep fighting."
        : "You are out of this war. Your alliance's remaining members can keep fighting."
    : crest
      ? `${match.chapter_name} is complete.`
      : cleared && next && !next.new_chapter
        ? cleared.first_clear
          ? `Stage ${next.stage_number} is unlocked: ${next.stage_name}.`
          : `Another win on the road to ${next.is_boss ? 'the boss' : `stage ${next.stage_number}`}.`
        : cleared
          ? 'Your chapter record stands.'
          : outcome.description;
  const theme = cleared
    ? ({
        '--result-art': `url("/static/hearthfront/images/editions/${match.chapter_id}-hero.webp")`,
      } as CSSProperties)
    : undefined;

  return createPortal(
    <dialog
      ref={dialog}
      className={`battle-result-dialog result-${outcome.className}${cleared ? ` result-stage-clear edition-theme-${match.chapter_id}` : ''}${cleared?.boss ? ' result-boss-clear' : ''}`}
      style={theme}
      aria-labelledby="battle-result-title"
      aria-describedby="battle-result-description"
      onCancel={(event) => {
        event.preventDefault();
        onReview();
      }}
    >
      <div className="battle-result-scene">
        <div className="battle-result-motes" aria-hidden="true">
          {Array.from({length: 14}, (_, index) => (
            <i key={index} style={{'--mote': index} as CSSProperties} />
          ))}
        </div>
        {cleared && (
          <div className="battle-result-confetti" aria-hidden="true">
            {Array.from({length: 28}, (_, index) => (
              <i key={index} style={{'--piece': index} as CSSProperties} />
            ))}
          </div>
        )}
        <button
          type="button"
          className="battle-result-close"
          aria-label="Close result and review battlefield"
          onClick={onReview}
        >
          <X size={20} />
        </button>
        <header className="battle-result-heading">
          <div className="battle-result-crest" aria-hidden="true">
            <svg className="battle-result-laurel" viewBox="0 0 220 180" fill="none">
              {[false, true].map((mirrored) => (
                <g key={String(mirrored)} transform={mirrored ? 'translate(220 0) scale(-1 1)' : undefined}>
                  <path d="M93 156C42 140 21 87 56 38" />
                  <path d="M67 142C45 143 30 129 29 114 46 115 61 123 67 142ZM49 121C27 116 20 99 24 85 41 91 47 105 49 121ZM43 94C24 83 23 64 31 52 44 64 46 77 43 94ZM47 68C35 52 40 34 52 25 60 40 56 54 47 68ZM58 136C65 114 59 99 49 96 44 110 49 126 58 136ZM45 109C57 92 55 77 47 71 38 83 38 97 45 109ZM44 81C60 67 63 53 57 45 44 53 40 67 44 81Z" />
                </g>
              ))}
            </svg>
            <div className="battle-result-medallion">
              {cleared?.boss ? (
                <Crown size={49} strokeWidth={1.2} />
              ) : cleared ? (
                <span className="battle-result-stage-number">
                  <small>STAGE</small>
                  {cleared.stage_number}
                </span>
              ) : (
                <Icon size={49} strokeWidth={1.2} />
              )}
            </div>
          </div>
          <div className="battle-result-heading-copy">
            <p className="battle-result-eyebrow">{eyebrow}</p>
            <h2 id="battle-result-title" ref={heading} tabIndex={-1}>
              {outcome.title}
            </h2>
            <p className="battle-result-subtitle">{subtitle}</p>
          </div>
        </header>
        <p className="battle-result-description" id="battle-result-description">
          {description}
        </p>
        {!war && <StagePath match={match} next={next} />}
        {crest && (
          <div className="battle-earned-crest">
            <EditionCrest editionId={crest.edition_id} size={65} />
            <div>
              <p>CREST EARNED · YOURS FOREVER</p>
              <h3>{crest.name}</h3>
              <small>You can now own this edition’s cards and buy its packs. A new collection awaits.</small>
            </div>
          </div>
        )}
        {(coins > 0 || awards.length > 0 || supplies.length > 0) && (
          <section className="battle-result-rewards" aria-label="Rewards">
            {coins > 0 && (
              <div className="result-coin-reward">
                <CoinIcon size={22} aria-hidden="true" />
                <strong>+{coins}</strong>
                <span>coins earned</span>
              </div>
            )}
            {supplies.map((supply) => (
              <div className="result-supply-reward" key={supply.material_id}>
                <img
                  src={`/static/hearthfront/images/crafting/${supply.material_id}-v1-256.webp`}
                  alt=""
                  width={48}
                  height={48}
                />
                <div>
                  <strong>
                    +{supply.amount} {supply.name}
                  </strong>
                  <span>Supply found · added to your workshop</span>
                </div>
              </div>
            ))}
            {awards.length > 0 && (
              <div className="result-xp-summary">
                <Sparkles size={19} aria-hidden="true" />
                <strong>+{totalXp} XP</strong>
                <span>
                  {levelUps ? `${levelUps} ${levelUps === 1 ? 'level up' : 'level ups'}` : 'Character experience'}
                </span>
              </div>
            )}
          </section>
        )}
        <div className="battle-result-score" aria-label="Final fort health">
          <div>
            <span>
              <Shield size={13} /> Your fort
            </span>
            <strong>
              {Math.max(0, match.sides.player.fort)}
              <small> HP</small>
            </strong>
          </div>
          <Swords size={19} aria-hidden="true" />
          <div>
            <span>
              Enemy fort <Shield size={13} />
            </span>
            <strong>
              {Math.max(0, match.sides.opponent.fort)}
              <small> HP</small>
            </strong>
          </div>
        </div>
        <div className="battle-result-recap">
          <span>
            Final round <b>{match.round}</b>
          </span>
          <i aria-hidden="true" />
          <span>
            Characters defeated <b>{defeated}</b>
          </span>
        </div>
        <div className="battle-result-actions">
          {next && onContinue ? (
            <>
              <AsyncButton
                type="button"
                className="button primary result-continue"
                onClick={continueStage}
                disabled={continuing}
              >
                <span>
                  <b>
                    {continuing
                      ? 'Preparing the battlefield…'
                      : next.new_chapter
                        ? `Begin ${next.chapter_name}`
                        : next.is_boss
                          ? 'Challenge the boss'
                          : `Continue to stage ${next.stage_number}`}
                  </b>
                  {!continuing && (
                    <small>
                      {next.new_chapter
                        ? `Stage 1 · ${next.opponent_name}`
                        : `${next.stage_name} · ${next.opponent_name}`}
                    </small>
                  )}
                </span>
                <ArrowRight size={16} />
              </AsyncButton>
              <button type="button" className="battle-result-secondary" onClick={onExit} disabled={continuing}>
                Return to the chapter
              </button>
            </>
          ) : (
            <button type="button" className="button primary" onClick={onExit}>
              {war ? 'Return to the alliance' : match.chapter_id ? 'Return to the chapter' : 'Return to the keep'}{' '}
              <ArrowRight size={16} />
            </button>
          )}
          <button type="button" className="battle-result-review" onClick={onReview}>
            <Eye size={15} /> Review battlefield
          </button>
        </div>
        {awards.length > 0 && (
          <details className="result-xp-details">
            <summary>
              <span>Character XP & level ups</span>
              <ChevronDown size={16} aria-hidden="true" />
            </summary>
            <XpAwards awards={awards} />
          </details>
        )}
        <p className="battle-result-aftermath">
          {war
            ? 'Your personal collection is unchanged. War battles do not consume your items or award XP and coins.'
            : 'Every character stays yours and starts the next battle at full health. Used items are consumed.'}
        </p>
      </div>
    </dialog>,
    document.getElementById('hearthfront-root')!,
  );
}
