// A task that takes over the screen until it is finished or put away: the page behind it is dimmed and out of reach,
// Tab stays inside, and the focus goes back to where it came from afterwards. It is drawn over the whole page but under
// the game's floating messages, so a refused order can still say why. Those float at the top of the screen while a
// dialog is open (see Notices), clear of the summary and buttons a dialog keeps along its bottom edge.

import {KeyboardEvent as ReactKeyboardEvent, MouseEvent, ReactNode, useEffect, useRef} from 'react';
import {createPortal} from 'react-dom';

import * as S from './Styles';

const FOCUSABLE = [
  'a[href]',
  'button:not(:disabled)',
  'input:not(:disabled):not([type="hidden"])',
  'select:not(:disabled)',
  'textarea:not(:disabled)',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

// The elements Tab can reach: drawn, and not in a part of the dialog that is switched off
const tabStops = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) => element.getClientRects().length > 0 && !element.closest('[inert]'),
  );

const Dialog = ({
  children,
  compact,
  labelledBy,
  onDismiss,
  onEscape,
  returnTo,
  side,
}: {
  children: ReactNode;
  // A form-sized dialog in the middle of the screen, rather than one that takes most of it
  compact?: boolean;
  // The id of the dialog's title
  labelledBy: string;
  // A press on the dimmed page around the dialog
  onDismiss: () => void;
  // Escape, from anywhere. The dialog decides what that undoes.
  onEscape: () => void;
  // Where the focus goes afterwards when what opened the dialog is no longer on the page
  returnTo?: () => HTMLElement | null;
  // A panel along the right edge of the screen, which leaves the page beside it in sight
  side?: boolean;
}) => {
  const dialog = useRef<HTMLDivElement>(null);
  // The latest callbacks, so the listeners below are set up once
  const latest = useRef({onEscape, returnTo});
  latest.current = {onEscape, returnTo};
  // A press that began on the dimmed page. A drag that began on a map and ended out there is not one.
  const pressedOutside = useRef(false);

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget && pressedOutside.current) onDismiss();
    pressedOutside.current = false;
  };

  // Tab stays inside the dialog, and Escape pressed inside it is the dialog's to answer
  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const element = dialog.current;
    if (!element) return;
    if (event.key === 'Escape') {
      onEscape();
      return;
    }
    if (event.key !== 'Tab') return;
    const stops = tabStops(element);
    const first = stops[0];
    const last = stops[stops.length - 1];
    if (!first) event.preventDefault();
    else if (event.shiftKey && (document.activeElement === first || document.activeElement === element)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement as HTMLElement | null;
    // Keyboard and screen reader users start inside the dialog, unless its content has taken the focus already
    if (element && !element.contains(document.activeElement)) element.focus({preventScroll: true});

    // The focus can rest on the page itself, after a press on the dimmed part or when the button that had it was
    // switched off. The dialog hears no key from there, so Escape is answered here and Tab leads back inside.
    const handleKey = (event: KeyboardEvent) => {
      if (!element || element.contains(event.target as Node)) return;
      if (event.key === 'Escape') latest.current.onEscape();
      if (event.key !== 'Tab') return;
      event.preventDefault();
      const stops = tabStops(element);
      (stops[event.shiftKey ? stops.length - 1 : 0] ?? element).focus({preventScroll: true});
    };

    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      const next = opener?.isConnected ? opener : latest.current.returnTo?.();
      next?.focus({preventScroll: true});
    };
  }, []);

  return createPortal(
    <S.Overlay
      $compact={compact}
      $side={side}
      data-tribes-dialog=""
      onClick={handleClick}
      onPointerDown={(event) => {
        pressedOutside.current = event.target === event.currentTarget;
      }}
    >
      <S.Dialog
        $compact={compact}
        $side={side}
        aria-labelledby={labelledBy}
        aria-modal="true"
        onKeyDown={handleKeyDown}
        ref={dialog}
        role="dialog"
        tabIndex={-1}
      >
        {children}
      </S.Dialog>
    </S.Overlay>,
    document.body,
  );
};

export default Dialog;
