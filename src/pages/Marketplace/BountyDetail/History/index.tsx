import {useEffect, useState} from 'react';

import {getBountyEvents} from 'api/marketplace';
import {SFC} from 'types';
import {BountyEvent} from 'types/marketplace';
import {BOUNTY_STATUS_LABELS, formatDateTime, formatTnb, parseApiError} from 'utils/marketplace';

import * as S from '../Styles';

export interface HistoryProps {
  bountyId: number;
  version: number;
}

const LEDGER_LABELS: Record<NonNullable<BountyEvent['ledger_entry']>['entry_type'], string> = {
  funding: 'moved into escrow',
  payout: 'paid to the developer',
  refund: 'refunded to the creator',
};

const getEventText = (event: BountyEvent) => {
  const name = event.event_type.replace(/_/g, ' ');
  const text = name.charAt(0).toUpperCase() + name.slice(1);
  return event.from_status === event.to_status ? text : `${text} · now ${BOUNTY_STATUS_LABELS[event.to_status]}`;
};

/**
 * Everything that happened to a bounty, for its creator, its developer and staff. The API refuses anyone else, so the
 * section stays hidden for them.
 */
const History: SFC<HistoryProps> = ({bountyId, className, version}) => {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [events, setEvents] = useState<BountyEvent[] | null>(null);
  const [isHidden, setIsHidden] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    getBountyEvents(bountyId, controller.signal)
      .then((response) => {
        setEvents(response.results);
        setErrorMessage(null);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        const {message, status} = parseApiError(error, 'The history could not be loaded.');
        if (status === 401 || status === 403) {
          setIsHidden(true);
          return;
        }
        setErrorMessage(message);
      });

    return () => controller.abort();
  }, [bountyId, version]);

  if (isHidden) return null;

  const renderEvents = () => {
    if (errorMessage) return <S.Muted>{errorMessage}</S.Muted>;
    if (!events) return <S.Muted>Loading history…</S.Muted>;
    if (!events.length) return <S.Muted>Nothing has happened yet.</S.Muted>;

    return (
      <S.Timeline>
        {events.map((event) => (
          <S.TimelineItem key={event.id}>
            <S.TimelineText>
              {getEventText(event)}
              {event.actor && <S.Muted as="span"> by {event.actor.username}</S.Muted>}
            </S.TimelineText>
            {event.ledger_entry && (
              <S.TimelineLedger>
                {formatTnb(event.ledger_entry.amount)} {LEDGER_LABELS[event.ledger_entry.entry_type]}
              </S.TimelineLedger>
            )}
            <S.Muted>{formatDateTime(event.created_date)}</S.Muted>
          </S.TimelineItem>
        ))}
      </S.Timeline>
    );
  };

  return (
    <S.Panel aria-labelledby="bounty-history" className={className}>
      <S.PanelTitle id="bounty-history">History</S.PanelTitle>
      {renderEvents()}
    </S.Panel>
  );
};

export default History;
