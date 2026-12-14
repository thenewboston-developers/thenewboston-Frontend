import {act} from 'react';

import {Bounty, BountyListItem} from 'types/marketplace';

// Bounties and DOM helpers shared by the marketplace tests

export const creator = {avatar: null, id: 1, username: 'creator_kim'};
export const developer = {avatar: null, id: 2, username: 'dev_ana'};

export const makeListItem = (overrides: Partial<BountyListItem> = {}): BountyListItem => ({
  application_count: 2,
  application_deadline: '2026-12-30T12:00:00Z',
  category: 'frontend',
  closed_at: null,
  created_date: '2026-12-01T12:00:00Z',
  creator,
  description_preview: 'The login form loses focus after an error.',
  developer: null,
  difficulty: 'intermediate',
  escrow: {amount: 250, funded_at: '2026-12-01T12:00:00Z', outstanding_amount: 250, settled_at: null, status: 'held'},
  id: 31,
  published_at: '2026-12-01T12:00:00Z',
  reward: 250,
  skills: ['react', 'css'],
  status: 'open',
  title: 'Fix the login form',
  work_deadline: null,
  work_duration_days: 7,
  ...overrides,
});

export const makeBounty = (overrides: Partial<Bounty> = {}): Bounty => ({
  ...makeListItem(),
  acceptance_criteria: '- Focus stays on the field',
  additional_instructions: '',
  assigned_at: null,
  description: 'Focus jumps to the top of the page.',
  dispute: null,
  issue_url: 'https://github.com/thenewboston/frontend/issues/12',
  permitted_actions: [],
  repository_url: 'https://github.com/thenewboston/frontend',
  submissions: [],
  submitted_at: null,
  timeout_at: null,
  version: 3,
  viewer_application: null,
  ...overrides,
});

export const apiError = (status: number, data: unknown) =>
  Object.assign(new Error('Request failed'), {response: {data, status}});

export const buttonWithText = (scope: ParentNode, text: string) =>
  Array.from(scope.querySelectorAll('button')).find((element) => element.textContent?.trim() === text) as
    | HTMLButtonElement
    | undefined;

export const click = async (element: HTMLElement | undefined) => {
  if (!element) throw new Error('The element to click is missing');
  await act(async () => {
    element.click();
  });
};

export const flush = async () => {
  await act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
  });
};

/**
 * Types into an input, textarea or select the way React hears it: through the native value setter and an input event.
 */
export const enterValue = async (element: Element | null, value: string) => {
  if (!element) throw new Error('The field to fill is missing');
  const field = element as HTMLInputElement;
  const prototype = Object.getPrototypeOf(field);
  await act(async () => {
    Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(field, value);
    field.dispatchEvent(new Event(field.tagName === 'SELECT' ? 'change' : 'input', {bubbles: true}));
  });
};

export const fieldByLabel = (scope: ParentNode, labelText: string) => {
  const label = Array.from(scope.querySelectorAll('label')).find((element) =>
    element.textContent?.replace('*', '').trim().startsWith(labelText),
  );
  if (!label) return null;
  return (scope as Document | Element).querySelector(`[id="${label.htmlFor}"]`);
};
