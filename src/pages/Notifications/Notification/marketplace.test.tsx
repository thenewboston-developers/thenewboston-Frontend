import {renderToStaticMarkup} from 'react-dom/server';

import {NotificationType} from 'enums';
import {MarketplaceNotificationPayload} from 'types/notifications';

import {getMarketplaceView} from './marketplace';

const actor = {avatar: null, id: 7, username: 'demo_maya'};
const bounty = {id: 31, reward: 250, title: 'Fix the login form'};

const view = (payload: object) => getMarketplaceView(payload as MarketplaceNotificationPayload);

const summaryText = (payload: object) => renderToStaticMarkup(<>{view(payload).summary}</>).replace(/<[^>]+>/g, '');

it('tells a creator who applied and asks them to review', () => {
  const payload = {
    actor,
    application_id: 3,
    bounty,
    estimated_days: 4,
    notification_type: NotificationType.MARKETPLACE_APPLICATION_RECEIVED,
  };
  const result = view(payload);

  expect(result.actor).toEqual(actor);
  expect(summaryText(payload)).toBe('applied to Fix the login form');
  expect(result.action?.text).toBe('Review');
  expect(result.details).toEqual(['Marketplace', 'Reward 250 TNB', 'Estimates 4 days']);
});

it('reports what moved when work is paid, a dispute is resolved or a bounty expires', () => {
  expect(
    view({actor, amount: 250, bounty, notification_type: NotificationType.MARKETPLACE_BOUNTY_COMPLETED}).outcome,
  ).toEqual({isGood: true, text: '250 TNB paid'});
  expect(
    view({
      actor: null,
      amount: 250,
      bounty,
      notification_type: NotificationType.MARKETPLACE_DISPUTE_RESOLVED,
      resolution: 'refund',
    }).outcome,
  ).toEqual({isGood: true, text: '250 TNB refunded to the creator'});
  expect(
    summaryText({
      actor: null,
      bounty,
      notification_type: NotificationType.MARKETPLACE_BOUNTY_EXPIRED,
      refunded_amount: 250,
    }),
  ).toBe('Nobody was selected for Fix the login form, so it expired');
});

it('names staff review when the system opened a dispute', () => {
  expect(summaryText({actor: null, bounty, notification_type: NotificationType.MARKETPLACE_DISPUTE_OPENED})).toBe(
    'Fix the login form was sent to staff for review',
  );
});
