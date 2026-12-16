import {ArcadeSound} from 'hooks/useArcadeSounds';
import {TribesActionData, TribesState} from 'types/tribes';

// What a player hears when the server confirms an action. Actions that are not listed are silent.
const ACTION_SOUNDS: Record<string, ArcadeSound> = {
  accept_invite: 'welcome',
  apply_join: 'send',
  approve_join: 'welcome',
  cancel_application: 'cancel',
  cancel_builds: 'cancel',
  cancel_contract: 'cancel',
  cancel_job: 'cancel',
  cancel_listing: 'cancel',
  collect_all: 'collect',
  collect_building: 'collect',
  collect_resource: 'collect',
  confirm_fee: 'coins',
  create_listing: 'trade',
  decline_invite: 'cancel',
  deliver_contract: 'coins',
  demolish_building: 'bomb',
  demolish_buildings: 'bomb',
  deploy: 'aim',
  fill_listing: 'trade',
  fill_listings: 'trade',
  invite: 'send',
  message: 'send',
  move_job: 'tick',
  move_units: 'aim',
  pin_message: 'tick',
  post_contract: 'trade',
  purchase_land: 'claim',
  queue_builds: 'build',
  react_message: 'tick',
  reject_join: 'cancel',
  remove_member: 'cancel',
  speed_up: 'coins',
  transfer_items: 'stow',
  treasury_deposit: 'coins',
  treasury_withdraw: 'coins',
  unpin_message: 'tick',
  upgrade_pack: 'promote',
  vote: 'vote',
  withdraw_invite: 'cancel',
};

// Queued work sounds like the work it is
const WORK_SOUNDS: Record<string, ArcadeSound> = {
  build: 'build',
  craft: 'hammer',
  gather: 'chop',
  upgrade: 'build',
  research: 'promote',
};

// The sound of an action the server confirmed, or null when it has none
export const actionSound = (action: string, data?: TribesActionData): ArcadeSound | null => {
  if (action === 'queue_job') return WORK_SOUNDS[String(data?.kind)] ?? 'tick';
  return ACTION_SOUNDS[action] ?? null;
};

// What happened between two readings of the game that the player should hear without having done it just now: their
// own work finishing, and a message from someone else arriving. The first reading, another tournament and a change of
// country are never news, so a backlog is never played back.
export const stateSounds = (previous: TribesState | null, next: TribesState): ArcadeSound[] => {
  const {viewer} = next;
  if (
    !previous?.viewer ||
    !viewer ||
    previous.tournament.id !== next.tournament.id ||
    previous.viewer.id !== viewer.id ||
    previous.viewer.tribe_id !== viewer.tribe_id
  )
    return [];
  const sounds: ArcadeSound[] = [];
  const priorCountry = previous.tribes.find((tribe) => tribe.id === viewer.tribe_id);
  const nextCountry = next.tribes.find((tribe) => tribe.id === viewer.tribe_id);
  if ((nextCountry?.uranium_finds ?? 0) > (priorCountry?.uranium_finds ?? 0)) sounds.push('promote');
  const before = new Map(previous.jobs.map((job) => [job.id, job.status]));
  const finished = next.jobs.some(
    (job) =>
      job.user_id === viewer.id &&
      job.status === 'completed' &&
      ['queued', 'working'].includes(before.get(job.id) ?? ''),
  );
  if (finished) sounds.push('done');
  const latest = Math.max(0, ...previous.messages.map((message) => message.id));
  const arrived = next.messages.some(
    (message) => message.id > latest && message.user_id !== viewer.id && !message.deleted_at,
  );
  if (arrived) sounds.push('notify');
  return sounds;
};
