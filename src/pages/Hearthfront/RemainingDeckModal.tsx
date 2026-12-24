import {useEffect, useId, useRef} from 'react';
import {createPortal} from 'react-dom';
import {Heart, Layers3, Swords, X, Zap} from 'lucide-react';

import type {CardData} from './api';
import {CharacterArt} from './Art';
import {ElementIcon} from './Card';
import {cardSkill} from './cardText';

import './remaining-deck.css';

/** Receives only the owner's server-filtered, unordered live draw pile. */
export default function RemainingDeckModal({cards, onClose}: {cards: CardData[]; onClose: () => void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    const previousFocus = document.activeElement;
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    closeButton.current?.focus();
    return () => {
      element?.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({preventScroll: true});
    };
  }, []);

  return createPortal(
    <dialog
      ref={dialog}
      className="remaining-deck-dialog ph-no-capture ph-mask"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        if (event.button === 0 && event.target === event.currentTarget) {
          const bounds = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom
          ) {
            // Keep the ensuing mouse focus change from overriding the restored opener.
            event.preventDefault();
            onClose();
          }
        }
      }}
    >
      <button
        ref={closeButton}
        type="button"
        className="remaining-deck-close"
        aria-label="Close remaining deck"
        onClick={onClose}
      >
        <X size={20} />
      </button>
      <div className="remaining-deck-heading">
        <Layers3 size={25} aria-hidden="true" />
        <div>
          <p>PLAN YOUR NEXT TURNS</p>
          <h2 id={`${id}-title`}>Your remaining deck</h2>
        </div>
        <span className="remaining-deck-total">
          <b>{cards.length}</b> {cards.length === 1 ? 'card' : 'cards'}
        </span>
      </div>
      <p id={`${id}-description`} className="remaining-deck-description">
        Draw one card each new round. Cards below are sorted by play cost; their draw order is hidden.
      </p>
      <p className="remaining-deck-timer">The battle timer continues while you browse.</p>
      {cards.length ? (
        <ul className="remaining-deck-list">
          {cards.map((card) => (
            <li key={card.id} className="remaining-deck-card">
              <div className="remaining-deck-art">
                <CharacterArt name={card.name} element={card.element} item={card.type === 'item'} />
              </div>
              <div className="remaining-deck-card-info">
                <span className={`remaining-deck-kind ${card.element?.toLowerCase() || 'item'}`}>
                  {card.type === 'character' ? (
                    <>
                      <ElementIcon element={card.element} /> {card.element} · Level {card.level}
                    </>
                  ) : (
                    'Item'
                  )}
                </span>
                <h3>{card.name}</h3>
                <div className="remaining-deck-stats">
                  <span aria-label={`${card.play_cost} energy to play`}>
                    <Zap size={13} aria-hidden="true" /> <b>{card.play_cost}</b> to play
                  </span>
                  {card.type === 'character' && (
                    <>
                      <span aria-label={`${card.effective_attack ?? card.attack} attack`}>
                        <Swords size={13} aria-hidden="true" /> {card.effective_attack ?? card.attack}
                      </span>
                      <span aria-label={`${card.health} health`}>
                        <Heart size={13} aria-hidden="true" /> {card.health}
                      </span>
                    </>
                  )}
                </div>
                {card.type === 'item' && <p>{cardSkill(card, true)}</p>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="remaining-deck-empty">
          <Layers3 size={32} aria-hidden="true" />
          <h3>Your deck is empty</h3>
          <p>No more cards will be drawn. Use the cards in your hand and on the battlefield.</p>
        </div>
      )}
    </dialog>,
    document.getElementById('hearthfront-root')!,
  );
}
