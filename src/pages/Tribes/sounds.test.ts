import {TribesJob, TribesMessage, TribesState} from 'types/tribes';

import {actionSound, stateSounds} from './sounds';
import {testState} from './testState';

const job = (changes: Partial<TribesJob> = {}): TribesJob => ({
  completed: 0,
  destination: 'tribe',
  end_at: '2026-12-10T13:00:00Z',
  id: 7,
  item: 'timber',
  kind: 'gather',
  plot_id: 1,
  quantity: 10,
  source: 'tribe',
  start_at: '2026-12-10T12:00:00Z',
  status: 'working',
  tribe_id: 1,
  user_id: 1,
  ...changes,
});

const message = (changes: Partial<TribesMessage> = {}): TribesMessage => ({
  created_at: '2026-12-10T12:00:00Z',
  from_tribe_id: 1,
  id: 1,
  text: 'Hello',
  to_tribe_id: 1,
  user_id: 2,
  username: 'noah',
  ...changes,
});

const reading = (changes: Partial<TribesState> = {}): TribesState => ({...testState(), ...changes});

describe('actionSound', () => {
  it('gives the actions a player takes a sound of their own', () => {
    expect(actionSound('upgrade_pack')).toBe('promote');
    expect(actionSound('transfer_items')).toBe('stow');
    expect(actionSound('collect_all')).toBe('collect');
    expect(actionSound('queue_builds')).toBe('build');
    expect(actionSound('cancel_builds')).toBe('cancel');
    expect(actionSound('move_units')).toBe('aim');
    expect(actionSound('demolish_buildings')).toBe('bomb');
    expect(actionSound('collect_resource')).toBe('collect');
    expect(actionSound('purchase_land')).toBe('claim');
    expect(actionSound('treasury_deposit')).toBe('coins');
    expect(actionSound('create_listing')).toBe('trade');
    expect(actionSound('cancel_job')).toBe('cancel');
    expect(actionSound('deploy')).toBe('aim');
    expect(actionSound('vote')).toBe('vote');
    expect(actionSound('message')).toBe('send');
  });

  it('makes queued work sound like the work it is', () => {
    expect(actionSound('queue_job', {kind: 'gather'})).toBe('chop');
    expect(actionSound('queue_job', {kind: 'craft'})).toBe('hammer');
    expect(actionSound('queue_job', {kind: 'build'})).toBe('build');
    expect(actionSound('queue_job', {kind: 'upgrade'})).toBe('build');
    expect(actionSound('queue_job', {kind: 'something_new'})).toBe('tick');
    expect(actionSound('queue_job')).toBe('tick');
  });

  it('leaves the actions it does not know silent', () => {
    expect(actionSound('mark_read')).toBeNull();
    expect(actionSound('edit_message')).toBeNull();
  });
});

describe('stateSounds', () => {
  it('says nothing about the first reading of the game', () => {
    expect(stateSounds(null, reading({jobs: [job({status: 'completed'})], messages: [message()]}))).toEqual([]);
  });

  it('plays the end of the player’s own work', () => {
    const before = reading({jobs: [job(), job({id: 8, status: 'queued'})]});

    expect(stateSounds(before, reading({jobs: [job({status: 'completed'}), job({id: 8})]}))).toEqual(['done']);
    expect(stateSounds(before, reading({jobs: [job(), job({id: 8, status: 'completed'})]}))).toEqual(['done']);
    // Two finishing at once are heard once
    const both = [job({status: 'completed'}), job({id: 8, status: 'completed'})];
    expect(stateSounds(before, reading({jobs: both}))).toEqual(['done']);
  });

  it('keeps quiet about work that is someone else’s, was cancelled or had already finished', () => {
    const before = reading({jobs: [job({user_id: 2}), job({id: 8}), job({id: 9, status: 'completed'})]});
    const after = reading({
      jobs: [
        job({status: 'completed', user_id: 2}),
        job({id: 8, status: 'cancelled'}),
        job({id: 9, status: 'completed'}),
        // Work that shows up already finished was never seen under way
        job({id: 10, status: 'completed'}),
      ],
    });

    expect(stateSounds(before, after)).toEqual([]);
    expect(stateSounds(before, before)).toEqual([]);
  });

  it('plays a message that arrives from someone else', () => {
    const before = reading({messages: [message({id: 4})]});

    expect(stateSounds(before, reading({messages: [message({id: 4}), message({id: 5})]}))).toEqual(['notify']);
    expect(stateSounds(reading(), reading({messages: [message()]}))).toEqual(['notify']);
  });

  it('keeps quiet about the player’s own messages, older ones and ones taken back', () => {
    const before = reading({messages: [message({id: 4})]});
    const after = reading({
      messages: [
        // An older page of the conversation
        message({id: 2}),
        message({id: 4}),
        message({id: 5, user_id: 1}),
        // The player's own message on its way has no number from the server yet
        message({delivery_status: 'sending', id: -1, user_id: 1}),
        message({deleted_at: '2026-12-10T12:05:00Z', id: 6, text: ''}),
      ],
    });

    expect(stateSounds(before, after)).toEqual([]);
  });

  it('plays finished work before the message that came with it', () => {
    const before = reading({jobs: [job()]});
    const after = reading({jobs: [job({status: 'completed'})], messages: [message()]});

    expect(stateSounds(before, after)).toEqual(['done', 'notify']);
  });

  it('never plays back a backlog after a change of game, player or country', () => {
    const before = reading({jobs: [job()]});
    const after = (): TribesState => reading({jobs: [job({status: 'completed'})], messages: [message()]});
    const elsewhere = after();
    elsewhere.tournament = {...elsewhere.tournament, id: 2};
    const someoneElse = after();
    someoneElse.viewer = {...someoneElse.viewer!, id: 2};
    const moved = after();
    moved.viewer = {...moved.viewer!, tribe_id: 2};

    expect(stateSounds(before, elsewhere)).toEqual([]);
    expect(stateSounds(before, someoneElse)).toEqual([]);
    expect(stateSounds(before, moved)).toEqual([]);
    expect(stateSounds(before, reading({viewer: null}))).toEqual([]);
    expect(stateSounds(reading({viewer: null}), after())).toEqual([]);
  });
});
