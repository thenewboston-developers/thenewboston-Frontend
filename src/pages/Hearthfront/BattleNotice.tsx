import {useEffect, useId, useRef} from 'react';
import {createPortal} from 'react-dom';
import {ArrowRight, Clock3, Swords, X} from 'lucide-react';

import AsyncButton from './AsyncButton';
import {gameScrollElement} from './host';

import './battle-notice.css';

export default function BattleNotice({
  reason,
  onClose,
  onReturn,
  onSignOut,
}: {
  reason: 'started' | 'away' | 'signout';
  onClose: () => void;
  onReturn: () => void;
  onSignOut: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const primaryButton = useRef<HTMLButtonElement>(null);
  const id = useId();
  const away = reason !== 'started';
  const signingOut = reason === 'signout';

  useEffect(() => {
    const element = dialog.current;
    const previousFocus = document.activeElement as HTMLElement | null;
    const {overflow} = gameScrollElement().style;
    gameScrollElement().style.overflow = 'hidden';
    element?.showModal();
    primaryButton.current?.focus({preventScroll: true});
    return () => {
      element?.close();
      gameScrollElement().style.overflow = overflow;
      if (previousFocus?.isConnected) previousFocus.focus({preventScroll: true});
    };
  }, []);

  return createPortal(
    <dialog
      ref={dialog}
      className="battle-notice"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <button className="battle-notice-close" onClick={onClose} aria-label="Close notice">
        <X size={20} />
      </button>
      <span className="battle-notice-icon" aria-hidden="true">
        <Swords size={26} />
      </span>
      <span className="eyebrow">BATTLE IN PROGRESS</span>
      <h2 id={`${id}-title`}>{away ? 'Your battle keeps going.' : 'Your battle has started.'}</h2>
      <p id={`${id}-description`}>
        {signingOut
          ? 'Signing out won’t pause or cancel this match. Sign back in to return to the battle before the round timer runs out.'
          : 'Returning to the keep, visiting another page, or closing the browser won’t pause or cancel this match. It keeps running until it ends.'}
      </p>
      <div className="battle-notice-timer">
        <Clock3 size={21} aria-hidden="true" />
        <p>
          The round timer keeps counting down. When time runs out, your last saved plan resolves; characters without an
          order will Rest.
        </p>
      </div>
      {reason === 'away' && <p>You can return using the battle banner at the top of the page.</p>}
      <div className="battle-notice-actions">
        <AsyncButton ref={primaryButton} className="button primary" onClick={away ? onReturn : onClose}>
          {away ? 'Return to battle' : 'Got it, let’s play'} <ArrowRight size={16} />
        </AsyncButton>
        {signingOut ? (
          <AsyncButton className="button secondary" onClick={onSignOut}>
            Sign out anyway
          </AsyncButton>
        ) : (
          away && (
            <button className="button secondary" onClick={onClose}>
              Keep browsing
            </button>
          )
        )}
      </div>
    </dialog>,
    document.getElementById('hearthfront-root')!,
  );
}
