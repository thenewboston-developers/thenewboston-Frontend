import {type ComponentPropsWithRef, type MouseEvent, type ReactNode, useRef, useState} from 'react';

import './async-button.css';

type AsyncButtonProps = Omit<ComponentPropsWithRef<'button'>, 'onClick'> & {
  loading?: boolean;
  loadingLabel?: ReactNode;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => unknown;
};

/** Return the request from onClick, or pass loading for a form submission. */
export default function AsyncButton({
  loading = false,
  loadingLabel,
  disabled,
  className = '',
  children,
  onClick,
  ...props
}: AsyncButtonProps) {
  const [pending, setPending] = useState(false);
  const inFlight = useRef(false);
  const working = loading || pending;

  async function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (working || disabled || inFlight.current) {
      event.preventDefault();
      return;
    }
    const result = onClick?.(event);
    if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
      inFlight.current = true;
      setPending(true);
      try {
        await result;
      } finally {
        inFlight.current = false;
        setPending(false);
      }
    }
  }

  return (
    <button
      {...props}
      className={`async-button ${className}`.trim()}
      disabled={disabled || working}
      aria-busy={working}
      onClick={handleClick}
    >
      {working && <span className="async-button-spinner" aria-hidden="true" />}
      {working && loadingLabel !== undefined ? loadingLabel : children}
      {working && (
        <span className="async-button-status" role="status">
          Please wait.
        </span>
      )}
    </button>
  );
}
