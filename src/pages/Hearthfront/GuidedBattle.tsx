import {useEffect, useId, useReducer, useRef} from 'react';
import {ArrowRight, Check, Flag, Heart, LockKeyhole, RotateCcw, Shield, Sparkles, Swords, Zap} from 'lucide-react';

import {CharacterArt} from './Art';
import AsyncButton from './AsyncButton';
import {CoinIcon} from './CoinIcon';
import {
  canLockPractice,
  initialPracticeState,
  PRACTICE_CARDS,
  type PracticeCard,
  type PracticeOrder,
  practiceReducer,
  type PracticeStep,
  practiceTargetLane,
} from './practiceBattleState';
import WorldSceneArt from './WorldSceneArt';

import './guided-battle.css';

const lessons: Record<PracticeStep, {title: string; text: string}> = {
  'select-gary': {
    title: 'First, choose a character.',
    text: 'Your hand is below. Gary costs 1 energy to play, and you have 1. Select his card to get started.',
  },
  'place-gary': {
    title: 'Place Gary on your side.',
    text: 'The bottom row belongs to you. Choose the highlighted space in lane 1. In a real match, you can use any empty lane on your side.',
  },
  'lock-one': {
    title: 'Placing is only part of a plan.',
    text: 'Gary is placed with Rest selected. Playing him used your 1 energy; an Attack or Guard order would cost 1 more. Choose Engage to finish this round.',
  },
  'result-one': {
    title: 'Both plans reveal together.',
    text: 'Your opponent placed a Gary, too. Both characters rested. Nobody attacked, so both forts still have 25 health. Start round 2 for 2 fresh energy.',
  },
  'select-steve': {
    title: 'A fresh round, a bigger budget.',
    text: 'You now have 2 energy, and Gary is still on the field. Choose Steve for 1 energy. Save the other 1 for Gary’s order.',
  },
  'place-steve': {
    title: 'Find an open enemy lane.',
    text: 'Place Steve in your highlighted lane 3. There’s nobody opposite him. When he attacks, he can reach the enemy fort.',
  },
  'guard-two': {
    title: 'Give Gary a Guard order.',
    text: 'Gary faces an enemy. Spend your last 1 energy on Guard. Guard halves incoming damage, rounded up. Orders are hidden until both sides engage.',
  },
  'lock-two': {
    title: 'Your second plan is ready.',
    text: 'Steve’s placement costs 1, and Gary’s Guard costs 1. Steve will Rest because you haven’t given him another order. Choose Engage to see what happens.',
  },
  'result-two': {
    title: 'Gary holds the lane.',
    text: 'The enemy Gary attacked for 2. Your Guard reduced that to 1: Gary now has 2 health. Steve rested, so the enemy fort took no damage. Let’s change that.',
  },
  'attack-three': {
    title: 'Tell Steve to attack.',
    text: 'Round 3 gives you 3 fresh energy. Everyone defaults to Rest again, including Gary. Give Steve an Attack order for 1 energy.',
  },
  'guard-three': {
    title: 'Remember to defend, too.',
    text: 'Steve is ready to attack. Gary’s last Guard order ended with round 2, so give him Guard again for 1 energy.',
  },
  'lock-three': {
    title: 'Two orders. One reveal.',
    text: 'Steve will attack while Gary guards. You have 1 energy left; you don’t have to spend it all. Unused energy won’t carry into the next round. Choose Engage when you’re ready.',
  },
  complete: {
    title: 'You’ve learned your first battle plan.',
    text: 'Both sides acted together. Steve hit the open lane for 3 fort damage, while Gary blocked the enemy and lost only 1 health. In a full match, keep planning until a fort reaches zero.',
  },
};

function PracticeFort({enemy, health}: {enemy?: boolean; health: number}) {
  return (
    <div className={`practice-fort ${enemy ? 'is-enemy' : 'is-yours'}`}>
      <div className="practice-fort-art" aria-hidden="true">
        <WorldSceneArt filename={`${enemy ? 'enemy' : 'player'}-fort.png`} sizes="90px" />
      </div>
      <div>
        <span>{enemy ? 'Enemy fort' : 'Your fort'}</span>
        <div
          className="practice-health-track"
          role="meter"
          aria-label={`${enemy ? 'Enemy' : 'Your'} fort health`}
          aria-valuemin={0}
          aria-valuemax={25}
          aria-valuenow={health}
        >
          <i style={{width: `${(health / 25) * 100}%`}} />
        </div>
      </div>
      <strong>
        <Heart size={17} aria-hidden="true" /> {health} <small>/ 25</small>
      </strong>
    </div>
  );
}

function PracticeCharacter({
  card,
  health,
  order,
  hidden,
  highlighted,
}: {
  card: PracticeCard;
  health: number;
  order: PracticeOrder;
  hidden?: boolean;
  highlighted?: boolean;
}) {
  const character = PRACTICE_CARDS[card];
  const OrderIcon = hidden ? LockKeyhole : order === 'attack' ? Swords : order === 'guard' ? Shield : Sparkles;
  return (
    <div
      className={`practice-character element-${character.element} ${highlighted ? 'is-next' : ''}`}
      role="group"
      aria-label={`${character.name}, ${character.attack} attack, ${health} health, ${hidden ? 'hidden enemy order' : `order: ${order}`}`}
    >
      <div className="practice-portrait" aria-hidden="true">
        <CharacterArt name={character.name} element={character.element} sizes="(max-width: 680px) 22vw, 140px" />
      </div>
      <strong className="practice-character-name">{character.short}</strong>
      <span className="practice-character-stats" aria-hidden="true">
        <span>
          <Swords size={12} /> {character.attack}
        </span>
        <span>
          <Heart size={12} /> {health}
        </span>
      </span>
      <span className={`practice-character-order order-${hidden ? 'hidden' : order}`}>
        <OrderIcon size={12} aria-hidden="true" />
        {hidden ? 'Hidden' : order === 'attack' ? 'Attack' : order === 'guard' ? 'Guard' : 'Rest'}
      </span>
    </div>
  );
}

export default function GuidedBattle({
  onExit,
  onComplete,
  onStartBattle,
  startBattleLabel = 'Begin campaign',
  winReward,
}: {
  onExit: () => void;
  onComplete: () => void;
  onStartBattle: () => void;
  startBattleLabel?: string;
  winReward: number;
}) {
  const id = useId();
  const [state, dispatch] = useReducer(practiceReducer, undefined, initialPracticeState);
  const nextAction = useRef<HTMLButtonElement>(null);
  const completed = useRef(false);
  const lesson = lessons[state.step];
  const targetLane = practiceTargetLane(state);
  const finished = state.step === 'complete';
  const showingResult = ['result-one', 'result-two', 'complete'].includes(state.step);
  const orderCard = state.step === 'attack-three' ? 'steve' : 'gary';
  const givingOrder = ['guard-two', 'attack-three', 'guard-three'].includes(state.step);
  const nextOrder = state.step === 'attack-three' ? 'attack' : 'guard';

  useEffect(() => {
    nextAction.current?.focus();
  }, [state.step]);

  useEffect(() => {
    if (state.step === 'complete' && !completed.current) {
      completed.current = true;
      onComplete();
    }
  }, [state.step, onComplete]);

  function restart() {
    completed.current = false;
    dispatch({type: 'restart'});
  }

  return (
    <section className="guided-battle" aria-labelledby={`${id}-title`}>
      <header className="practice-page-heading">
        <div>
          <span className="practice-eyebrow">
            <Shield size={15} aria-hidden="true" /> Welcome to the practice yard
          </span>
          <h1 id={`${id}-title`}>Your first three rounds.</h1>
          <p>Learn at your own pace. No timer, no rewards, and no changes to your collection.</p>
        </div>
        <div className="practice-page-actions">
          <button type="button" onClick={restart} aria-label="Restart guided battle">
            <RotateCcw size={15} aria-hidden="true" /> Restart
          </button>
          <button type="button" onClick={onExit}>
            {finished ? 'Back to the keep' : 'Skip for now'}
          </button>
        </div>
      </header>

      <ol className="practice-progress" aria-label="Practice rounds">
        {['Place your heroes', 'Defend your lane', 'Attack an opening'].map((label, index) => (
          <li
            key={label}
            className={state.round === index + 1 ? 'is-current' : state.round > index + 1 ? 'is-done' : ''}
            aria-current={state.round === index + 1 && !finished ? 'step' : undefined}
          >
            <span>{state.round > index + 1 || finished ? <Check size={16} aria-hidden="true" /> : index + 1}</span>
            <strong>{label}</strong>
          </li>
        ))}
      </ol>

      <div className="practice-layout">
        <section className={`practice-coach ${finished ? 'is-complete' : ''}`} aria-labelledby={`${id}-lesson`}>
          <div className="practice-round-label">
            {finished ? <Flag size={17} aria-hidden="true" /> : <Sparkles size={17} aria-hidden="true" />}
            {finished ? 'Practice complete' : `Round ${state.round} of 3`}
          </div>
          <div className="practice-lesson" aria-live="polite" aria-atomic="true">
            <h2 id={`${id}-lesson`}>{lesson.title}</h2>
            <p>{lesson.text}</p>
          </div>

          {!finished && (
            <div
              className="practice-energy"
              aria-label={`${state.energy} energy left out of ${state.round} this round`}
            >
              <Zap size={23} aria-hidden="true" />
              <div>
                <strong>
                  {state.energy} <span>energy left</span>
                </strong>
                <small>of {state.round} this round · refreshes next round</small>
              </div>
            </div>
          )}

          {!finished && (
            <section className="practice-hand" aria-label="Your practice hand">
              <div className="practice-hand-heading">
                <strong>Your hand</strong>
                <span>Choose a card to place</span>
              </div>
              {(['gary', 'steve'] as const)
                .filter((card) => !state.lanes.includes(card))
                .map((card) => {
                  const character = PRACTICE_CARDS[card];
                  const active = state.step === `select-${card}`;
                  return (
                    <button
                      key={card}
                      type="button"
                      className={`practice-hand-card ${state.selected === card ? 'is-selected' : ''} ${active ? 'is-next' : ''}`}
                      ref={active ? nextAction : undefined}
                      disabled={!active}
                      aria-pressed={state.selected === card}
                      onClick={() => dispatch({type: 'select', card})}
                    >
                      <span className="practice-hand-portrait">
                        <CharacterArt name={character.name} element={character.element} sizes="72px" />
                      </span>
                      <span className="practice-hand-card-copy">
                        <strong>{character.name}</strong>
                        <span>Play: {character.playCost} energy</span>
                        <small>
                          {character.attack} attack strength · {character.health} health
                        </small>
                      </span>
                      {state.selected === card ? (
                        <Check size={18} aria-hidden="true" />
                      ) : (
                        <ArrowRight size={18} aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              {state.lanes.includes('steve') && (
                <p className="practice-empty-hand">
                  Your two practice characters are on the field. Give them orders below.
                </p>
              )}
            </section>
          )}

          {givingOrder && (
            <div className="practice-order-action">
              <span>Order for {PRACTICE_CARDS[orderCard].short}</span>
              <button
                className="practice-primary"
                type="button"
                ref={nextAction}
                onClick={() => dispatch({type: 'order', card: orderCard, order: nextOrder})}
              >
                {nextOrder === 'attack' ? (
                  <Swords size={18} aria-hidden="true" />
                ) : (
                  <Shield size={18} aria-hidden="true" />
                )}
                {nextOrder === 'attack' ? 'Attack' : 'Guard'} · 1 energy
              </button>
            </div>
          )}

          {!finished && (
            <div className="practice-next-action">
              {showingResult ? (
                <button
                  type="button"
                  className="practice-primary"
                  ref={nextAction}
                  onClick={() => dispatch({type: 'continue'})}
                >
                  Start round {state.round + 1}
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  className="practice-primary"
                  disabled={!canLockPractice(state)}
                  ref={canLockPractice(state) ? nextAction : undefined}
                  onClick={() => dispatch({type: 'lock'})}
                >
                  <Swords size={17} aria-hidden="true" /> Engage
                </button>
              )}
              {!showingResult && (
                <p>
                  {targetLane !== null
                    ? `Choose the highlighted space in your lane ${targetLane + 1}.`
                    : givingOrder
                      ? 'Choose the order above to finish your plan.'
                      : canLockPractice(state)
                        ? 'Both plans reveal and resolve together.'
                        : 'Select the highlighted card in your hand.'}
                </p>
              )}
            </div>
          )}

          {finished && (
            <div className="practice-completion">
              <div className="practice-earned-lesson">
                <Check size={19} aria-hidden="true" />
                <span>Place characters. Give fresh orders. Engage.</span>
              </div>
              <p>
                <CoinIcon size={18} aria-hidden="true" /> Win a real AI battle to earn{' '}
                <strong>{winReward} coins.</strong>
              </p>
              <AsyncButton type="button" className="practice-primary" ref={nextAction} onClick={onStartBattle}>
                {startBattleLabel}
                <ArrowRight size={18} aria-hidden="true" />
              </AsyncButton>
              <button type="button" className="practice-replay" onClick={restart}>
                <RotateCcw size={16} aria-hidden="true" /> Play the practice again
              </button>
            </div>
          )}

          <p className="practice-rule-note">
            Energy starts at 1 and increases by 1 each round, up to 8. Unused energy does not carry over. Every
            character starts each new round on Rest.
          </p>
        </section>

        <section className="practice-board" aria-label="Practice battlefield with four lanes">
          <PracticeFort enemy health={state.enemyHealth} />
          <div className="practice-side-label is-enemy">
            <Swords size={15} aria-hidden="true" />
            <strong>Enemy side</strong>
            <span>{showingResult ? 'Orders revealed' : 'Their orders stay hidden'}</span>
          </div>
          <div className="practice-lanes enemy-practice-lanes">
            {[0, 1, 2, 3].map((lane) => (
              <div key={lane} className="practice-lane" role="group" aria-label={`Enemy lane ${lane + 1}`}>
                <span className="practice-lane-number">Lane {lane + 1}</span>
                {lane === 0 && state.enemyPresent ? (
                  <PracticeCharacter
                    card="gary"
                    health={3}
                    order={state.round === 1 ? 'rest' : 'attack'}
                    hidden={!showingResult}
                  />
                ) : (
                  <div className="practice-empty-lane">
                    <span>Open enemy lane</span>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="practice-frontline">
            <span />
            Four lanes. Attack straight ahead.
            <span />
          </div>
          <div className="practice-side-label is-yours">
            <Shield size={15} aria-hidden="true" />
            <strong>Your side</strong>
            <span>Place your characters here</span>
          </div>
          <div className="practice-lanes your-practice-lanes">
            {state.lanes.map((card, lane) => (
              <div key={lane} className="practice-lane" role="group" aria-label={`Your lane ${lane + 1}`}>
                {card ? (
                  <PracticeCharacter
                    card={card}
                    health={card === 'gary' ? state.garyHealth : 1}
                    order={state.orders[card]}
                    highlighted={givingOrder && card === orderCard}
                  />
                ) : (
                  <button
                    type="button"
                    className={`practice-empty-lane ${targetLane === lane ? 'is-target' : ''}`}
                    disabled={targetLane !== lane}
                    ref={targetLane === lane ? nextAction : undefined}
                    onClick={() => dispatch({type: 'place', lane})}
                    aria-label={
                      targetLane === lane
                        ? `Place ${PRACTICE_CARDS[state.selected!].short} in your lane ${lane + 1}`
                        : `Your lane ${lane + 1}, empty`
                    }
                  >
                    {targetLane === lane ? (
                      <>
                        <span className="practice-place-plus" aria-hidden="true">
                          +
                        </span>
                        <strong>Place {PRACTICE_CARDS[state.selected!].short}</strong>
                      </>
                    ) : (
                      <span>Your empty lane</span>
                    )}
                  </button>
                )}
                <span className="practice-lane-number">Lane {lane + 1}</span>
              </div>
            ))}
          </div>
          <PracticeFort health={25} />
          <p className="practice-board-caption">
            <LockKeyhole size={14} aria-hidden="true" />
            {showingResult
              ? 'Both sides’ orders resolved at the same time.'
              : 'Your plan stays hidden until both sides engage.'}
          </p>
        </section>
      </div>
    </section>
  );
}
