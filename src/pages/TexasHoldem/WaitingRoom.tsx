import {Plus} from 'lucide-react';

import {place} from './Table/layout';
import * as T from './Table/Styles';
import {Action} from './api';
import Portrait from './Portrait';
import * as S from './Styles';
import {Player, Room} from './types';

interface Props {
  busy: boolean;
  onAction: (action: Action) => void;
  // Takes the host to the invitation search
  onInvite: () => void;
  room: Room;
}

type Spot =
  | {kind: 'player'; note: string; player: Player}
  // A seat held for an invitation. `yours` is the one held for the member looking at the table.
  | {kind: 'invited'; name: string; yours?: boolean}
  | {kind: 'open'};

const SEATS = 6;

/** The table before a hand is dealt: who has sat down, who is invited, and which seats are still free. */
const WaitingRoom = ({busy, onAction, onInvite, room}: Props) => {
  const {host, is_host: isHost, viewer} = room;
  const joining = viewer === null;
  const me = viewer === null ? null : room.players[viewer];
  const canJoin = room.status !== 'playing' && (room.invited || room.available > 0);
  const note = (player: Player) => (player.id === host.id ? 'Host' : 'Seated');

  const spots: Spot[] = [];
  if (joining) {
    // Members who have not sat down are told how many players there are, but only the host by name
    spots.push({kind: 'player', note: 'Host', player: host});
    for (let extra = 1; extra < room.count; extra += 1)
      spots.push({kind: 'player', note: 'Seated', player: {id: -extra, username: 'Player'}});
  } else {
    const size = room.players.length;
    for (let step = 0; step < size; step += 1) {
      const player = room.players[(viewer + step) % size];
      if (!player.left) spots.push({kind: 'player', note: note(player), player});
    }
  }
  // Someone who is still deciding looks at the table from the chair that is held for them, or from an empty one
  const chair: Spot = joining && room.invited ? {kind: 'invited', name: '', yours: true} : {kind: 'open'};
  const reserved = Math.max(0, SEATS - room.count - room.available) - (chair.kind === 'invited' ? 1 : 0);
  const names = room.invitations.map(({username}) => username);
  for (let index = 0; index < reserved; index += 1) spots.push({kind: 'invited', name: names[index] ?? ''});
  while (spots.length < SEATS) spots.push({kind: 'open'});
  const drawn = joining ? [chair, ...spots.slice(0, SEATS - 1)] : spots;

  const dealLabel = room.hand_number ? 'Deal next hand' : 'Deal first hand';
  const facts = `${room.count} of ${SEATS} seated · 1,000 play chips · Blinds 5 / 10`;

  return (
    <T.Table aria-label="Texas Hold’em table">
      <T.Felt>
        <T.Stage>
          <T.Surface />
          {drawn.slice(0, SEATS).map((spot, index) => {
            const key = spot.kind === 'player' ? `player-${spot.player.id}` : `${spot.kind}-${index}`;
            return (
              <T.Seat
                $acting={false}
                $faded={false}
                $hero={false}
                $winner={false}
                key={key}
                style={place(index, SEATS, 'seat')}
              >
                {spot.kind === 'player' && (
                  <T.Plate $acting={false} $faded={false} $hero={spot.player === me} $winner={false}>
                    <T.Face>
                      <Portrait avatar={spot.player.avatar} name={spot.player.username} />
                    </T.Face>
                    <T.Who>
                      <strong title={spot.player.username}>{spot.player === me ? 'You' : spot.player.username}</strong>
                      <span>{spot.note}</span>
                    </T.Who>
                  </T.Plate>
                )}
                {spot.kind === 'invited' && (
                  <T.Plate $acting={false} $faded={!spot.yours} $hero={!!spot.yours} $winner={false}>
                    <T.Face>
                      <Portrait name={spot.name || '?'} />
                    </T.Face>
                    <T.Who>
                      <strong title={spot.name}>{spot.yours ? 'Your seat' : spot.name || 'Reserved'}</strong>
                      <span>{spot.yours ? 'Held for you' : 'Invited'}</span>
                    </T.Who>
                  </T.Plate>
                )}
                {spot.kind === 'open' && (
                  <S.OpenSeat
                    aria-label={isHost ? 'Invite a player to this seat' : undefined}
                    disabled={!isHost}
                    onClick={onInvite}
                    type="button"
                  >
                    {isHost && <Plus aria-hidden />}
                    {isHost ? 'Invite' : 'Open seat'}
                  </S.OpenSeat>
                )}
              </T.Seat>
            );
          })}
          <T.Center>
            <S.Wait>
              {joining && (
                <>
                  <h2>{room.invited ? `${host.username} invited you to play` : `${host.username}’s table`}</h2>
                  <p>{facts}</p>
                  {!canJoin && (
                    <p>
                      {room.status === 'playing'
                        ? 'A hand is in progress. You can join when it ends.'
                        : 'There are no open seats.'}
                    </p>
                  )}
                  <div>
                    <S.Button
                      $primary
                      disabled={busy || !canJoin}
                      onClick={() => onAction({action: 'join'})}
                      type="button"
                    >
                      Join table
                    </S.Button>
                    {room.invited && (
                      <S.TextButton disabled={busy} onClick={() => onAction({action: 'decline'})} type="button">
                        Decline
                      </S.TextButton>
                    )}
                  </div>
                </>
              )}
              {!joining && isHost && (
                <>
                  <h2>{room.can_deal ? 'Ready when you are' : 'Waiting for players'}</h2>
                  <p aria-live="polite">
                    {room.can_deal ? 'Deal when everyone is ready.' : 'At least two players are needed to start.'}{' '}
                    {room.mode === 'public'
                      ? 'Other members can find this table in the lobby.'
                      : 'Only invited members can join.'}
                  </p>
                  <S.Button
                    $primary
                    disabled={busy || !room.can_deal}
                    onClick={() => onAction({action: 'deal'})}
                    type="button"
                  >
                    {dealLabel}
                  </S.Button>
                </>
              )}
              {!joining && !isHost && (
                <>
                  <h2>{room.hand_number ? 'Between hands' : 'Almost ready'}</h2>
                  <p aria-live="polite">Waiting for {host.username} to deal.</p>
                </>
              )}
            </S.Wait>
          </T.Center>
        </T.Stage>
      </T.Felt>
    </T.Table>
  );
};

export default WaitingRoom;
