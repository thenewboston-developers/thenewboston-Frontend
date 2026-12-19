import {ReactNode} from 'react';
import {
  mdiAccountRemove,
  mdiBreadSlice,
  mdiCheckBold,
  mdiClipboardCheck,
  mdiClose,
  mdiCrown,
  mdiEmail,
  mdiFoodOff,
  mdiForum,
  mdiHammer,
  mdiPackageVariantClosed,
  mdiPassport,
  mdiScaleBalance,
  mdiSwordCross,
  mdiTrophy,
  mdiVote,
} from '@mdi/js';

import {NotificationType} from 'enums';
import Flag from 'pages/Tribes/components/Flag';
import {awardTitle} from 'pages/Tribes/History/awardKinds';
import {
  TribesGatherStoppedPayload,
  TribesNewMessagesPayload,
  TribesNotificationPayload,
  TribesQueueEmptyPayload,
  TribesRequestStatus,
  TribesTournamentFinishedPayload,
} from 'types/notifications';
import {splitMentions} from 'utils/strings';

import * as S from './Styles';
import {NotificationOutcome, NotificationView} from './types';

type Country = TribesNotificationPayload['tribe'];

interface Moment {
  // Whether the player has seen the notification, or read what it is about
  isRead?: boolean;
  now: number;
  selfId: number | null;
}

// What placed a country among those level with it on score. Countries that share a place have nothing to name.
const DECIDERS: {[decider: string]: string | undefined} = {
  new_plots: 'new plots claimed',
  production: 'goods produced',
  territory: 'land held',
};

const ELECTION_NOTES: {[outcome: string]: string} = {
  most_votes: 'Every ballot is now public.',
  no_votes: 'Nobody voted, so the leader was picked at random from the citizens.',
  tie: 'The vote was tied and a draw decided it. Every ballot is now public.',
};

const ORDINAL_RULES = new Intl.PluralRules('en', {type: 'ordinal'});

const ORDINAL_SUFFIXES: {[rule: string]: string} = {few: 'rd', one: 'st', other: 'th', two: 'nd'};

// What the last job of a queue was, as it reads in the middle of a sentence
const getJobText = ({item, kind, quantity}: TribesQueueEmptyPayload['last_job']) => {
  const name = item === 'quarry_building' ? 'quarry' : item.replace(/_/g, ' ');

  switch (kind) {
    case 'build':
      return `building the ${name}`;
    case 'craft':
      return `making ${quantity.toLocaleString()} ${name}`;
    case 'gather':
      return `gathering ${name}`;
    case 'settle':
      return 'settling a plot';
    case 'repair':
      return `repairing the ${name}`;
    case 'rearm':
      return `re-arming the ${name}`;
    case 'upgrade':
      return `upgrading the ${name}`;
    default:
      return '';
  }
};

// What gathers brought in before a full pack stopped them: "10 of 20 timber", "10 of 20 timber and no stone"
const getGatheredText = (gathers: TribesGatherStoppedPayload['gathers']) => {
  const parts = gathers.map(({expected, gathered, item}) => {
    const name = item.replace(/_/g, ' ');
    return gathered ? `${gathered.toLocaleString()} of ${expected.toLocaleString()} ${name}` : `no ${name}`;
  });
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : (parts[0] ?? '');
};

// What a finished tournament added to the citizen's career, in a sentence. A tournament that added nothing says nothing.
const getCareerNote = (career: TribesTournamentFinishedPayload['career']) => {
  if (!career || career.xp <= 0) return '';
  const earned = `You earned ${career.xp.toLocaleString()} XP`;
  if (career.level <= career.level_before) return `${earned}.`;
  return career.new_title
    ? `${earned} and reached level ${career.level.toLocaleString()}, ${career.title}.`
    : `${earned} and reached level ${career.level.toLocaleString()}.`;
};

// "Top gatherer", "Top gatherer and Top trader", "Top gatherer, Top trader and Top settler"
const getList = (parts: string[]) =>
  parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : (parts[0] ?? '');

const getOrdinal = (value: number) => `${value.toLocaleString()}${ORDINAL_SUFFIXES[ORDINAL_RULES.select(value)]}`;

const getPlural = (value: number, noun: string) => `${value.toLocaleString()} ${noun}${value === 1 ? '' : 's'}`;

// What an attack was aimed at. Only a capital is ever attacked at a town hall.
const getTargetName = (item: string) => (item === 'town_hall' ? 'capital' : item.replace(/_/g, ' '));

// How a request to join ended, for whoever it was waiting for. Nothing while it still waits.
const getRequestOutcome = (status: TribesRequestStatus, acceptedText: string): NotificationOutcome | undefined => {
  switch (status) {
    case 'accepted':
      return {isGood: true, text: acceptedText};
    case 'cancelled':
    case 'withdrawn':
      return {isGood: false, text: 'Withdrawn'};
    case 'declined':
    case 'rejected':
      return {isGood: false, text: 'Declined'};
    case 'pending':
      return undefined;
    default:
      return {isGood: false, text: 'Closed'};
  }
};

// How long until something happens, in the largest unit that says it
const getTimeLeft = (milliseconds: number) => {
  const minutes = Math.max(1, Math.ceil(milliseconds / 60000));
  if (minutes < 60) return getPlural(minutes, 'minute');

  const hours = Math.round(minutes / 60);
  if (hours < 48) return getPlural(hours, 'hour');

  return getPlural(Math.round(hours / 24), 'day');
};

// A country tournament is one of several things on the site that send notifications, so every card says where it
// comes from
const getDetails = (payload: TribesNotificationPayload, facts: string[] = []) => [
  `Tribes · ${payload.tournament_title}`,
  ...facts,
];

// A country named in a sentence. Its flag comes along unless the card already opens with it.
const renderCountry = (country: Country, hasFlag: boolean) => (
  <S.Country>
    {hasFlag ? (
      <S.CountryFlag>
        <Flag code={country.country_code} decorative name={country.name} size={18} />
      </S.CountryFlag>
    ) : null}
    <strong>{country.name}</strong>
  </S.Country>
);

const renderNote = (note: ReactNode) => <S.Secondary>{note}</S.Secondary>;

// A player named in a sentence: "you" to the player themself, a link to their profile to everyone else
const renderPlayer = ({id, username}: {id: number; username: string}, selfId: number | null) =>
  id === selfId ? 'you' : <S.ActorLink to={`/profile/${id}`}>{username}</S.ActorLink>;

// The latest of the messages a notification is about, in a speech bubble. A message of pictures alone says how many.
const renderMessage = ({image_count, message_preview}: TribesNewMessagesPayload) => {
  if (!message_preview)
    return image_count
      ? renderNote(`Sent ${image_count === 1 ? 'a picture' : getPlural(image_count, 'picture')}`)
      : null;

  return (
    <S.CommentBubble>
      <S.CommentText>
        {splitMentions(message_preview).map((part, index) =>
          part.isMention ? <S.Mention key={index}>{part.text}</S.Mention> : part.text,
        )}
      </S.CommentText>
    </S.CommentBubble>
  );
};

// Who wrote the messages besides the one whose picture opens the card: "and eve", "and 2 others"
const getOthers = ({author_count, authors}: TribesNewMessagesPayload) => {
  if (author_count === 2 && authors[1]) return `and ${authors[1].username} `;
  return author_count > 1 ? `and ${getPlural(author_count - 1, 'other')} ` : '';
};

// Stands where the avatar is when nobody did it: the game itself speaks for the country
const renderPlate = (country: Country) => (
  <S.FlagPlate>
    <Flag code={country.country_code} decorative name={country.name} size={28} />
  </S.FlagPlate>
);

/**
 * Returns how a notification about a country tournament reads. One that asks for something names the step as its
 * action for as long as the step can be taken, and says how it ended afterwards.
 */
export const getTribesView = (
  payload: TribesNotificationPayload,
  {isRead = false, now, selfId}: Moment,
): NotificationView | null => {
  // Somebody did it: their picture opens the card and the flag goes with the name of the country
  const country = renderCountry(payload.tribe, true);
  // The game says it: the flag opens the card
  const place = renderCountry(payload.tribe, false);

  switch (payload.notification_type) {
    case NotificationType.TRIBES_APPLICATION_ANSWERED: {
      const isApproved = payload.status === 'accepted';

      return {
        action: {text: isApproved ? 'Open' : 'See countries'},
        actor: payload.leader,
        badge: isApproved ? {icon: mdiCheckBold, kind: 'tribes'} : {icon: mdiClose, kind: 'neutral'},
        body: renderNote(isApproved ? 'You are a citizen now.' : 'You can join another country.'),
        details: getDetails(payload),
        summary: (
          <>
            {isApproved ? 'approved' : 'declined'} your application to join {country}
          </>
        ),
      };
    }
    case NotificationType.TRIBES_APPLICATION_RECEIVED:
      return {
        action: payload.status === 'pending' ? {isPrimary: true, text: 'Review'} : undefined,
        actor: payload.applicant,
        badge: {icon: mdiPassport, kind: 'tribes'},
        details: getDetails(payload),
        outcome: getRequestOutcome(payload.status, 'Approved'),
        summary: <>applied to join {country}</>,
      };
    case NotificationType.TRIBES_ATTACK_INCOMING: {
      const timeLeft = new Date(payload.lands_at).getTime() - now;
      const item = getTargetName(payload.target_item);
      return {
        action: {isPrimary: timeLeft > 0, text: timeLeft > 0 ? 'Defend plot' : 'See the result'},
        badge: {icon: mdiSwordCross, kind: 'alert'},
        body: renderNote(
          timeLeft > 0
            ? `${payload.sent.toLocaleString()} damage arrives in ${getTimeLeft(timeLeft)}. Build defenses or repair this plot before it lands. Open the plot for the current forecast.`
            : 'The attack has arrived. Open the plot to see its health and the war log for the result.',
        ),
        details: getDetails(payload, [`Plot ${payload.target_plot_id}`]),
        leading: renderPlate(payload.attacker),
        summary: (
          <>
            {renderCountry(payload.attacker, false)} launched an attack on your {item}
          </>
        ),
      };
    }
    case NotificationType.TRIBES_ATTACK_LANDED: {
      const {result} = payload;
      return {
        action: {text: 'See war log'},
        badge: {icon: mdiSwordCross, kind: 'tribes'},
        body: renderNote(
          `${payload.sent.toLocaleString()} sent · ${(result?.stopped ?? 0).toLocaleString()} stopped · ${(result?.landed ?? 0).toLocaleString()} landed · ${(result?.wasted ?? 0).toLocaleString()} wasted`,
        ),
        details: getDetails(payload, [`Plot ${payload.target_plot_id}`]),
        leading: renderPlate(payload.attacker),
        summary: (
          <>
            {renderCountry(payload.attacker, false)} attacked {payload.defender.name}’s{' '}
            {getTargetName(payload.target_item)}
          </>
        ),
      };
    }
    case NotificationType.TRIBES_TOURNAMENT_ENDING:
    case NotificationType.TRIBES_BATTLE_SOON: {
      const timeLeft = new Date(payload.ends_at).getTime() - now;
      const isAhead = timeLeft > 0;

      return {
        action: {text: isAhead ? 'Open military' : 'See the report'},
        badge: {icon: mdiSwordCross, kind: 'alert'},
        body: renderNote(
          isAhead
            ? 'Attacks must arrive before the clock ends. Your running score becomes the final result.'
            : 'The final standings and war log are ready when the tournament finishes.',
        ),
        details: getDetails(payload),
        leading: renderPlate(payload.tribe),
        summary: isAhead ? `The tournament ends in ${getTimeLeft(timeLeft)}` : 'The tournament has ended',
      };
    }
    case NotificationType.TRIBES_CONTRACT_COMPLETED: {
      const {account, finished_by, reward, title} = payload;
      const shared = account === 'tribe';
      const goods = shared ? 'The goods are in the warehouse and food store' : 'The goods are in your pack';

      return {
        action: {text: 'See the job'},
        actor: finished_by ?? undefined,
        badge: {icon: mdiClipboardCheck, kind: 'money'},
        body: renderNote(`${goods}, and its ${reward.toLocaleString()} TNB reward is paid out.`),
        details: getDetails(payload),
        leading: finished_by ? undefined : renderPlate(payload.tribe),
        summary: finished_by ? (
          <>
            made the last delivery for {shared ? 'your country’s' : 'your'} job “{title}”
          </>
        ) : (
          <>
            {shared ? 'Your country’s' : 'Your'} job “{title}” is complete
          </>
        ),
      };
    }
    case NotificationType.TRIBES_COUNTRY_HUNGRY:
      return {
        action: {text: 'Make food'},
        badge: {icon: mdiFoodOff, kind: 'alert'},
        body: renderNote(
          'Its meals ran out. Harvesting is at half speed until its citizens eat. Wheat and fish are not slowed.',
        ),
        details: getDetails(payload),
        leading: renderPlate(payload.tribe),
        summary: <>{place} is hungry</>,
      };
    case NotificationType.TRIBES_ELECTION_CLOSED: {
      const {election_id, outcome, winner} = payload;
      let summary = <>{place} has a new leader</>;
      if (winner.id === selfId) summary = <>You were elected leader of {place}</>;
      else if (winner.username)
        summary = (
          <>
            <S.ActorLink to={`/profile/${winner.id}`}>{winner.username}</S.ActorLink> was elected leader of {place}
          </>
        );

      return {
        action: {text: 'See the result'},
        badge: {icon: mdiCrown, kind: 'gold'},
        body: ELECTION_NOTES[outcome] ? renderNote(ELECTION_NOTES[outcome]) : undefined,
        details: getDetails(payload, [`Election ${election_id}`]),
        leading: renderPlate(payload.tribe),
        summary,
      };
    }
    case NotificationType.TRIBES_ELECTION_OPENED: {
      const {done, election_id} = payload;
      const timeLeft = new Date(payload.closes_at).getTime() - now;
      const isOpen = timeLeft > 0;
      let note = 'Voting has closed.';
      if (isOpen)
        note = done
          ? `You can change your vote until voting closes in ${getTimeLeft(timeLeft)}.`
          : `Voting closes in ${getTimeLeft(timeLeft)}.`;
      let action = isOpen ? {isPrimary: true, text: 'Vote'} : {text: 'See the result'};
      if (isOpen && done) action = {text: 'Change vote'};

      return {
        action,
        badge: {icon: mdiVote, kind: 'tribes'},
        body: renderNote(note),
        details: getDetails(payload, [`Election ${election_id}`]),
        leading: renderPlate(payload.tribe),
        outcome: done ? {isGood: true, text: 'You voted'} : undefined,
        summary: isOpen ? <>{place} is electing its leader</> : <>{place} has elected its leader</>,
      };
    }
    case NotificationType.TRIBES_FOOD_LOW: {
      const {hours, meals} = payload;
      const lasting = hours >= 1 ? `about ${getPlural(hours, 'hour')}` : 'less than an hour';

      return {
        action: {text: 'Make food'},
        badge: {icon: mdiBreadSlice, kind: 'warning'},
        body: renderNote(`${getPlural(meals, 'meal')} left, enough for ${lasting}.`),
        details: getDetails(payload),
        leading: renderPlate(payload.tribe),
        summary: <>{place} has less than a day of meals</>,
      };
    }
    case NotificationType.TRIBES_GATHER_STOPPED: {
      const {gathers, queue_empty} = payload;
      const gathered = getGatheredText(gathers);
      let note = gathered ? `You gathered ${gathered}.` : 'Nothing more fits in your pack.';
      note += ' Move goods into the warehouse or the food store to make room.';
      if (queue_empty) note += ' Your work queue is now empty.';

      return {
        action: {isPrimary: true, text: 'Open your pack'},
        badge: {icon: mdiPackageVariantClosed, kind: 'warning'},
        body: renderNote(note),
        details: getDetails(payload),
        leading: renderPlate(payload.tribe),
        summary: 'Your pack is full, so your gathering stopped',
      };
    }
    case NotificationType.TRIBES_INVITATION_ANSWERED: {
      const isAccepted = payload.status === 'accepted';

      return {
        action: {text: isAccepted ? 'Open' : 'See countries'},
        actor: payload.invitee,
        badge: isAccepted ? {icon: mdiCheckBold, kind: 'tribes'} : {icon: mdiClose, kind: 'neutral'},
        details: getDetails(payload),
        summary: isAccepted ? (
          <>accepted your invitation and joined {country}</>
        ) : (
          <>declined your invitation to join {country}</>
        ),
      };
    }
    case NotificationType.TRIBES_INVITATION_RECEIVED: {
      const {inviter, status} = payload;
      const isPending = status === 'pending';

      return {
        action: isPending ? {isPrimary: true, text: 'Answer'} : undefined,
        actor: inviter,
        badge: {icon: mdiEmail, kind: 'tribes'},
        body: isPending ? renderNote('Accept to join for free, or choose any other country.') : undefined,
        details: getDetails(payload),
        outcome: getRequestOutcome(status, 'Accepted'),
        summary: <>invited you to join {country}</>,
      };
    }
    case NotificationType.TRIBES_MEMBER_REMOVED:
      return {
        action: {text: 'See countries'},
        actor: payload.leader,
        badge: {icon: mdiAccountRemove, kind: 'alert'},
        body: renderNote('You can join any country or accept an invitation.'),
        details: getDetails(payload),
        summary: <>removed you from {country}</>,
      };
    case NotificationType.TRIBES_NEW_MESSAGES: {
      const {from_tribe, tribe, unread_count} = payload;
      const isChat = from_tribe.id === tribe.id;
      const count = unread_count === 1 ? 'a' : unread_count.toLocaleString();

      return {
        action: isRead
          ? {text: 'Open conversation'}
          : {isPrimary: true, text: unread_count > 1 ? `Read ${unread_count.toLocaleString()}` : 'Read and reply'},
        actor: payload.author,
        badge: {icon: isChat ? mdiForum : mdiEmail, kind: 'tribes'},
        body: renderMessage(payload),
        details: getDetails(payload, [isChat ? `${tribe.name} chat` : `Letters from ${from_tribe.name}`]),
        summary: isChat ? (
          <>
            {getOthers(payload)}sent {count} {unread_count === 1 ? 'message' : 'messages'} in your country’s chat
          </>
        ) : (
          <>
            {getOthers(payload)}sent {count} {unread_count === 1 ? 'letter' : 'letters'} to your country from{' '}
            {renderCountry(from_tribe, true)}
          </>
        ),
      };
    }
    case NotificationType.TRIBES_OVERTHROW_CLOSED: {
      const {against, candidate, in_favor, leader, members, status} = payload;
      const citizens = getPlural(members, 'citizen');
      const stays = leader.id === selfId ? 'You stay' : `${leader.username} stays`;

      if (status === 'passed')
        return {
          action: {text: 'See the result'},
          badge: {icon: mdiCrown, kind: 'gold'},
          body: renderNote(
            `The vote to replace ${leader.id === selfId ? 'you' : leader.username} passed with ${in_favor} of ${citizens} for it. ${stays} a citizen.`,
          ),
          details: getDetails(payload),
          leading: renderPlate(payload.tribe),
          summary:
            candidate.id === selfId ? (
              <>You now lead {place}</>
            ) : (
              <>
                <S.ActorLink to={`/profile/${candidate.id}`}>{candidate.username}</S.ActorLink> now leads {place}
              </>
            ),
        };

      let ending = 'ended without a result';
      let note = `${stays} leader.`;
      if (status === 'candidate_left')
        note = `${candidate.username} left the country before it was decided. ${stays} leader.`;
      if (status === 'expired') {
        ending = 'ran out of time';
        note = `${in_favor} of ${citizens} were for making ${candidate.id === selfId ? 'you' : candidate.username} the leader. It needed ${Math.floor(members / 2) + 1}. ${stays} leader.`;
      }
      if (status === 'rejected') {
        ending = 'failed';
        note = `${against} of ${citizens} voted against making ${candidate.id === selfId ? 'you' : candidate.username} the leader. ${stays} leader.`;
      }

      return {
        action: {text: 'See the result'},
        badge: {icon: mdiScaleBalance, kind: 'neutral'},
        body: renderNote(note),
        details: getDetails(payload),
        leading: renderPlate(payload.tribe),
        summary: (
          <>
            The vote to replace {renderPlayer(leader, selfId)} as leader of {place} {ending}
          </>
        ),
      };
    }
    case NotificationType.TRIBES_OVERTHROW_OPENED: {
      const {candidate, done, leader, proposer} = payload;
      const timeLeft = new Date(payload.closes_at).getTime() - now;
      const isOpen = timeLeft > 0;
      let note = 'Voting has ended.';
      if (isOpen)
        note = done
          ? `You can change your vote until it ends, in ${getTimeLeft(timeLeft)} at the latest.`
          : `It passes as soon as more than half of the citizens are for it. Voting ends in ${getTimeLeft(timeLeft)} at the latest.`;
      let action = isOpen ? {isPrimary: true, text: 'Vote'} : {text: 'See the result'};
      if (isOpen && done) action = {text: 'Change vote'};

      return {
        action,
        actor: proposer,
        badge: {icon: mdiScaleBalance, kind: 'tribes'},
        body: renderNote(note),
        details: getDetails(payload),
        outcome: done ? {isGood: true, text: 'You voted'} : undefined,
        summary: (
          <>
            called a vote to replace {renderPlayer(leader, selfId)} with {renderPlayer(candidate, selfId)} as leader of{' '}
            {country}
          </>
        ),
      };
    }
    case NotificationType.TRIBES_QUEUE_EMPTY: {
      const {done, finished_by, last_job} = payload;
      const job = getJobText(last_job);
      let note = job ? `Your last job, ${job}, has finished.` : 'Your last job has finished.';
      if (finished_by) note = `${finished_by.username} paid to finish your last job${job ? `, ${job}` : ''}.`;

      return {
        action: done ? undefined : {isPrimary: true, text: 'Queue work'},
        badge: {icon: mdiHammer, kind: 'tribes'},
        body: renderNote(note),
        details: getDetails(payload),
        leading: renderPlate(payload.tribe),
        outcome: done ? {isGood: true, text: 'Work queued'} : undefined,
        summary: done ? 'Your work queue ran empty' : 'Your work queue is empty',
      };
    }
    case NotificationType.TRIBES_TOURNAMENT_FINISHED: {
      const {countries, level, rank, score} = payload;
      let summary = (
        <>
          {place} finished {getOrdinal(rank)} in the tournament
        </>
      );
      if (level > 1)
        summary = (
          <>
            {place} tied for {getOrdinal(rank)} place in the tournament
          </>
        );
      if (rank === 1)
        summary = level > 1 ? <>{place} shares first place in the tournament</> : <>{place} won the tournament</>;

      // An award this page has no name for yet is left out
      const awards = (payload.awards ?? []).map(awardTitle).filter((title): title is string => !!title);
      // What placed the country among those level with it on score
      const decided = payload.decided_by ? DECIDERS[payload.decided_by] : undefined;
      const notes = [
        decided && `Level on score, placed by ${decided}.`,
        awards.length > 0 && `You won ${getList(awards)}.`,
        getCareerNote(payload.career),
      ].filter(Boolean);

      return {
        action: {text: 'See the report'},
        badge: {icon: mdiTrophy, kind: 'gold'},
        body: notes.length ? renderNote(notes.join(' ')) : undefined,
        details: getDetails(payload, [
          `Place ${rank.toLocaleString()} of ${countries.toLocaleString()}`,
          `Score ${score.toLocaleString()}`,
        ]),
        leading: renderPlate(payload.tribe),
        summary,
      };
    }
    default:
      return null;
  }
};
