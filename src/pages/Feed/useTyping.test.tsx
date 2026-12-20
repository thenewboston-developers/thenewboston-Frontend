import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TYPING_LIFETIME} from 'utils/directMessages';
import {announceFeedTyping} from 'utils/feedTyping';

import useTyping, {getTypingLabel} from './useTyping';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const ada = {id: 2, username: 'ada'};
const bo = {id: 3, username: 'bo'};
const cy = {id: 4, username: 'cy'};
const SELF_ID = 1;

let container: HTMLDivElement;
let root: Root;

const Typing = ({latestPost}: {latestPost?: {id: number; owner: {id: number}}}) => {
  const label = getTypingLabel(useTyping(SELF_ID, latestPost));
  return <>{label ? `${label.names}${label.rest}` : 'Nobody'}</>;
};

const hear = (typist: {id: number; username: string}) =>
  act(() => {
    announceFeedTyping(typist);
  });
const render = (latestPost?: {id: number; owner: {id: number}}) =>
  act(() => root.render(<Typing latestPost={latestPost} />));
const wait = (time: number) =>
  act(() => {
    jest.advanceTimersByTime(time);
  });

beforeEach(() => {
  jest.useFakeTimers();
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  render();
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

it('names up to two people who are typing, in the order they started', () => {
  expect(container).toHaveTextContent('Nobody');
  hear(ada);
  expect(container).toHaveTextContent('ada is typing…');
  hear(bo);
  hear(ada);
  expect(container).toHaveTextContent('ada and bo are typing…');
  hear(cy);
  expect(container).toHaveTextContent('Several people are typing…');
});

it('forgets each of them a while after they were last heard from', () => {
  hear(ada);
  wait(TYPING_LIFETIME - 2000);
  hear(bo);
  wait(1000);
  hear(ada);
  expect(container).toHaveTextContent('ada and bo are typing…');
  wait(TYPING_LIFETIME - 500);
  expect(container).toHaveTextContent('ada is typing…');
  wait(1000);
  expect(container).toHaveTextContent('Nobody');
});

it('leaves out the member, and whoever just posted', () => {
  hear({id: SELF_ID, username: 'me'});
  expect(container).toHaveTextContent('Nobody');
  hear(ada);
  hear(bo);
  render({id: 50, owner: {id: ada.id}});
  expect(container).toHaveTextContent('bo is typing…');
});
