import {act, useEffect, useRef} from 'react';
import {createRoot, Root} from 'react-dom/client';

import Modal from '.';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let modalRoot: HTMLDivElement;
let root: Root;

const pressEscape = (target: EventTarget = document.body) => {
  const event = new KeyboardEvent('keydown', {bubbles: true, cancelable: true, key: 'Escape'});
  act(() => {
    target.dispatchEvent(event);
  });
  return event;
};

const render = (node: React.ReactNode) => act(() => root.render(node));

beforeEach(() => {
  container = document.createElement('div');
  modalRoot = document.createElement('div');
  modalRoot.id = 'modal-root';
  document.body.append(container, modalRoot);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  modalRoot.remove();
});

describe('Modal', () => {
  it('is a labelled dialog that takes the focus and gives it back when it closes', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();

    render(
      <Modal close={jest.fn()} header="Likes">
        content
      </Modal>,
    );

    const dialog = modalRoot.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(document.getElementById(dialog.getAttribute('aria-labelledby')!)).toHaveTextContent('Likes');
    expect(document.activeElement).toBe(dialog);

    render(null);
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  it('leaves the focus with content that took it', () => {
    const Field = () => {
      const inputRef = useRef<HTMLInputElement>(null);

      useEffect(() => {
        inputRef.current?.focus();
      }, []);

      return <input ref={inputRef} />;
    };

    render(
      <Modal close={jest.fn()} header="Edit">
        <Field />
      </Modal>,
    );

    expect(document.activeElement).toBe(modalRoot.querySelector('input'));
  });

  it('closes with the close button, a click next to it and Escape', () => {
    const close = jest.fn();
    render(
      <Modal close={close} header="Likes">
        content
      </Modal>,
    );

    act(() => (modalRoot.querySelector('button[aria-label="Close"]') as HTMLElement).click());
    act(() => (modalRoot.firstElementChild as HTMLElement).click());
    pressEscape();

    expect(close).toHaveBeenCalledTimes(3);
  });

  it('leaves Escape to a control that handled it', () => {
    const close = jest.fn();
    render(
      <Modal close={close} header="Likes">
        <input onKeyDown={(event) => event.preventDefault()} />
      </Modal>,
    );

    pressEscape(modalRoot.querySelector('input')!);

    expect(close).not.toHaveBeenCalled();
  });

  it('closes only the modal that was opened last', () => {
    const closeFirst = jest.fn();
    const closeSecond = jest.fn();
    render(
      <>
        <Modal close={closeFirst} header="First">
          first
        </Modal>
        <Modal close={closeSecond} header="Second">
          second
        </Modal>
      </>,
    );

    pressEscape();

    expect(closeFirst).not.toHaveBeenCalled();
    expect(closeSecond).toHaveBeenCalledTimes(1);
  });

  it('does not close by accident when it must be answered', () => {
    const close = jest.fn();
    render(
      <Modal close={close} disableOverlayClick header="Confirm">
        content
      </Modal>,
    );

    act(() => (modalRoot.firstElementChild as HTMLElement).click());
    pressEscape();

    expect(close).not.toHaveBeenCalled();
  });
});
