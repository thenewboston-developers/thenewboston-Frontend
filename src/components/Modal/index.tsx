import {KeyboardEvent as ReactKeyboardEvent, ReactNode, useEffect, useId, useRef} from 'react';
import {createPortal} from 'react-dom';
import {mdiClose} from '@mdi/js';
import MdiIcon from '@mdi/react';
import noop from 'lodash/noop';

import {SFC} from 'types';

import * as S from './Styles';

export interface ModalProps {
  children: ReactNode;
  close(): void;
  disableOverlayClick?: boolean;
  header: ReactNode;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not(:disabled)',
  'input:not(:disabled):not([type="hidden"])',
  'select:not(:disabled)',
  'textarea:not(:disabled)',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

// The open modals in the order they were opened: Escape closes only the last one
const openModals: symbol[] = [];

// The elements Tab can reach: drawn, and not in a part of the dialog that is switched off
const getFocusableElements = (container: HTMLElement): HTMLElement[] => {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => element.getClientRects().length > 0 && !element.closest('[inert]'),
  );
};

const Modal: SFC<ModalProps> = ({children, className, close, disableOverlayClick = false, header}) => {
  const closeRef = useRef(close);
  const dialogRef = useRef<HTMLDivElement>(null);
  const disableOverlayClickRef = useRef(disableOverlayClick);
  const headingId = useId();

  useEffect(() => {
    closeRef.current = close;
    disableOverlayClickRef.current = disableOverlayClick;
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const token = Symbol('modal');
    openModals.push(token);

    // Keyboard and screen reader users start inside the dialog, unless its content has taken the focus already
    if (dialog && !dialog.contains(document.activeElement)) dialog.focus();

    // A control that handles Escape itself, such as an open menu, prevents the default or stops the event
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (openModals[openModals.length - 1] !== token || disableOverlayClickRef.current) return;
      event.preventDefault();
      closeRef.current();
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      openModals.splice(openModals.indexOf(token), 1);
      if (previouslyFocused?.isConnected) previouslyFocused.focus({preventScroll: true});
    };
  }, []);

  // Tab stays inside the dialog. Popovers of the dialog live outside it in the page and keep their own tab order.
  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const dialog = dialogRef.current;
    if (event.key !== 'Tab' || !dialog || !dialog.contains(event.target as Node)) return;

    const focusable = getFocusableElements(dialog);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (!first) {
      event.preventDefault();
    } else if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <>
      <S.Overlay onClick={disableOverlayClick ? noop : close} />
      <S.Modal
        aria-labelledby={headingId}
        aria-modal="true"
        className={className}
        onKeyDown={handleKeyDown}
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <S.Header>
          <S.Heading id={headingId}>{header}</S.Heading>
          <S.CloseButton aria-label="Close" onClick={close} type="button">
            <MdiIcon path={mdiClose} size="24px" />
          </S.CloseButton>
        </S.Header>
        <S.Content>{children}</S.Content>
      </S.Modal>
    </>,
    document.getElementById('modal-root') as HTMLElement,
  );
};

export default Modal;
export {ModalBody, ModalFooter} from './Styles';
