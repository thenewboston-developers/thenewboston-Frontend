import {useEffect, useId, useRef, useState} from 'react';
import {ChevronLeft, ChevronRight, Eye, Layers3, LoaderCircle, RefreshCw, Shield, ShoppingBag} from 'lucide-react';

import {api, type CardData} from './api';
import {GameCard} from './Card';
import {communityError, communityNumber, type CommunityPage} from './community';

import './profile-cards.css';

interface PublicCard extends CardData {
  in_deck?: boolean;
}

interface PublicDeck {
  cards: PublicCard[];
  capacity: number;
}

interface ProfileCardsProps {
  username: string;
  onCard: (card: CardData) => void;
  view: 'deck' | 'collection';
}

export default function ProfileCards(props: ProfileCardsProps) {
  const {username} = props;
  // A different profile starts with a fresh page and request lifecycle.
  return <ProfileCardBrowser key={username} {...props} />;
}

function ProfileCardBrowser({username, onCard, view}: ProfileCardsProps) {
  const [page, setPage] = useState(1);
  const [collection, setCollection] = useState<CommunityPage<PublicCard> | null>(null);
  const [deck, setDeck] = useState<PublicDeck | null>(null);
  const [collectionLoading, setCollectionLoading] = useState(true);
  const [deckLoading, setDeckLoading] = useState(true);
  const [collectionError, setCollectionError] = useState('');
  const [deckError, setDeckError] = useState('');
  const [collectionRetry, setCollectionRetry] = useState(0);
  const [deckRetry, setDeckRetry] = useState(0);
  const id = useId();
  const toolbar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    setCollectionLoading(true);
    setCollectionError('');
    api<CommunityPage<PublicCard>>(`profiles/${encodeURIComponent(username)}/collection?page=${page}`)
      .then((result) => {
        if (live) setCollection(result);
      })
      .catch((reason) => {
        if (live) setCollectionError(communityError(reason));
      })
      .finally(() => {
        if (live) setCollectionLoading(false);
      });
    return () => {
      live = false;
    };
  }, [username, page, collectionRetry]);

  useEffect(() => {
    let live = true;
    setDeckLoading(true);
    setDeckError('');
    api<PublicDeck>(`profiles/${encodeURIComponent(username)}/deck`)
      .then((result) => {
        if (live) setDeck(result);
      })
      .catch((reason) => {
        if (live) setDeckError(communityError(reason));
      })
      .finally(() => {
        if (live) setDeckLoading(false);
      });
    return () => {
      live = false;
    };
  }, [username, deckRetry]);

  const showingDeck = view === 'deck';
  const cards = showingDeck ? deck?.cards : collection?.results;
  const loading = showingDeck ? deckLoading : collectionLoading;
  const error = showingDeck ? deckError : collectionError;

  function changePage(nextPage: number) {
    if (collectionLoading) return;
    setPage(nextPage);
    toolbar.current?.focus({preventScroll: true});
    toolbar.current?.scrollIntoView({block: 'start'});
  }

  return (
    <section className="community-panel profile-cards" aria-labelledby={`${id}-heading`}>
      <div className="community-panel-heading profile-cards-toolbar" ref={toolbar} tabIndex={-1}>
        <div>
          <span className="eyebrow">{showingDeck ? 'READY FOR THE BATTLEFIELD' : "THE KEEP'S COMPANIONS"}</span>
          <h2 id={`${id}-heading`}>
            {showingDeck ? 'Battle deck' : 'Collection'}
            <span className="profile-card-heading-count">
              {showingDeck
                ? deck
                  ? `${deck.cards.length}/${deck.capacity}`
                  : '—'
                : collection
                  ? communityNumber(collection.count)
                  : '—'}
              <small> cards</small>
            </span>
          </h2>
        </div>
        <span className="profile-cards-readonly">
          <Eye size={13} aria-hidden="true" />
          Public · view only
        </span>
      </div>
      <div aria-busy={loading} className="profile-card-panel">
        <p className="profile-cards-description">
          {showingDeck
            ? `The saved battle deck, shown in order${deck ? ` · ${deck.capacity}-card capacity` : ''}.`
            : 'Owned cards, including those listed on the marketplace.'}
          <span>Select a card to inspect its details.</span>
        </p>
        {error ? (
          <div className="community-request-error" role="alert">
            <p>{error}</p>
            <button
              className="button secondary slim"
              onClick={() =>
                showingDeck ? setDeckRetry((value) => value + 1) : setCollectionRetry((value) => value + 1)
              }
            >
              <RefreshCw size={14} />
              Try again
            </button>
          </div>
        ) : !cards ? (
          <div className="profile-cards-loading" role="status">
            <LoaderCircle className="community-spinner" size={25} />
            <p>{showingDeck ? 'Opening the battle deck…' : 'Opening the collection…'}</p>
          </div>
        ) : cards.length === 0 ? (
          <div className="community-empty">
            {showingDeck ? <Shield size={29} strokeWidth={1.4} /> : <Layers3 size={29} strokeWidth={1.4} />}
            <h3>{showingDeck ? 'No deck saved yet.' : 'The collection is quiet.'}</h3>
            <p>
              {showingDeck
                ? 'Cards will appear here when this keeper saves a battle deck.'
                : 'This keeper has no cards in their collection.'}
            </p>
          </div>
        ) : (
          <>
            {loading && (
              <p className="profile-card-page-loading" role="status">
                <LoaderCircle className="community-spinner" size={14} />
                Loading cards…
              </p>
            )}
            <ol
              className="profile-cards-grid"
              aria-label={showingDeck ? 'Battle deck in saved order' : 'Public card collection'}
            >
              {cards.map((card, index) => (
                <li className="profile-card-entry" key={card.id}>
                  <GameCard card={card} onClick={() => onCard(card)} />
                  <div className="profile-card-membership">
                    {showingDeck ? (
                      <span className="profile-card-slot">
                        <Shield size={11} aria-hidden="true" />
                        Deck slot {String(index + 1).padStart(2, '0')}
                      </span>
                    ) : card.in_deck ? (
                      <span className="profile-card-in-deck">
                        <Shield size={11} aria-hidden="true" />
                        In battle deck
                      </span>
                    ) : null}
                    {card.listed && (
                      <span className="profile-card-listed">
                        <ShoppingBag size={11} aria-hidden="true" />
                        For sale
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
      {!showingDeck && collection && collection.count > 0 && (
        <nav className="community-pagination profile-cards-pagination" aria-label="Public collection pages">
          <p aria-live="polite">
            Page {collection.page} of {Math.max(1, collection.pages)}
            <span> · {communityNumber(collection.count)} cards</span>
          </p>
          <div>
            <button
              disabled={collectionLoading || collection.page <= 1}
              aria-label="Previous collection page"
              onClick={() => changePage(collection.page - 1)}
            >
              <ChevronLeft size={16} />
              Previous
            </button>
            <button
              disabled={collectionLoading || collection.page >= collection.pages}
              aria-label="Next collection page"
              onClick={() => changePage(collection.page + 1)}
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </nav>
      )}
    </section>
  );
}
