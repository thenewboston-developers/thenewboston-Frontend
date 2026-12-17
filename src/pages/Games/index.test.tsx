import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import Games from './index';

jest.mock('components/GameFund', () => () => <section>Board-game reward fund</section>);
jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

beforeEach(async () => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Games />
      </MemoryRouter>,
    ),
  );
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('prioritizes the first cover and reserves space for the remaining artwork while it loads on demand', () => {
  const [featured, ...covers] = Array.from(container.querySelectorAll('img'));
  expect(featured).toHaveAttribute('fetchpriority', 'high');
  expect(featured).not.toHaveAttribute('loading', 'lazy');
  expect(covers).toHaveLength(14);
  for (const cover of covers) {
    expect(cover).toHaveAttribute('loading', 'lazy');
    expect(cover.width / cover.height).toBe(1.5);
  }
});

it('uses thumbnail cards and canonical game links in a separately labeled TNB wager section', () => {
  const casino = container.querySelector('[aria-labelledby="casino-games-heading"]')!;
  expect(casino).toHaveTextContent('6 games · TNB wagers');
  const videoPoker = casino.querySelector('a[href="/video-poker/home"]')!;
  expect(videoPoker.querySelector('img')).toHaveAttribute('src', 'video-poker-thumbnail.webp');
  expect(videoPoker).toHaveTextContent('JACKS OR BETTER');
  expect(videoPoker).toHaveAttribute('data-ph-capture-attribute-click_target', 'video_poker');
  const lanternFive = casino.querySelector('a[href="/lantern-five/home"]')!;
  expect(lanternFive).toHaveTextContent('Lantern Five');
  expect(lanternFive.querySelector('img')).toHaveAttribute('src', 'lantern-five-thumbnail.webp');
  expect(lanternFive).toHaveTextContent('HAND PUZZLE');
  expect(lanternFive).toHaveAttribute('data-ph-capture-attribute-click_target', 'let_it_ride');
  const blackjack = casino.querySelector('a[href="/blackjack/home"]')!;
  expect(blackjack.querySelector('img')).toHaveAttribute('src', 'blackjack-thumbnail.webp');
  expect(blackjack).toHaveTextContent('BLACKJACK PAYS 3:2');
  const lumenSwitchback = casino.querySelector('a[href="/lumen-switchback/home"]')!;
  expect(lumenSwitchback).toHaveTextContent('Lumen Switchback');
  expect(lumenSwitchback.querySelector('img')).toHaveAttribute('src', 'lumen-switchback-thumbnail.webp');
  expect(lumenSwitchback).toHaveTextContent('PATH PUZZLE');
  const slots = casino.querySelector('a[href="/slots/home"]')!;
  const roulette = casino.querySelector('a[href="/roulette/home"]')!;
  expect(slots.querySelector('img')).toHaveAttribute('src', 'slots-thumbnail.webp');
  expect(roulette.querySelector('img')).toHaveAttribute('src', 'roulette-thumbnail.webp');
  expect(slots.querySelector('img')).toHaveAttribute('width', '900');
  expect(roulette.querySelector('img')).toHaveAttribute('height', '600');
  expect(slots).toHaveTextContent('UP TO 100× TOTAL RETURN');
  expect(slots).toHaveTextContent('TNB wagers');
  expect(roulette).toHaveTextContent('TNB wagers');
  expect(casino).not.toHaveTextContent('Free');
  expect(casino).not.toHaveTextContent('Multiplayer');
});

it('combines all nine games in one grid with Tribes first and keeps the reward fund distinct', () => {
  const section = container.querySelector('[aria-labelledby="featured-game-heading"]')!;
  const cards = Array.from(section.querySelectorAll('a'));
  expect(section).toHaveTextContent('9 games');
  expect(cards[0]).toHaveTextContent('Defend your country');
  expect(cards[0]).not.toHaveTextContent('final battle');
  expect(cards[1]).toHaveTextContent('Shoal Survey');
  expect(cards[1].querySelector('img')).toHaveAttribute('src', 'shoal-survey-thumbnail.webp');
  expect(cards.map((card) => card.getAttribute('href'))).toEqual([
    '/tribes',
    '/shoal-survey/home',
    '/backgammon/home',
    '/connect-five/home',
    '/checkers/home',
    '/reversi/home',
    '/mancala/home',
    '/dots-and-boxes/home',
    '/hex/home',
  ]);
  expect(cards.every((card) => card.parentElement === cards[0].parentElement)).toBe(true);
  expect(cards.slice(1).every((card) => card.textContent?.includes('Free'))).toBe(true);
  expect(container).not.toHaveTextContent('Build something together');
  expect(container).toHaveTextContent('Board-game reward fund');
});

it('offers Tribes first as scheduled tournaments with an actual TNB economy', () => {
  const section = container.querySelector('[aria-labelledby="featured-game-heading"]')!;
  const card = section.querySelector('a[href="/tribes"]')!;
  expect(container.querySelector('a')).toBe(card);
  expect(card).toHaveTextContent('Scheduled tournaments');
  expect(card).toHaveTextContent('Uses your app wallet');
  expect(card).not.toHaveTextContent('vs. Computer');
  expect(card).not.toHaveTextContent('Free');
});
