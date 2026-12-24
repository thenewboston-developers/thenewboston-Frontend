import {useEffect, useRef, useState} from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Crown,
  Layers3,
  LockKeyhole,
  Map,
  Package,
  RotateCcw,
  Search,
  ShieldCheck,
} from 'lucide-react';

import {api, type CardData, type Match} from './api';
import AsyncButton from './AsyncButton';
import {
  type Campaign,
  catalogCard,
  type Edition,
  recommendedStage,
  selectedChapterEdition,
  stageAction,
} from './campaign';
import {GameCard} from './Card';
import ChapterMap from './ChapterMap';
import {CoinIcon} from './CoinIcon';
import EditionCrest from './EditionCrest';

import './chapters.css';

export default function ChaptersPage({
  campaign,
  editions,
  selectedId,
  match,
  busy,
  onSelect,
  onStart,
  onResume,
  onPack,
  onCard,
  onRetry,
  error,
  winReward,
}: {
  campaign: Campaign | null;
  editions: Edition[];
  selectedId: string;
  match: Match | null;
  busy: boolean;
  onSelect: (id: string) => void;
  onStart: (id: string, stage: number) => Promise<unknown>;
  onResume: () => void;
  onPack: (id: string) => void;
  onCard: (card: CardData) => void;
  onRetry: () => void;
  error: string;
  /** Coins credited for each victory, from the server rules. */
  winReward?: number;
}) {
  const [catalog, setCatalog] = useState<CardData[]>([]);
  const [catalogError, setCatalogError] = useState('');
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogAttempt, retryCatalog] = useState(0);
  const [query, setQuery] = useState('');
  const [selectedStage, setSelectedStage] = useState<number | null>(null);
  const catalogSection = useRef<HTMLElement>(null);
  const selected = selectedChapterEdition(campaign, editions, selectedId, match);
  const selectedEditionId = selected?.id;
  const chapter = campaign?.chapters.find((entry) => entry.edition_id === selected?.id);
  const currentStage =
    chapter?.stages.find((stage) => stage.number === selectedStage) || recommendedStage(chapter, match);
  const action = chapter && currentStage ? stageAction(chapter, currentStage, match) : null;
  const nextChapter = campaign?.chapters.find((entry) => entry.order === (chapter?.order ?? -1) + 1);
  const previous = editions.find((edition) => edition.id === selected?.required_crest_id);
  useEffect(() => {
    setSelectedStage(null);
    setQuery('');
  }, [selectedEditionId]);
  useEffect(() => {
    if (!selectedEditionId) return;
    let live = true;
    setCatalogLoading(true);
    setCatalogError('');
    setCatalog([]);
    api<{cards: CardData[]}>(`catalog?edition_id=${encodeURIComponent(selectedEditionId)}`)
      .then((response) => {
        if (live)
          setCatalog(
            response.cards.filter((card) => (card.edition_id || 'hearthlands') === selectedEditionId).map(catalogCard),
          );
      })
      .catch((cause) => {
        if (live) setCatalogError(cause instanceof Error ? cause.message : 'The edition could not be loaded.');
      })
      .finally(() => {
        if (live) setCatalogLoading(false);
      });
    return () => {
      live = false;
    };
  }, [selectedEditionId, catalogAttempt]);
  if (!selected || !campaign)
    return (
      <section className="empty-state" role={error ? 'alert' : 'status'}>
        <Map size={36} />
        <h1>{error ? 'The map needs a moment.' : 'Unfolding your next adventure…'}</h1>
        <p>{error || 'Loading your chapters and crests.'}</p>
        {error && (
          <AsyncButton className="button secondary" onClick={onRetry}>
            Try again
          </AsyncButton>
        )}
      </section>
    );
  const visibleCards = catalog.filter((card) => card.name.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className={`chapters-page edition-theme-${selected.id}`}>
      <div className="page-heading chapter-page-heading">
        <div>
          <span className="eyebrow">BEYOND THE KEEP</span>
          <h1>A world worth collecting.</h1>
          <p>Win chapter stages, unlock new editions, and choose who joins your crew.</p>
        </div>
        <div className="chapter-crest-total">
          <ShieldCheck size={18} />
          <strong>{campaign.crests.length}</strong>
          <span>of {editions.length} crests earned</span>
        </div>
      </div>
      <ol className="chapter-reward-steps" aria-label="How chapter rewards work">
        <li>
          <span aria-hidden="true">1</span>
          <div>
            <h2>Win five stages</h2>
            <p>Play each chapter’s AI battles in order. Your progress is saved after every victory.</p>
          </div>
        </li>
        <li>
          <span aria-hidden="true">2</span>
          <div>
            <h2>Earn the chapter’s crest</h2>
            <p>
              The final victory earns a permanent crest and unlocks access to that edition’s packs and marketplace
              cards.
            </p>
          </div>
        </li>
        <li>
          <span aria-hidden="true">3</span>
          <div>
            <h2>Grow your collection</h2>
            <p>
              Spend coins on the cards you unlock. Cards are purchased separately; earning a crest does not award the
              edition’s cards.
            </p>
          </div>
        </li>
      </ol>
      <nav className="chapter-editions" aria-label="Choose an edition">
        {editions.map((edition) => {
          const progress = campaign.chapters.find((entry) => entry.edition_id === edition.id);
          return (
            <button
              key={edition.id}
              className={`chapter-edition-choice ${edition.id === selected.id ? 'is-selected' : ''}`}
              onClick={() => onSelect(edition.id)}
              aria-current={edition.id === selected.id ? 'page' : undefined}
            >
              <EditionCrest editionId={edition.id} earned={edition.owned} size={38} />
              <span>
                <strong>{edition.name}</strong>
                <small>
                  {edition.owned ? (
                    <>
                      <Check size={10} /> Crest earned
                    </>
                  ) : progress?.unlocked ? (
                    `${progress.completed_stages} / 5 stages complete`
                  ) : (
                    <>
                      <LockKeyhole size={10} /> Undiscovered
                    </>
                  )}
                </small>
              </span>
              <ArrowRight size={14} />
            </button>
          );
        })}
      </nav>
      <section className="chapter-hero" aria-labelledby="chapter-title">
        <img
          src={selected.image_url || `/static/hearthfront/images/editions/${selected.id}-hero.webp`}
          alt=""
          className="chapter-hero-art"
        />
        <div className="chapter-hero-shade" />
        <div className="chapter-hero-copy">
          <span className="chapter-kicker">
            {chapter
              ? `CHAPTER ${String(chapter.order).padStart(2, '0')} · ${selected.name.toUpperCase()} EDITION`
              : 'YOUR FOUNDING EDITION'}
          </span>
          <h2 id="chapter-title">{chapter?.name || 'Home is where the oddballs are.'}</h2>
          <p>{chapter?.description || selected.description}</p>
          <button
            className="chapter-browse-link"
            onClick={() =>
              catalogSection.current?.scrollIntoView({
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
                block: 'start',
              })
            }
          >
            <Layers3 size={16} /> Meet all {selected.card_count} cards <ChevronDown size={15} />
          </button>
        </div>
        <div className="chapter-destination">
          <span>{selected.owned ? 'YOURS, FOR GOOD' : 'YOUR DESTINATION'}</span>
          <EditionCrest editionId={selected.id} earned={selected.owned} size={105} />
          <strong>{selected.crest_name}</strong>
          <small>{selected.owned ? 'Packs & marketplace unlocked' : 'Win all five stages to earn it'}</small>
        </div>
      </section>
      {chapter?.completed && (
        <section className="chapter-home-note">
          <EditionCrest editionId={selected.id} size={45} />
          <div>
            <h3>This crest is part of your story.</h3>
            <p>
              {nextChapter
                ? `You can now buy ${selected.name} packs and marketplace cards. ${nextChapter.name} is ready when you are.`
                : `Every chapter conquered. Buy ${selected.name} packs or marketplace cards to add new choices to your collection.`}
            </p>
          </div>
          <button
            className="button secondary"
            onClick={() => (nextChapter ? onSelect(nextChapter.edition_id) : onPack(selected.id))}
          >
            {nextChapter ? 'Explore the next chapter' : 'Explore edition packs'}
            <ArrowRight size={15} />
          </button>
        </section>
      )}
      {chapter ? (
        <section className="chapter-journey" aria-label={`${chapter.name} stage progress`}>
          <div className="chapter-journey-heading">
            <div>
              <Map size={18} />
              <h3>Your path to the crest</h3>
            </div>
            <div className="chapter-journey-progress">
              <span>
                <strong>{chapter.completed_stages}</strong> / 5 <small>stages complete</small>
              </span>
              <progress value={chapter.completed_stages} max={5} aria-label="Stages completed" />
              <small>
                <ShieldCheck size={11} /> Progress saved after every victory
              </small>
            </div>
          </div>
          {!chapter.unlocked && (
            <div className="chapter-gate">
              <LockKeyhole size={18} />
              <p>
                Earn the <strong>{previous?.crest_name || 'previous chapter’s crest'}</strong> to begin this chapter.
                You can explore every card below while you prepare.
              </p>
              {previous && (
                <button className="text-button" onClick={() => onSelect(previous.id)}>
                  View chapter <ArrowRight size={14} />
                </button>
              )}
            </div>
          )}
          <ChapterMap
            chapter={chapter}
            edition={selected}
            selectedStage={currentStage?.number}
            onSelect={setSelectedStage}
          />
          {currentStage && action && (
            <div className="chapter-stage-detail" aria-live="polite">
              <div>
                <span className="eyebrow">
                  {currentStage.is_boss ? 'THE FINAL CHALLENGE' : `STAGE ${currentStage.number} · YOUR OPPONENT`}
                </span>
                <h3>{currentStage.opponent_name}</h3>
                <p>{currentStage.description}</p>
                {currentStage.boss_ability && (
                  <div className={`chapter-boss-ability boss-${currentStage.boss_ability.id}`}>
                    <Crown size={16} aria-hidden="true" />
                    <div>
                      <span>Boss ability</span>
                      <b>{currentStage.boss_ability.name}</b>
                      <p>{currentStage.boss_ability.description}</p>
                    </div>
                  </div>
                )}
                <span className="chapter-safe-note">
                  <ShieldCheck size={13} /> Your characters stay yours and start every battle at full health.
                </span>
                {!!winReward && (
                  <span className="chapter-safe-note chapter-reward-note">
                    <CoinIcon size={13} aria-hidden="true" /> Every victory earns {winReward} coins. Surviving
                    characters earn XP.
                  </span>
                )}
              </div>
              <div className="chapter-stage-actions">
                <AsyncButton
                  className="button primary"
                  disabled={busy || action.disabled}
                  onClick={() => (action.resume ? onResume() : onStart(chapter.id, currentStage.number))}
                >
                  {busy ? 'Preparing the battlefield…' : action.label}
                  {!busy && (currentStage.completed ? <RotateCcw size={16} /> : <ArrowRight size={16} />)}
                </AsyncButton>
                {match?.status === 'active' && !action.resume && (
                  <AsyncButton className="text-button" onClick={onResume}>
                    Return to your active battle <ArrowRight size={13} />
                  </AsyncButton>
                )}
                {currentStage.completed && <small>Your saved progress and crest are permanent.</small>}
              </div>
            </div>
          )}
        </section>
      ) : (
        <section className="chapter-home-note">
          <EditionCrest editionId="hearthlands" size={45} />
          <div>
            <h3>A crest to call your own.</h3>
            <p>
              You begin with the Old Boston Crest and a ready-to-play starter deck. Old Boston packs and marketplace
              cards are already unlocked. Spend coins to add more cards, or win chapters to unlock the other editions.
            </p>
          </div>
          <button className="button secondary" onClick={() => onSelect('oddwick')}>
            Begin your first chapter <ArrowRight size={15} />
          </button>
        </section>
      )}
      <section className="edition-catalog" ref={catalogSection} aria-labelledby="edition-catalog-title">
        <div className="section-heading">
          <div>
            <span className="eyebrow">
              {selected.name.toUpperCase()} · {selected.card_count} CARDS
            </span>
            <h2 id="edition-catalog-title">Meet the {selected.name} cards.</h2>
            <p>
              Browse this edition’s full roster. Add cards through packs or marketplace purchases, then choose your
              24-card battle deck.
            </p>
          </div>
          {selected.can_buy_packs ? (
            <button className="button primary" onClick={() => onPack(selected.id)}>
              <Package size={16} /> Open {selected.name} packs
            </button>
          ) : (
            <span className="edition-catalog-lock">
              <LockKeyhole size={15} />
              {selected.crest_name} required
            </span>
          )}
        </div>
        {!selected.owned && (
          <p className="edition-access-note">
            <LockKeyhole size={15} /> Earn the {selected.crest_name} to unlock purchases from this edition. Completing
            the chapter does not automatically add these cards to your collection.
          </p>
        )}
        <label className="search-field edition-catalog-search">
          <Search size={17} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`Search ${selected.name} cards…`}
            aria-label="Search edition cards"
          />
        </label>
        {catalogLoading ? (
          <p className="edition-catalog-status" role="status">
            Meeting the locals…
          </p>
        ) : catalogError ? (
          <div className="edition-catalog-status" role="alert">
            <p>{catalogError}</p>
            <button className="button secondary" onClick={() => retryCatalog((value) => value + 1)}>
              Try again
            </button>
          </div>
        ) : (
          <>
            <div className="edition-catalog-grid">
              {visibleCards.map((card) => (
                <GameCard key={card.definition_id} card={card} onClick={() => onCard(card)} />
              ))}
            </div>
            {!visibleCards.length && (
              <p className="edition-catalog-status">No cards match that name. Try another search.</p>
            )}
          </>
        )}
      </section>
    </div>
  );
}
