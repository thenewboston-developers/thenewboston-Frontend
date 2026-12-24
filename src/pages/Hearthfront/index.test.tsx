import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import Hearthfront from './index';

let mockIdentity = {authentication: {accessToken: 'member-one'}, self: {id: 1}};
jest.mock('react-redux', () => ({useSelector: (selector: (state: unknown) => unknown) => selector(mockIdentity)}));
jest.mock('./App', () => {
  const {useState} = jest.requireActual('react');
  return () => {
    const [privateValue, setPrivateValue] = useState('Fresh keep');
    return <button onClick={() => setPrivateValue('Private deck')}>{privateValue}</button>;
  };
});
jest.mock('./liveDataStore', () => ({liveDataStore: {clear: jest.fn()}}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let element: HTMLDivElement;
let root: Root;
const render = () =>
  act(() =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Hearthfront />
      </MemoryRouter>,
    ),
  );
beforeEach(() => {
  element = document.createElement('div');
  document.body.append(element);
  root = createRoot(element);
  mockIdentity = {authentication: {accessToken: 'member-one'}, self: {id: 1}};
});
afterEach(() => {
  act(() => root.unmount());
  element.remove();
});

it('provides same-origin decorative artwork to the game and its portals at runtime', () => {
  render();
  const backdrop = element
    .querySelector<HTMLElement>('.hearthfront')!
    .style.getPropertyValue('--world-keep-background');
  expect(backdrop).toMatch(/^url\("\/static\/hearthfront\/images\/world\/responsive\//);
});

it('clears the prior account screen immediately when the token changes before self reloads', () => {
  render();
  act(() => element.querySelector('button')!.click());
  expect(element).toHaveTextContent('Private deck');
  mockIdentity = {...mockIdentity, authentication: {accessToken: 'member-two'}};
  render();
  expect(element).toHaveTextContent('Fresh keep');
  expect(element).not.toHaveTextContent('Private deck');
});

it('preserves game state across unrelated host updates and clears it when the user changes', () => {
  render();
  act(() => element.querySelector('button')!.click());
  render();
  expect(element).toHaveTextContent('Private deck');
  mockIdentity = {...mockIdentity, self: {id: 2}};
  render();
  expect(element).toHaveTextContent('Fresh keep');
});
