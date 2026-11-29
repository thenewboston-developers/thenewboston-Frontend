import {TribesState} from 'types/tribes';

import {describe as describeEntry, Entry} from './describe';

// maya (7) and alex (8) are Iron Wolves; sam (9) is a Golden Owl. The plot at x 5, y 1 is the iron deposit the map
// calls "Iron deposit (6, 2)".
const state = {
  catalog: {
    buildings: {furnace: {land: ['plains'], resource: null}, lumber_camp: {land: ['forest'], resource: 'timber'}},
    defenses: {stone_wall: 100},
    recipes: {bread: {}, furnace: {}, infantry: {}, lumber_camp: {}, stone_wall: {}},
    units: {catapult: {damage: 80, range: 2}, infantry: {damage: 10, range: 1}},
  },
  plots: [{buildings: [], id: 1, price: 60, terrain: 'iron_deposit', tribe_id: 1, x: 5, y: 1}],
  tribes: [
    {
      id: 1,
      members: [
        {id: 7, username: 'maya'},
        {id: 8, username: 'alex'},
      ],
      name: 'Iron Wolves',
    },
    {id: 2, members: [{id: 9, username: 'sam'}], name: 'Golden Owls'},
  ],
} as unknown as TribesState;
const entry = (text: string, userId: number | null = 7): Entry => ({
  created_at: '2026-11-29T12:00:00Z',
  id: 1,
  text,
  tribe_id: 1,
  user_id: userId,
  username: userId ? 'maya' : 'Tribes',
});
const shown = (text: string, userId: number | null = 7) => describeEntry(entry(text, userId), state);

it('continues the sentence after the player’s name instead of starting a new one', () => {
  expect(shown('Completed 1 infantry.')).toEqual({icon: 'infantry', text: 'completed 1 infantry.', topic: 'work'});
  expect(shown('Changed the tribe emblem.')!.text).toBe('changed the tribe emblem.');
  expect(shown('Sent a message to Golden Owls.')).toEqual({text: 'sent a message to Golden Owls.', topic: 'tribe'});
  expect(shown('Created tribe and assigned its captain.')!.text).toBe('created the tribe and named its captain.');
  expect(shown('Assigned alex to the tribe.')!.text).toBe('added alex to the tribe.');
  // A word that is not an ordinary capitalised one is left alone
  expect(shown('TNB was counted.')!.text).toBe('TNB was counted.');
  // The game's own notices are whole sentences
  expect(shown('The tournament began. Rosters are locked and your home plot is ready.', null)).toEqual({
    text: 'The tournament began. Rosters are locked and your home plot is ready.',
    topic: 'tribe',
  });
});

it('says what work was queued, finished or dropped in a teammate’s words', () => {
  expect(shown('Queued 80 timber (gather) for the warehouse.')!.text).toBe(
    'queued gathering 80 timber for the warehouse.',
  );
  expect(shown('Queued 2 bread (craft) for their pack.')!.text).toBe('queued 2 bread for their pack.');
  expect(shown('Queued 1 infantry (craft).')!.text).toBe('queued 1 infantry.');
  expect(shown('Queued 1 lumber camp (build).')).toEqual({
    icon: 'lumber_camp',
    text: 'queued a lumber camp.',
    topic: 'work',
  });
  expect(shown('Completed 80 timber.')!.text).toBe('finished gathering 80 timber.');
  expect(shown('Completed 1 furnace.')!.text).toBe('finished building a furnace.');
  expect(shown('Completed 2 bread.')!.text).toBe('completed 2 bread.');
  expect(shown('Completed a project: Prepare catapults.')!.text).toBe('completed a project: Prepare catapults.');
  expect(shown('Cancelled 40 stone (gather); finished work was kept.')!.text).toBe(
    'cancelled gathering 40 stone; finished work was kept.',
  );
  expect(
    shown('Cancelled 3 lumber (craft); finished work was kept and unused materials went back to the warehouse.')!.text,
  ).toBe('cancelled 3 lumber; finished work was kept and unused materials went back to the warehouse.');
  // Entries from before a cancellation named its work
  expect(shown('Cancelled an assignment; completed work was kept.')!.text).toBe(
    'cancelled queued work; finished work was kept.',
  );
});

it('tells a purchase from a sale and names the other side of a trade', () => {
  expect(
    shown('Filled order #4 with the opening market: 20 wheat at 2 TNB each (40 TNB paid from their wallet).'),
  ).toEqual({
    icon: 'wheat',
    text: 'bought 20 wheat from the opening market for 40 TNB, paid from their wallet.',
    topic: 'market',
  });
  expect(
    shown('Filled order #9 with Golden Owls: 5 iron ore at 6 TNB each (30 TNB paid into the treasury).')!.text,
  ).toBe('sold 5 iron ore to Golden Owls for 30 TNB, paid into the treasury.');
  expect(shown('Listed sell order #5: 10 timber at 3 TNB each, from the warehouse.')!.text).toBe(
    'put 10 timber up for sale at 3 TNB each, from the warehouse.',
  );
  expect(shown('Listed buy order #6: 15 coal at 6 TNB each, paid from their wallet.')!.text).toBe(
    'offered to buy 15 coal at 6 TNB each, paid from their wallet.',
  );
  expect(shown('Cancelled order #6: 5 coal at 6 TNB each; TNB returned to their wallet.')!.text).toBe(
    'took 5 coal at 6 TNB each off the market; TNB returned to their wallet.',
  );
  // The other tribe's player filled a listing of this tribe
  expect(shown('Order #5 filled by Golden Owls: 12 wheat for 36 TNB (paid into the treasury).', 9)!.text).toBe(
    'of Golden Owls bought 12 wheat from your tribe for 36 TNB, paid into the treasury.',
  );
  expect(shown('Order #6 filled by Golden Owls: 10 coal for 60 TNB (paid from the owner’s wallet).', 9)!.text).toBe(
    'of Golden Owls sold 10 coal to your tribe for 60 TNB, paid from the owner’s wallet.',
  );
  // A teammate who fills a teammate's listing is already written once, as the one who filled it
  expect(shown('Order #5 filled by Iron Wolves: 12 wheat for 36 TNB (paid into the owner’s wallet).', 8)).toBeNull();
});

it('names goods, TNB and land the way the rest of the game does', () => {
  expect(shown('Stored 12 iron ore from their pack in the warehouse.')).toEqual({
    icon: 'iron_ore',
    text: 'stored 12 iron ore from their pack in the warehouse.',
    topic: 'stores',
  });
  expect(shown('Gave 6 timber from their pack to alex.')!.text).toBe('gave 6 timber from their pack to alex.');
  expect(shown('Deposited 1200 TNB from their wallet into the treasury.')).toEqual({
    icon: 'treasury',
    text: 'deposited 1,200 TNB from their wallet into the treasury.',
    topic: 'stores',
  });
  // The record counts plots from zero; the map and every other page count from one
  expect(shown('Purchased land (5, 1) for 60 TNB.')).toEqual({
    icon: 'iron_deposit',
    text: 'bought Iron deposit (6, 2) for 60 TNB from the treasury.',
    topic: 'land',
  });
  expect(shown('Purchased land (0, 0) for 40 TNB.')!.text).toBe('bought plot 1, 1 for 40 TNB from the treasury.');
  expect(shown('Deployed 3 catapult at (5, 1); target: Golden Owls.')!.text).toBe(
    'stationed 3 catapult at Iron deposit (6, 2), aimed at Golden Owls.',
  );
  expect(shown('Deployed 2 stone_wall at (5, 1); target: unassigned.')!.text).toBe(
    'stationed 2 stone wall at Iron deposit (6, 2), with no target yet.',
  );
  expect(shown('Transferred 4 infantry to alex of Iron Wolves at (5, 1); targets cleared.')!.text).toBe(
    'handed 4 infantry to alex at Iron deposit (6, 2); its target was cleared.',
  );
  // The same handover used to be written a second time into the same record
  expect(shown('Received 4 infantry; targeting control transferred to player 8.')).toBeNull();
  expect(shown('Received 4 infantry; targeting control transferred to player 8.', 9)!.text).toBe(
    'handed 4 infantry to alex, who now chooses its target.',
  );
});
