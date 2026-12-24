import {useEffect, useReducer, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Check,
  Layers3,
  LockKeyhole,
  Shield,
  SkipForward,
  Sparkles,
  X,
} from 'lucide-react';

import type {CardData} from './api';
import AsyncButton from './AsyncButton';
import {type Edition, editionName} from './campaign';
import {CardDescription, CardLevelStats, GameCard} from './Card';
import CoinEarningPanel from './CoinEarningPanel';
import {CoinIcon as Coins} from './CoinIcon';
import EditionCrest from './EditionCrest';
import {gameScrollElement} from './host';
import PackArtwork from './PackArtwork';
import {initialPackReveal, packRevealReducer} from './packOpening';
import {trackProductEvent} from './productAnalytics';
import {playSound, stopSounds} from './sound';
import SoundToggle from './SoundToggle';

import './pack-experience.css';

const number = (value: number) => new Intl.NumberFormat('en-US').format(value);

function cardSummary(card: CardData) {
  const details =
    card.type === 'character'
      ? `${card.element} character. ${card.attack} attack, ${card.health} of ${card.max_health} health. Costs ${card.play_cost} energy to play and ${card.attack_cost} to attack.`
      : `${card.item_type === 'heal' ? `Restores ${card.amount} health` : card.item_type === 'boost' ? `Adds ${card.amount} attack this round` : `Absorbs ${card.amount} damage this round`}. Costs ${card.play_cost} energy. Single use.`;
  return `${card.rarity} ${details}`;
}

export default function PackExperience({
  cost,
  size,
  balance,
  onPurchase,
  editions,
  editionId,
  onEdition,
  onChapter,
  onClose,
  onCollection,
  winReward,
  onEarnCoins,
}: {
  cost: number;
  size: number;
  balance: number;
  onPurchase: () => Promise<CardData[]>;
  editions: Edition[];
  editionId: string;
  onEdition: (id: string) => void;
  onChapter: (id: string) => void;
  onClose: () => void;
  onCollection: () => void;
  winReward: number;
  onEarnCoins: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const gallery = useRef<HTMLUListElement>(null);
  const openingHeading = useRef<HTMLHeadingElement>(null);
  const collectionButton = useRef<HTMLButtonElement>(null);
  const previousRevealed = useRef(0);
  const dismiss = useRef(onClose);
  dismiss.current = onClose;
  const pending = useRef(false);
  const purchased = useRef(false);
  const mounted = useRef(true);
  const [purchasing, setPurchasing] = useState(false);
  const [error, setError] = useState('');
  const [cards, setCards] = useState<CardData[]>([]);
  const [inspectedCard, setInspectedCard] = useState<CardData | null>(null);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const inspectedTrigger = useRef<HTMLButtonElement | null>(null);
  const [reveal, dispatch] = useReducer(packRevealReducer, initialPackReveal);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const complete = reveal.ready && reveal.revealed === reveal.total;
  const affordable = balance >= cost;
  const selectedEdition = editions.find((edition) => edition.id === editionId);
  const unlocked = selectedEdition?.can_buy_packs === true;
  const viewedEdition = useRef<string | null>(null);
  useEffect(() => {
    if (!selectedEdition || viewedEdition.current === editionId) return;
    viewedEdition.current = editionId;
    trackProductEvent('pack_viewed', {
      edition_id: editionId,
      card_count: size,
      coin_amount: cost,
      currency: 'HEARTH',
      edition_unlocked: unlocked,
      affordable,
    });
  }, [selectedEdition, editionId, size, cost, unlocked, affordable]);

  useEffect(() => {
    mounted.current = true;
    const element = dialog.current;
    const previousFocus = document.activeElement as HTMLElement | null;
    const scrollElement = gameScrollElement();
    const {overflow} = scrollElement.style;
    scrollElement.style.overflow = 'hidden';
    element?.showModal();
    return () => {
      mounted.current = false;
      stopSounds();
      element?.close();
      scrollElement.style.overflow = overflow;
      if (previousFocus?.isConnected) previousFocus.focus({preventScroll: true});
    };
  }, []);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (reducedMotion && reveal.ready) dispatch({type: 'all'});
  }, [reducedMotion, reveal.ready]);

  useEffect(() => {
    if (!reveal.ready || complete || reducedMotion || inspectedCard) return;
    const timer = window.setTimeout(
      () => {
        const next = cards[reveal.revealed];
        playSound(next?.rarity === 'legendary' ? 'pack' : next?.rarity === 'rare' ? 'ward' : 'place');
        dispatch({type: 'next'});
      },
      reveal.revealed === 0 ? 750 : 1250,
    );
    return () => window.clearTimeout(timer);
  }, [cards, complete, reducedMotion, reveal.ready, reveal.revealed, inspectedCard]);

  useEffect(() => {
    if (inspectedCard) detailHeading.current?.focus({preventScroll: true});
    else inspectedTrigger.current?.focus({preventScroll: true});
  }, [inspectedCard]);

  useEffect(() => {
    if (reveal.ready) openingHeading.current?.focus({preventScroll: true});
  }, [reveal.ready]);

  useEffect(() => {
    if (complete && document.activeElement === document.body) {
      collectionButton.current?.focus({preventScroll: true});
    }
  }, [complete]);

  useEffect(() => {
    const advancedOne = reveal.revealed === previousRevealed.current + 1;
    previousRevealed.current = reveal.revealed;
    if (!reveal.revealed || !advancedOne || reducedMotion) return;
    const rail = gallery.current;
    const card = rail?.children[reveal.revealed - 1] as HTMLElement | undefined;
    if (rail && card && rail.scrollWidth > rail.clientWidth) {
      rail.scrollTo({
        left: card.offsetLeft - rail.offsetLeft - (rail.clientWidth - card.clientWidth) / 2,
        behavior: 'smooth',
      });
    }
  }, [reducedMotion, reveal.revealed]);

  async function purchase() {
    if (pending.current || purchased.current || !affordable || !unlocked) return;
    pending.current = true;
    setPurchasing(true);
    setError('');
    try {
      const received = await onPurchase();
      purchased.current = true;
      if (!mounted.current) return;
      setCards(received);
      dispatch({type: 'ready', total: received.length, reducedMotion});
      playSound('pack');
    } catch (cause) {
      if (mounted.current)
        setError(cause instanceof Error ? cause.message : 'The pack could not be purchased. Please try again.');
    } finally {
      pending.current = false;
      if (mounted.current) setPurchasing(false);
    }
  }

  function revealAllCards() {
    playSound('select');
    dispatch({type: 'all'});
  }

  const lastRevealed = cards[reveal.revealed - 1];
  return createPortal(
    <dialog
      ref={dialog}
      className={`pack-experience-dialog pack-edition-${editionId} ${reveal.ready ? 'pack-is-open' : 'pack-is-sealed'} ${purchasing ? 'pack-is-purchasing' : ''}`}
      aria-labelledby={inspectedCard ? 'pack-card-detail-title' : 'pack-experience-title'}
      aria-describedby={inspectedCard ? 'pack-card-detail-summary' : 'pack-experience-description'}
      onCancel={(event) => {
        event.preventDefault();
        if (inspectedCard) setInspectedCard(null);
        else if (!pending.current) dismiss.current();
      }}
      onPointerDown={(event) => {
        if (event.button !== 0 || event.target !== event.currentTarget || pending.current) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
          dismiss.current();
      }}
    >
      <div className="pack-dialog-tools">
        <SoundToggle />
        <button
          className="pack-close"
          type="button"
          aria-label="Close card pack"
          disabled={purchasing}
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>
      {!reveal.ready ? (
        <div className="pack-offer">
          <div className="pack-offer-scene" aria-hidden="true">
            <div className="pack-orbit pack-orbit-one" />
            <div className="pack-orbit pack-orbit-two" />
            <PackArtwork size={size} editionId={editionId} />
            <span className="pack-scene-caption">
              <Sparkles size={13} /> Every pack tells a different story
            </span>
          </div>
          <div className="pack-offer-copy">
            <span className="pack-kicker">CHOOSE YOUR EDITION</span>
            <div className="pack-edition-picker" role="group" aria-label="Pack edition">
              {editions.map((edition) => (
                <button
                  key={edition.id}
                  className="pack-edition-choice"
                  aria-pressed={edition.id === editionId}
                  disabled={purchasing}
                  onClick={() => {
                    onEdition(edition.id);
                    setError('');
                  }}
                >
                  <EditionCrest editionId={edition.id} earned={edition.owned} size={17} />
                  {edition.name}
                  {!edition.can_buy_packs && <LockKeyhole size={11} />}
                </button>
              ))}
            </div>
            <h2 id="pack-experience-title">
              Your next chapter
              <br />
              <em>is in the cards.</em>
            </h2>
            <p id="pack-experience-description">
              Unseal {size} random cards from the {editionName(editionId)} edition. Discover unlikely heroes, useful
              items, and a new plan for the battlefield.
            </p>
            <div className="pack-offer-facts">
              <span>
                <Layers3 size={18} />
                <b>{size} cards</b>
                <small>In every pack</small>
              </span>
              <span>
                <Shield size={18} />
                <b>Yours to collect</b>
                <small>Build, battle, or trade</small>
              </span>
            </div>
            <div className="pack-purchase-summary">
              <div>
                <span>One {editionName(editionId)} pack</span>
                <strong>
                  <Coins size={21} />
                  {number(cost)}
                  <small>coins</small>
                </strong>
              </div>
              <p>
                <span>Your balance</span>
                <b>{number(balance)} coins</b>
              </p>
              {affordable && (
                <p>
                  <span>After purchase</span>
                  <span>{number(balance - cost)} coins</span>
                </p>
              )}
            </div>
            {error && (
              <p className="pack-error" role="alert">
                {error}
              </p>
            )}
            {!unlocked && (
              <div className="pack-locked-notice">
                <LockKeyhole size={15} />{' '}
                {!selectedEdition ? (
                  'Edition details are unavailable. Open chapters to reload your edition access.'
                ) : editionId === 'hearthlands' ? (
                  'Your Old Boston Crest is included when you join. Open chapters to refresh your edition access.'
                ) : (
                  <>
                    Win all five stages of this chapter to earn the {editionName(editionId)} Crest. This unlocks access
                    to its packs and marketplace cards. Cards are purchased separately.
                  </>
                )}
                <button className="text-button" onClick={() => onChapter(editionId)}>
                  {selectedEdition && editionId !== 'hearthlands' ? 'Explore the chapter' : 'View chapters'}{' '}
                  <ArrowRight size={14} />
                </button>
              </div>
            )}
            <AsyncButton
              className="button primary pack-buy-button"
              type="button"
              disabled={purchasing || !affordable || !unlocked}
              onClick={purchase}
              loading={purchasing}
              loadingLabel="Securing your cards…"
              autoFocus
            >
              {!selectedEdition || (!unlocked && editionId === 'hearthlands') ? (
                <>Edition unavailable</>
              ) : !unlocked ? (
                <>Crest required</>
              ) : affordable ? (
                <>
                  Buy & open pack <ArrowRight size={18} />
                </>
              ) : (
                <>You need {number(cost - balance)} more coins</>
              )}
            </AsyncButton>
            {!purchasing && (
              <CoinEarningPanel
                balance={balance}
                packCost={cost}
                winReward={winReward}
                onEarnCoins={onEarnCoins}
                compact
              />
            )}
            <p className="pack-odds-note">
              Duplicates can appear. No rarity is guaranteed. Purchased characters stay in your collection and start
              battles at full health. Items are consumed when played.
            </p>
          </div>
        </div>
      ) : (
        <div className="pack-opening">
          <div className="pack-opening-content">
            {inspectedCard && (
              <section className="pack-card-details" aria-labelledby="pack-card-detail-title">
                <button className="pack-detail-back" type="button" onClick={() => setInspectedCard(null)}>
                  <ArrowLeft size={16} /> Back to your cards
                </button>
                <h3 id="pack-card-detail-title" ref={detailHeading} tabIndex={-1}>
                  {inspectedCard.name}
                </h3>
                <div className="pack-card-detail-layout">
                  <div className="pack-card-detail-preview" aria-hidden="true" inert>
                    <GameCard card={inspectedCard} />
                  </div>
                  <div className="pack-card-detail-copy">
                    <p id="pack-card-detail-summary">{cardSummary(inspectedCard)}</p>
                    <CardDescription card={inspectedCard} />
                    <CardLevelStats card={inspectedCard} />
                  </div>
                </div>
              </section>
            )}
            <div hidden={!!inspectedCard}>
              <header className="pack-opening-heading">
                <span className="pack-kicker">{editionName(editionId).toUpperCase()} · PACK OPENED</span>
                <h2 id="pack-experience-title" ref={openingHeading} tabIndex={-1}>
                  {complete ? 'Your new cards.' : 'Your cards are arriving.'}
                </h2>
                <p id="pack-experience-description">
                  All {cards.length} cards are already in your collection.
                  <span className="pack-opening-extra-copy">
                    {' '}
                    {complete
                      ? 'Select a card for its full details.'
                      : 'Watch them arrive, or reveal them all at once.'}
                  </span>
                </p>
              </header>
              <div className="pack-reveal-progress" aria-hidden="true">
                <span>
                  {reveal.revealed} / {reveal.total} revealed
                </span>
                <div>
                  {cards.map((card, index) => (
                    <i key={card.id} className={index < reveal.revealed ? 'is-lit' : ''} />
                  ))}
                </div>
                <span>
                  <Check size={13} /> Added to collection
                </span>
              </div>
              <ul className="pack-results-cards pack-reveal-gallery" ref={gallery} aria-label="Your pack cards">
                {cards.map((card, index) => {
                  const visible = index < reveal.revealed;
                  return (
                    <li
                      className={`pack-reveal-slot ${visible ? `is-revealed pack-rarity-${card.rarity.toLowerCase()}` : 'is-hidden'}`}
                      key={card.id}
                    >
                      <div className="pack-reveal-turner">
                        <div className="pack-reveal-back" aria-hidden="true">
                          <span>HEARTHFRONT</span>
                          <EditionCrest editionId={editionId} size={66} />
                          <strong>{editionName(editionId)}</strong>
                          <small>{String(index + 1).padStart(2, '0')}</small>
                        </div>
                        <div className="pack-reveal-front" aria-hidden={!visible} inert={!visible}>
                          <GameCard
                            card={card}
                            compact
                            onClick={() => {
                              inspectedTrigger.current = document.activeElement as HTMLButtonElement | null;
                              setInspectedCard(card);
                            }}
                          />
                        </div>
                      </div>
                      <div className="pack-card-caption" aria-hidden="true">
                        {visible ? (
                          <>
                            <span className="pack-rarity-mark" />
                            <span className="pack-caption-rarity">{card.rarity}</span>
                            <span>·</span>
                            {card.type}
                          </>
                        ) : (
                          <span>Waiting to be revealed</span>
                        )}
                      </div>
                      {!visible && <span className="sr-only">Card {index + 1} has not been revealed.</span>}
                    </li>
                  );
                })}
              </ul>
              <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
                {complete
                  ? `All ${cards.length} cards revealed and added to your collection.`
                  : lastRevealed
                    ? `Card ${reveal.revealed} of ${reveal.total}: ${lastRevealed.name}, ${lastRevealed.rarity}.`
                    : 'Your cards have arrived. The reveal is beginning.'}
              </p>
            </div>
          </div>
          <footer className={`pack-opening-actions${complete ? ' pack-opening-complete' : ''}`}>
            <p>
              <span className="pack-action-message">
                <Check size={16} /> All {cards.length} cards are in your collection.
              </span>
              {complete && (
                <span className="pack-swipe-hint">
                  <ArrowLeftRight size={15} /> Swipe to review cards
                </span>
              )}
            </p>
            <div className="pack-footer-buttons">
              {!complete && !inspectedCard && (
                <button className="button pack-skip-button" type="button" onClick={revealAllCards}>
                  <SkipForward size={16} /> Reveal all
                </button>
              )}
              <button className="button primary" type="button" onClick={onCollection} ref={collectionButton}>
                Explore your collection <ArrowRight size={17} />
              </button>
            </div>
          </footer>
        </div>
      )}
    </dialog>,
    document.getElementById('hearthfront-root')!,
  );
}
