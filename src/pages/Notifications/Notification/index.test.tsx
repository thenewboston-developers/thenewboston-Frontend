import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {useDispatch, useSelector} from 'react-redux';
import {MemoryRouter} from 'react-router-dom';

import {updateNotification} from 'dispatchers/notifications';
import {NotificationType} from 'enums';
import {Notification as TNotification} from 'types';

import Notification from '.';

jest.mock('axios', () => ({}));
jest.mock('dispatchers/notifications', () => ({updateNotification: jest.fn()}));
jest.mock('react-redux', () => ({useDispatch: jest.fn(), useSelector: jest.fn()}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const SELF_ID = 1;
const commenter = {avatar: null, id: 3, username: 'demo_maya'};
const currency = {id: 1, logo: 'https://example.com/tnb.png', ticker: 'TNB'};
const comment = {
  content: 'Where was this taken? @bucky',
  created_date: '2026-11-24T12:00:00Z',
  id: 12,
  mentioned_users: [{avatar: null, id: SELF_ID, username: 'bucky'}],
  modified_date: '2026-11-24T12:00:00Z',
  owner: commenter,
  post: 4,
  price_amount: 25,
  price_currency: currency,
};

let container: HTMLDivElement;
let dispatch: jest.Mock;
let root: Root;

const buildNotification = (payload: object, overrides: Partial<TNotification> = {}) =>
  ({
    created_date: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    id: 99,
    is_read: false,
    modified_date: new Date().toISOString(),
    owner: SELF_ID,
    payload,
    ...overrides,
  }) as unknown as TNotification;

const render = async (notification: TNotification) => {
  await act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Notification notification={notification} />
      </MemoryRouter>,
    ),
  );
};

const query = (selector: string) => container.querySelector(selector) as HTMLElement;

// The innermost element that holds exactly the text
const findByText = (text: string) =>
  Array.from(container.querySelectorAll<HTMLElement>('*'))
    .reverse()
    .find((element) => element.textContent === text)!;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  dispatch = jest.fn();
  (useDispatch as unknown as jest.Mock).mockReturnValue(dispatch);
  (useSelector as unknown as jest.Mock).mockImplementation((selector) => selector({self: {id: SELF_ID}}));
  (updateNotification as jest.Mock).mockImplementation((id) => ({id, type: 'updateNotification'}));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('opens the match from the notification that a friend accepted a link', async () => {
  await render(
    buildNotification({
      game: 'battleship',
      match_id: 42,
      notification_type: NotificationType.GAME_INVITE_ACCEPTED,
      opponent: commenter,
    }),
  );
  expect(container).toHaveTextContent('demo_maya accepted your Shoal Survey invitation');
  expect(query('a[aria-labelledby]')).toHaveAttribute('href', '/shoal-survey/matches/42');
});

it('links a poker invitation to the host’s table', async () => {
  const tableId = '95f00f61-f4da-4477-a52e-51d2ce793716';
  await render(
    buildNotification({
      challenger: commenter,
      notification_type: NotificationType.TEXAS_HOLDEM_INVITE,
      table_id: tableId,
    }),
  );
  expect(container).toHaveTextContent("demo_maya invited you to play Texas Hold'em");
  expect(container).toHaveTextContent('Free chips');
  expect(query('a[aria-labelledby]')).toHaveAttribute('href', `/texas-holdem/table/${tableId}`);
});

describe('channel activity', () => {
  it.each([
    ['comment', 'commented on your post in #bonsai'],
    ['mention', 'mentioned you in #bonsai'],
    ['like', 'liked your post in #bonsai'],
    ['reaction', 'reacted 🔥 to your post in #bonsai'],
  ])('shows the channel and author for a %s and opens the relevant post or comment', async (activity, summary) => {
    const commentId = activity === 'comment' || activity === 'mention' ? 12 : undefined;
    await render(
      buildNotification({
        activity,
        actor: commenter,
        comment_id: commentId,
        emoji: '🔥',
        message_id: 7,
        notification_type: NotificationType.CHAT_ROOM_ACTIVITY,
        preview: 'A new branch on the bonsai',
        room_id: 4,
        room_name: 'bonsai',
      }),
    );

    expect(container).toHaveTextContent(`demo_maya ${summary}`);
    expect(container).toHaveTextContent('A new branch on the bonsai');
    expect(container).toHaveTextContent(commentId ? 'Open comment' : 'Open post');
    const link = query('a[aria-labelledby]');
    expect(link).toHaveAttribute('href', `/messages/rooms/4?message=7${commentId ? '&comment=12' : ''}`);
    expect(link).toHaveAccessibleName(new RegExp(summary));
    await act(async () => link.click());
    expect(updateNotification).toHaveBeenCalledWith(99);
  });
});

describe('comment on your post', () => {
  const payload = {
    comment,
    comment_preview: 'Where was this taken? @bucky',
    commenter,
    notification_type: NotificationType.POST_COMMENT,
    post_created: '2025-01-01T00:00:00Z',
    post_id: 4,
    post_image_thumbnail: 'https://example.com/photo.png',
    post_preview: 'Sunset over the lake',
  };

  it('tells the comment apart from the post it was left on', async () => {
    await render(buildNotification(payload));

    expect(query('article').textContent).toBe(
      'demo_maya commented on your post5 minutes agoUnread' +
        'Where was this taken? @bucky' +
        'Tipped you 25 TNB' +
        'Your postSunset over the lake',
    );
    const postCard = findByText('Your post').parentElement!.parentElement!;
    expect(postCard).toHaveTextContent(/^Your postSunset over the lake$/);
    expect(postCard.querySelector('img')).toHaveAttribute('src', payload.post_image_thumbnail);
    expect(findByText('Where was this taken? @bucky')).not.toBe(postCard);
    expect(postCard).not.toContainElement(findByText('Where was this taken? @bucky'));
  });

  it('dates the notification by the comment, not by the post', async () => {
    const notification = buildNotification(payload);
    await render(notification);

    const time = query('time');
    expect(time).toHaveTextContent('5 minutes ago');
    expect(time).toHaveAttribute('dateTime', notification.created_date);
  });

  it('opens the comment on the post and marks the notification as read', async () => {
    await render(buildNotification(payload));

    const link = query('a[aria-labelledby]');
    expect(link).toHaveAttribute('href', '/posts/4?comment=12');
    expect(document.getElementById(link.getAttribute('aria-labelledby')!)).toHaveTextContent(
      'demo_maya commented on your post',
    );

    await act(async () => link.click());
    expect(updateNotification).toHaveBeenCalledWith(99);
    expect(dispatch).toHaveBeenCalledWith({id: 99, type: 'updateNotification'});
  });

  it('does not mark a read notification again', async () => {
    await render(buildNotification(payload, {is_read: true}));

    await act(async () => query('a[aria-labelledby]').click());
    expect(dispatch).not.toHaveBeenCalled();
    expect(container).not.toHaveTextContent('Unread');
  });

  it('shows older notifications that hold only the text of the comment', async () => {
    await render(
      buildNotification({
        comment: 'Old style comment',
        commenter,
        notification_type: NotificationType.POST_COMMENT,
        post_id: 4,
      }),
    );

    expect(container).toHaveTextContent('demo_maya commented on your post');
    expect(container).toHaveTextContent('Old style comment');
    expect(container).not.toHaveTextContent('Your post');
    expect(container).not.toHaveTextContent('Tipped');
    expect(query('a[aria-labelledby]')).toHaveAttribute('href', '/posts/4');
  });
});

describe('mention in a comment', () => {
  const buildMention = (postOwner?: {id: number; username: string}) =>
    buildNotification({
      comment,
      comment_id: 12,
      comment_preview: comment.content,
      mentioner: commenter,
      notification_type: NotificationType.COMMENT_MENTION,
      post_created: '2025-01-01T00:00:00Z',
      post_id: 4,
      post_image_thumbnail: null,
      post_owner: postOwner,
      post_preview: 'Sunset over the lake',
    });

  it('names your own post and the tip you received', async () => {
    await render(buildMention({id: SELF_ID, username: 'bucky'}));

    expect(container).toHaveTextContent('demo_maya mentioned you in a comment');
    expect(container).toHaveTextContent('Your postSunset over the lake');
    expect(container).toHaveTextContent('Tipped you 25 TNB');
  });

  it("names someone else's post and leaves out the tip that went to them", async () => {
    await render(buildMention({id: 10, username: 'demo_omar'}));

    expect(container).toHaveTextContent("demo_omar's postSunset over the lake");
    expect(container).not.toHaveTextContent('Tipped');
  });

  it('falls back to a plain label when the owner of the post is unknown', async () => {
    await render(buildMention());

    expect(container).toHaveTextContent('PostSunset over the lake');
    expect(container).not.toHaveTextContent('Your post');
  });
});

it('says which emoji a member answered your post with, and opens that post', async () => {
  await render(
    buildNotification({
      emoji: '🔥',
      notification_type: NotificationType.POST_REACTION,
      post_id: 4,
      post_preview: 'Shipping reactions today',
      reactor: commenter,
    }),
  );

  expect(container).toHaveTextContent('demo_maya reacted 🔥 to your post');
  expect(container).toHaveTextContent('Your postShipping reactions today');
  expect(query('a[aria-labelledby]')).toHaveAttribute('href', '/posts/4');
});

it('shows the clock and stake before opening a Chess challenge', async () => {
  await render(
    buildNotification({
      challenger: commenter,
      match_id: 42,
      notification_type: NotificationType.CHESS_CHALLENGE,
      stake_amount: 100,
      time_limit_seconds: 900,
    }),
  );

  expect(container).toHaveTextContent('demo_maya challenged you to Chess');
  expect(container).toHaveTextContent('Stake 100 TNB');
  expect(container).toHaveTextContent('15 min per player');
  expect(query('a[aria-labelledby]')).toHaveAttribute('href', '/chess/matches/42');
});

it('lists the terms of a game challenge', async () => {
  await render(
    buildNotification({
      board_size: 11,
      challenger: commenter,
      match_id: 5,
      notification_type: NotificationType.HEX_CHALLENGE,
      stake_amount: 500,
      time_limit_seconds: 600,
    }),
  );

  expect(container).toHaveTextContent('demo_maya challenged you to Hex');
  expect(Array.from(container.querySelectorAll('li')).map((item) => item.textContent)).toEqual([
    'Stake 500 TNB',
    '11 × 11 board',
    '10 min per player',
  ]);
  expect(query('a[aria-labelledby]')).toHaveAttribute('href', '/hex/matches/5');
});

describe('tagged in a Tribes conversation', () => {
  const payload = {
    from_tribe: {id: 1, name: 'Night Owls'},
    mentioner: commenter,
    message_id: 110,
    message_preview: 'Can you build the furnace, @bucky?',
    notification_type: NotificationType.TRIBES_MENTION,
    to_tribe: {id: 1, name: 'Night Owls'},
    tournament_id: 2,
    tournament_title: 'Midnight Skirmish',
  };

  it('quotes the message, names the tournament and opens the message in the country chat', async () => {
    await render(buildNotification(payload));

    expect(container).toHaveTextContent('demo_maya mentioned you in your country’s chat');
    expect(container).toHaveTextContent('Can you build the furnace, @bucky?');
    expect(findByText('@bucky').tagName).toBe('SPAN');
    expect(Array.from(container.querySelectorAll('li')).map((item) => item.textContent)).toEqual([
      'Tribes · Midnight Skirmish',
      'Night Owls country chat',
    ]);
    expect(query('a[aria-labelledby]')).toHaveAttribute('href', '/tribes/tournaments/2/home?message=110');
  });

  it('says which tribes a letter is between', async () => {
    await render(buildNotification({...payload, to_tribe: {id: 2, name: 'Frost Foxes'}}));

    expect(container).toHaveTextContent('demo_maya mentioned you in a letter between countries');
    expect(Array.from(container.querySelectorAll('li')).map((item) => item.textContent)).toEqual([
      'Tribes · Midnight Skirmish',
      'Night Owls to Frost Foxes',
    ]);
  });
});

describe('news from a country tournament', () => {
  const HOUR = 60 * 60 * 1000;
  const tribe = {country_code: 'US', id: 1, name: 'United States'};
  const base = {tournament_id: 2, tournament_title: 'Winter War', tribe};

  const details = () => Array.from(container.querySelectorAll('li')).map((item) => item.textContent);
  const flags = () => container.querySelectorAll('[title="Flag of United States"]').length;
  const link = () => query('a[aria-labelledby]');
  // What the link that covers the card is called: what happened, then the step it leads to
  const linkName = () =>
    link()
      .getAttribute('aria-labelledby')!
      .split(' ')
      .map((id) => document.getElementById(id)!.textContent)
      .join(' | ');
  const show = (payload: object) => render(buildNotification({...base, ...payload}));

  describe('requests to join', () => {
    const application = {
      applicant: commenter,
      application_id: 5,
      notification_type: NotificationType.TRIBES_APPLICATION_RECEIVED,
      status: 'pending',
    };
    const invitation = {
      application_id: 6,
      inviter: commenter,
      notification_type: NotificationType.TRIBES_INVITATION_RECEIVED,
      payer: 'inviter',
      status: 'pending',
    };

    it('asks a leader to review an application at the town hall', async () => {
      await show(application);

      expect(linkName()).toBe('demo_maya applied to join United States | Review');
      // The game opens the country's town hall from this address, or the Countries page where none stands
      expect(link()).toHaveAttribute('href', '/tribes/tournaments/2/town-hall');
      expect(details()).toEqual(['Tribes · Winter War']);
      // The applicant opens the card, so the flag goes with the name of the country
      expect(flags()).toBe(1);
      expect(findByText('demo_maya')).toHaveAttribute('href', '/profile/3');
    });

    it('says how an application ended once it no longer waits', async () => {
      await show({...application, status: 'accepted'});
      expect(linkName()).toBe('demo_maya applied to join United States | Approved');

      await show({...application, status: 'rejected'});
      expect(linkName()).toBe('demo_maya applied to join United States | Declined');

      await show({...application, status: 'withdrawn'});
      expect(linkName()).toBe('demo_maya applied to join United States | Withdrawn');
      expect(container).not.toHaveTextContent('Review');
    });

    it('tells the applicant the answer and where to go next', async () => {
      const answer = {
        application_id: 5,
        leader: commenter,
        notification_type: NotificationType.TRIBES_APPLICATION_ANSWERED,
        status: 'accepted',
      };
      await show(answer);
      expect(linkName()).toBe('demo_maya approved your application to join United States | Open');
      expect(container).toHaveTextContent('You are a citizen now.');
      expect(link()).toHaveAttribute('href', '/tribes/tournaments/2/home');

      await show({...answer, status: 'rejected'});
      expect(linkName()).toBe('demo_maya declined your application to join United States | See countries');
      expect(container).toHaveTextContent('You can join another country.');
      expect(link()).toHaveAttribute('href', '/tribes/tournaments/2/rosters');
    });

    it('shows how to accept an invitation for free', async () => {
      await show(invitation);
      expect(linkName()).toBe('demo_maya invited you to join United States | Answer');
      expect(container).toHaveTextContent('Accept to join for free, or choose any other country.');

      await show({...invitation, payer: 'tribe'});
      expect(container).toHaveTextContent('Accept to join for free, or choose any other country.');

      await show({...invitation, status: 'declined'});
      expect(linkName()).toBe('demo_maya invited you to join United States | Declined');
      expect(container).not.toHaveTextContent('joining fee');
    });

    it('tells a leader how their invitation was answered', async () => {
      const answer = {
        application_id: 6,
        invitee: commenter,
        notification_type: NotificationType.TRIBES_INVITATION_ANSWERED,
        status: 'accepted',
      };
      await show(answer);
      expect(linkName()).toBe('demo_maya accepted your invitation and joined United States | Open');

      await show({...answer, status: 'declined'});
      expect(linkName()).toBe('demo_maya declined your invitation to join United States | See countries');
    });

    it('tells a removed citizen who removed them', async () => {
      await show({leader: commenter, notification_type: NotificationType.TRIBES_MEMBER_REMOVED});

      expect(linkName()).toBe('demo_maya removed you from United States | See countries');
      expect(container).toHaveTextContent('You can join any country or accept an invitation.');
    });
  });

  describe('work', () => {
    const reminder = {
      finished_by: null,
      last_job: {item: 'wheat', kind: 'gather', quantity: 40},
      notification_type: NotificationType.TRIBES_QUEUE_EMPTY,
    };

    it('sends a player with an empty queue to the Work tab', async () => {
      await show(reminder);

      expect(linkName()).toBe('Your work queue is empty | Queue work');
      expect(container).toHaveTextContent('Your last job, gathering wheat, has finished.');
      expect(link()).toHaveAttribute('href', '/tribes/tournaments/2/work');
      // Nobody did it, so the flag of the country opens the card and is not repeated in the text
      expect(flags()).toBe(1);
      expect(query('a[href^="/profile"]')).toBeNull();
    });

    it('tells a gatherer what they brought in before their pack filled up', async () => {
      const stopped = {
        gathers: [{expected: 20, gathered: 10, item: 'timber'}],
        notification_type: NotificationType.TRIBES_GATHER_STOPPED,
        queue_empty: false,
      };
      await show(stopped);

      expect(linkName()).toBe('Your pack is full, so your gathering stopped | Open your pack');
      expect(container).toHaveTextContent(
        'You gathered 10 of 20 timber. Move goods into the warehouse or the food store to make room.',
      );
      expect(container).not.toHaveTextContent('Your work queue is now empty.');
      // Room is made in the pack on the Inventory page
      expect(link()).toHaveAttribute('href', '/tribes/tournaments/2/inventory');

      // Gathers that were waiting behind it found the pack full, and the stop emptied the queue
      await show({
        ...stopped,
        gathers: [...stopped.gathers, {expected: 40, gathered: 0, item: 'iron_ore'}],
        queue_empty: true,
      });
      expect(container).toHaveTextContent(
        'You gathered 10 of 20 timber and no iron ore. Move goods into the warehouse or the food store to make room. Your work queue is now empty.',
      );
    });

    it('names the job in the words of the game', async () => {
      await show({...reminder, last_job: {item: 'bread', kind: 'craft', quantity: 20}});
      expect(container).toHaveTextContent('Your last job, making 20 bread, has finished.');

      await show({...reminder, last_job: {item: 'quarry_building', kind: 'build', quantity: 1}});
      expect(container).toHaveTextContent('Your last job, building the quarry, has finished.');

      await show({...reminder, last_job: {item: 'plot', kind: 'settle', quantity: 1}});
      expect(container).toHaveTextContent('Your last job, settling a plot, has finished.');

      await show({...reminder, last_job: {item: 'thing', kind: 'something_new', quantity: 1}});
      expect(container).toHaveTextContent('Your last job has finished.');
    });

    it('credits the citizen who paid to finish the work', async () => {
      await show({...reminder, finished_by: commenter, last_job: {item: 'stone_wall', kind: 'build', quantity: 1}});

      expect(container).toHaveTextContent('demo_maya paid to finish your last job, building the stone wall.');
    });

    it('stops asking once work is queued again', async () => {
      await show({...reminder, done: true});

      expect(linkName()).toBe('Your work queue ran empty | Work queued');
      expect(container).not.toHaveTextContent('Queue work');
    });
  });

  describe('elections', () => {
    const call = {
      closes_at: new Date(Date.now() + 3 * HOUR + 60000).toISOString(),
      election_id: 2,
      notification_type: NotificationType.TRIBES_ELECTION_OPENED,
    };
    const result = {
      election_id: 2,
      notification_type: NotificationType.TRIBES_ELECTION_CLOSED,
      outcome: 'most_votes',
      winner: {id: 3, username: 'demo_maya'},
    };

    it('calls a citizen to vote and says how long there is', async () => {
      await show(call);

      expect(linkName()).toBe('United States is electing its leader | Vote');
      expect(container).toHaveTextContent('Voting closes in 3 hours.');
      expect(details()).toEqual(['Tribes · Winter War', 'Election 2']);
      expect(link()).toHaveAttribute('href', '/tribes/tournaments/2/town-hall');
    });

    it('counts the time left in the unit that says it', async () => {
      await show({...call, closes_at: new Date(Date.now() + 25 * 60000).toISOString()});
      expect(container).toHaveTextContent('Voting closes in 25 minutes.');

      await show({...call, closes_at: new Date(Date.now() + 20000).toISOString()});
      expect(container).toHaveTextContent('Voting closes in 1 minute.');

      await show({...call, closes_at: new Date(Date.now() + 72 * HOUR).toISOString()});
      expect(container).toHaveTextContent('Voting closes in 3 days.');
    });

    it('remembers that the citizen voted and that the vote can still change', async () => {
      await show({...call, done: true});

      expect(linkName()).toBe('United States is electing its leader | You votedChange vote');
      expect(container).toHaveTextContent('You can change your vote until voting closes in 3 hours.');
    });

    it('no longer asks for a vote once voting has closed', async () => {
      await show({...call, closes_at: new Date(Date.now() - 60000).toISOString()});

      expect(linkName()).toBe('United States has elected its leader | See the result');
      expect(container).toHaveTextContent('Voting has closed.');
    });

    it('names the leader who was elected', async () => {
      await show(result);

      expect(linkName()).toBe('demo_maya was elected leader of United States | See the result');
      expect(query('a[href="/profile/3"]')).toHaveTextContent('demo_maya');
      expect(container).toHaveTextContent('Every ballot is now public.');
      expect(details()).toEqual(['Tribes · Winter War', 'Election 2']);
    });

    it('tells the winner it is them and explains a result the votes did not decide', async () => {
      await show({...result, outcome: 'tie', winner: {id: SELF_ID, username: 'bucky'}});
      expect(linkName()).toBe('You were elected leader of United States | See the result');
      expect(container).toHaveTextContent('The vote was tied and a draw decided it. Every ballot is now public.');

      await show({...result, outcome: 'no_votes'});
      expect(container).toHaveTextContent('Nobody voted, so the leader was picked at random from the citizens.');

      await show({...result, winner: {id: 9, username: null}});
      expect(linkName()).toBe('United States has a new leader | See the result');
    });
  });

  describe('a vote to replace the leader', () => {
    const call = {
      candidate: {id: 7, username: 'alex'},
      closes_at: new Date(Date.now() + 3 * HOUR + 60000).toISOString(),
      leader: {id: 5, username: 'ot_leader'},
      notification_type: NotificationType.TRIBES_OVERTHROW_OPENED,
      overthrow_id: 9,
      proposer: commenter,
    };
    const result = {
      against: 1,
      candidate: {id: 7, username: 'alex'},
      in_favor: 3,
      leader: {id: 5, username: 'ot_leader'},
      members: 5,
      notification_type: NotificationType.TRIBES_OVERTHROW_CLOSED,
      overthrow_id: 9,
      status: 'passed',
    };

    it('calls a citizen to vote, naming who would lead and who called it', async () => {
      await show(call);

      expect(linkName()).toBe(
        'demo_maya called a vote to replace ot_leader with alex as leader of United States | Vote',
      );
      expect(query('a[href="/profile/7"]')).toHaveTextContent('alex');
      expect(container).toHaveTextContent(
        'It passes as soon as more than half of the citizens are for it. Voting ends in 3 hours at the latest.',
      );
      expect(details()).toEqual(['Tribes · Winter War']);
      expect(link()).toHaveAttribute('href', '/tribes/tournaments/2/town-hall');
    });

    it('speaks to the leader and to the proposed citizen as you', async () => {
      await show({...call, leader: {id: SELF_ID, username: 'bucky'}});
      expect(linkName()).toBe('demo_maya called a vote to replace you with alex as leader of United States | Vote');

      await show({...call, candidate: {id: SELF_ID, username: 'bucky'}});
      expect(linkName()).toBe(
        'demo_maya called a vote to replace ot_leader with you as leader of United States | Vote',
      );
    });

    it('remembers that the citizen voted, and stops asking once the vote has ended', async () => {
      await show({...call, done: true});
      expect(linkName()).toContain('| You votedChange vote');
      expect(container).toHaveTextContent('You can change your vote until it ends, in 3 hours at the latest.');

      await show({...call, closes_at: new Date(Date.now() - 60000).toISOString()});
      expect(linkName()).toContain('| See the result');
      expect(container).toHaveTextContent('Voting has ended.');
    });

    it('names the new leader when the vote passed', async () => {
      await show(result);
      expect(linkName()).toBe('alex now leads United States | See the result');
      expect(container).toHaveTextContent(
        'The vote to replace ot_leader passed with 3 of 5 citizens for it. ot_leader stays a citizen.',
      );

      await show({...result, candidate: {id: SELF_ID, username: 'bucky'}});
      expect(linkName()).toBe('You now lead United States | See the result');

      await show({...result, leader: {id: SELF_ID, username: 'bucky'}});
      expect(container).toHaveTextContent(
        'The vote to replace you passed with 3 of 5 citizens for it. You stay a citizen.',
      );
    });

    it('says how a vote that did not pass ended', async () => {
      await show({...result, against: 3, in_favor: 2, status: 'rejected'});
      expect(linkName()).toBe('The vote to replace ot_leader as leader of United States failed | See the result');
      expect(container).toHaveTextContent(
        '3 of 5 citizens voted against making alex the leader. ot_leader stays leader.',
      );

      await show({...result, in_favor: 2, status: 'expired'});
      expect(linkName()).toBe(
        'The vote to replace ot_leader as leader of United States ran out of time | See the result',
      );
      expect(container).toHaveTextContent(
        '2 of 5 citizens were for making alex the leader. It needed 3. ot_leader stays leader.',
      );

      await show({...result, leader: {id: SELF_ID, username: 'bucky'}, status: 'candidate_left'});
      expect(linkName()).toBe(
        'The vote to replace you as leader of United States ended without a result | See the result',
      );
      expect(container).toHaveTextContent('alex left the country before it was decided. You stay leader.');
    });
  });

  describe('food', () => {
    it('warns how long the meals of the country last', async () => {
      await show({hours: 9, meals: 14, notification_type: NotificationType.TRIBES_FOOD_LOW});
      expect(linkName()).toBe('United States has less than a day of meals | Make food');
      expect(container).toHaveTextContent('14 meals left, enough for about 9 hours.');
      expect(link()).toHaveAttribute('href', '/tribes/tournaments/2/work');

      await show({hours: 0, meals: 1, notification_type: NotificationType.TRIBES_FOOD_LOW});
      expect(container).toHaveTextContent('1 meal left, enough for less than an hour.');
    });

    it('says what hunger costs', async () => {
      await show({notification_type: NotificationType.TRIBES_COUNTRY_HUNGRY});

      expect(linkName()).toBe('United States is hungry | Make food');
      expect(container).toHaveTextContent('Harvesting is at half speed until its citizens eat.');
      expect(link()).toHaveAttribute('href', '/tribes/tournaments/2/work');
    });
  });

  describe('attacks', () => {
    const attack = {
      attack_id: 12,
      attacker: {id: 2, name: 'Canada', country_code: 'CA'},
      defender: tribe,
      lands_at: new Date(Date.now() + 2 * HOUR).toISOString(),
      sent: 280,
      target_id: 8,
      target_item: 'lumber_camp',
      target_plot_id: 9,
      weapons: [
        {id: 5, item: 'trebuchet', damage: 200, plot_id: 4},
        {id: 6, item: 'catapult', damage: 80, plot_id: 4},
      ],
    };

    it('opens an incoming attack at the target plot with time to defend', async () => {
      await show({...attack, notification_type: NotificationType.TRIBES_ATTACK_INCOMING});
      expect(linkName()).toBe('Canada launched an attack on your lumber camp | Defend plot');
      expect(container).toHaveTextContent('280 damage arrives in 2 hours');
      expect(link()).toHaveAttribute('href', '/tribes/tournaments/2/world?plot=9');
    });

    it('calls an attacked town hall the capital', async () => {
      await show({...attack, notification_type: NotificationType.TRIBES_ATTACK_INCOMING, target_item: 'town_hall'});
      expect(linkName()).toBe('Canada launched an attack on your capital | Defend plot');

      await show({
        ...attack,
        notification_type: NotificationType.TRIBES_ATTACK_LANDED,
        result: {stopped: 0, landed: 280, wasted: 0},
        target_item: 'town_hall',
      });
      expect(linkName()).toBe('Canada attacked United States’s capital | See war log');
    });

    it('shows damage accounting and opens the war log when it lands', async () => {
      await show({
        ...attack,
        notification_type: NotificationType.TRIBES_ATTACK_LANDED,
        result: {stopped: 130, landed: 100, wasted: 50},
      });
      expect(linkName()).toBe('Canada attacked United States’s lumber camp | See war log');
      expect(container).toHaveTextContent('280 sent · 130 stopped · 100 landed · 50 wasted');
      expect(link()).toHaveAttribute('href', '/tribes/tournaments/2/history');
    });
  });

  describe('the tournament ending', () => {
    const finished = {
      countries: 4,
      level: 1,
      notification_type: NotificationType.TRIBES_TOURNAMENT_FINISHED,
      rank: 2,
      score: 1240,
    };

    it('sends citizens to the Military tab before the tournament ends', async () => {
      await show({
        ends_at: new Date(Date.now() + 22 * HOUR).toISOString(),
        notification_type: NotificationType.TRIBES_TOURNAMENT_ENDING,
      });

      expect(linkName()).toBe('The tournament ends in 22 hours | Open military');
      expect(container).toHaveTextContent(
        'Attacks must arrive before the clock ends. Your running score becomes the final result.',
      );
      expect(link()).toHaveAttribute('href', '/tribes/tournaments/2/military');
    });

    it('leads to the report once the tournament ends', async () => {
      await show({
        ends_at: new Date(Date.now() - 60000).toISOString(),
        notification_type: NotificationType.TRIBES_TOURNAMENT_ENDING,
      });

      expect(linkName()).toBe('The tournament has ended | See the report');
      expect(link()).toHaveAttribute('href', '/tribes/tournaments/2/home');
    });

    it('says where the country finished', async () => {
      await show(finished);

      expect(linkName()).toBe('United States finished 2nd in the tournament | See the report');
      expect(details()).toEqual(['Tribes · Winter War', 'Place 2 of 4', 'Score 1,240']);
      expect(link()).toHaveAttribute('href', '/tribes/tournaments/2/home');
    });

    it('says what placed a country among those level with it on score', async () => {
      await show({...finished, decided_by: 'new_plots', score: 0});
      expect(container).toHaveTextContent('Level on score, placed by new plots claimed.');
      await show({...finished, decided_by: 'territory', score: 0});
      expect(container).toHaveTextContent('Level on score, placed by land held.');

      await show({...finished, awards: ['gatherer'], decided_by: 'production', score: 0});
      expect(container).toHaveTextContent('Level on score, placed by goods produced. You won Top gatherer.');

      // Countries that share a place, and a country nobody was level with, have nothing to name
      await show({...finished, decided_by: 'tied', level: 2});
      expect(container).not.toHaveTextContent('Level on score');
      await show({...finished, decided_by: null});
      expect(container).not.toHaveTextContent('Level on score');
    });

    it('names the awards a citizen won with the result', async () => {
      await show({...finished, awards: ['gatherer']});
      expect(container).toHaveTextContent('You won Top gatherer.');

      // An award a newer server gives is left out until this page has a name for it
      await show({...finished, awards: ['gatherer', 'trader', 'diplomat', 'defender']});
      expect(container).toHaveTextContent('You won Top gatherer, Top trader and Top defender.');

      await show(finished);
      expect(container).not.toHaveTextContent('You won');
    });

    it('says what the tournament added to the citizen’s career', async () => {
      const career = {level: 1, level_before: 1, new_title: false, title: 'Newcomer', xp: 320};
      await show({...finished, career});
      expect(container).toHaveTextContent('You earned 320 XP.');

      await show({...finished, awards: ['gatherer'], career: {...career, level: 3, xp: 2150}});
      expect(container).toHaveTextContent('You won Top gatherer. You earned 2,150 XP and reached level 3.');

      await show({...finished, career: {...career, level: 2, new_title: true, title: 'Homesteader', xp: 900}});
      expect(container).toHaveTextContent('You earned 900 XP and reached level 2, Homesteader.');

      // A citizen who did no work hears nothing about XP
      await show({...finished, career: {...career, xp: 0}});
      expect(container).not.toHaveTextContent('XP');
    });

    it('tells a win from a shared place', async () => {
      await show({...finished, rank: 1});
      expect(linkName()).toBe('United States won the tournament | See the report');

      await show({...finished, level: 2, rank: 1});
      expect(linkName()).toBe('United States shares first place in the tournament | See the report');

      await show({...finished, level: 2, rank: 3});
      expect(linkName()).toBe('United States tied for 3rd place in the tournament | See the report');
    });
  });

  describe('new messages', () => {
    const eve = {avatar: null, id: 4, username: 'eve'};
    const messages = {
      author: commenter,
      author_count: 1,
      authors: [commenter],
      first_unread_id: 40,
      from_tribe: tribe,
      image_count: 0,
      message_id: 41,
      message_preview: 'Meet at the quarry, @bucky',
      notification_type: NotificationType.TRIBES_NEW_MESSAGES,
      unread_count: 3,
    };
    const canada = {country_code: 'CA', id: 2, name: 'Canada'};

    it('quotes the latest message and opens the country chat at the first one unread', async () => {
      await show(messages);

      expect(linkName()).toBe('demo_maya sent 3 messages in your country’s chat | Read 3');
      expect(link()).toHaveAttribute('href', '/tribes/tournaments/2/messages?conversation=1');
      expect(container).toHaveTextContent('Meet at the quarry, @bucky');
      expect(findByText('@bucky').tagName).toBe('SPAN');
      expect(details()).toEqual(['Tribes · Winter War', 'United States chat']);
    });

    it('names everyone who wrote', async () => {
      await show({...messages, author_count: 2, authors: [commenter, eve]});
      expect(linkName()).toBe('demo_maya and eve sent 3 messages in your country’s chat | Read 3');

      await show({...messages, author_count: 4, authors: [commenter, eve]});
      expect(linkName()).toBe('demo_maya and 3 others sent 3 messages in your country’s chat | Read 3');
    });

    it('asks for a reply to a single message', async () => {
      await show({...messages, unread_count: 1});

      expect(linkName()).toBe('demo_maya sent a message in your country’s chat | Read and reply');
    });

    it('opens the letters from another country', async () => {
      await show({...messages, from_tribe: canada});

      expect(linkName()).toBe('demo_maya sent 3 letters to your country from Canada | Read 3');
      expect(link()).toHaveAttribute('href', '/tribes/tournaments/2/messages?conversation=2');
      expect(details()).toEqual(['Tribes · Winter War', 'Letters from Canada']);
    });

    it('tells pictures without words', async () => {
      await show({...messages, image_count: 2, message_preview: ''});

      expect(container).toHaveTextContent('Sent 2 pictures');
    });

    it('still opens the conversation once it was read', async () => {
      await render(buildNotification({...base, ...messages}, {is_read: true}));

      expect(linkName()).toBe('demo_maya sent 3 messages in your country’s chat | Open conversation');
    });
  });

  it('marks the notification as read when its action is followed', async () => {
    await show({
      applicant: commenter,
      application_id: 5,
      notification_type: NotificationType.TRIBES_APPLICATION_RECEIVED,
      status: 'pending',
    });

    await act(async () => link().click());
    expect(dispatch).toHaveBeenCalledWith({id: 99, type: 'updateNotification'});
  });
});
