import {useId, useState} from 'react';
import {useDispatch} from 'react-redux';
import {ChevronDown, ChevronUp, MessageCircleReply} from 'lucide-react';

import {getMatchPath} from 'constants/gameRoutes';
import {updateNotification} from 'dispatchers/notifications';
import {findGame} from 'pages/Games/catalog';
import {AppDispatch} from 'types';
import {FeedUpdate} from 'types/whatsNew';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';
import {getShortTimeAgo, getTimeAgo, longDate} from 'utils/dates';
import {getPostDetailPath} from 'utils/urls';

import * as S from './Styles';
import useWhatsNew, {PREVIEW_LENGTH, updateKey} from './useWhatsNew';

const LABELS = {invite: 'Game invite', rematch: 'Rematch invite', turn: 'Your turn'};

const describe = (row: FeedUpdate) => {
  if (row.kind === 'reply') {
    return {
      art: null,
      detail: row.preview || 'Open the conversation',
      label: row.mentioned ? `${row.username} mentioned you` : `${row.username} replied`,
      path: getPostDetailPath(row.post_id, row.comment_id),
    };
  }

  const game = findGame(row.game);
  if (!game) return null;
  const opponent = row.mode === 'computer' ? 'computer' : row.opponent;
  const context = row.kind === 'turn' ? 'vs.' : 'from';
  return {
    art: game.art,
    detail: opponent ? `${game.name} ${context} ${opponent}` : `${game.name} · Multiplayer table`,
    label: LABELS[row.kind],
    path: getMatchPath(row.game, row.id, row.kind !== 'turn'),
  };
};

const WhatsNew = ({compact}: {compact: boolean}) => {
  const [expanded, setExpanded] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const dispatch = useDispatch<AppDispatch>();
  const headingId = useId();
  const listId = useId();
  const open = !compact || expanded;
  const {failed, load, loadingMore, page} = useWhatsNew(open && showAll);
  const moreLabel = failed ? 'Try again' : 'Load more';

  if (!page?.results.length) return null;
  const {count, results} = page;

  const handleOpen = (row: FeedUpdate) => {
    if (row.kind === 'reply') {
      // Follow the link even when the read receipt fails.
      dispatch(updateNotification(row.id)).catch(() => {});
    }
  };

  const handleToggle = () => {
    setExpanded(!expanded);
    setShowAll(false);
  };

  const renderRow = (row: FeedUpdate) => {
    const view = describe(row);
    if (!view) return null;
    return (
      <li key={updateKey(row)}>
        <S.Item
          {...analyticsTarget(row.kind)}
          onClick={() => handleOpen(row)}
          state={row.kind === 'reply' ? {fromFeed: true} : undefined}
          title={`${view.label} — ${view.detail}`}
          to={view.path}
        >
          {view.art ? (
            <S.Art alt="" decoding="async" fetchPriority="low" height={36} loading="lazy" src={view.art} width={36} />
          ) : (
            <S.ReplyIcon aria-hidden>
              <MessageCircleReply size={19} />
            </S.ReplyIcon>
          )}
          <S.Text>
            <S.Line>
              <S.Label>{view.label}</S.Label>
              <S.When
                aria-label={getTimeAgo(row.updated_at)}
                dateTime={row.updated_at}
                title={longDate(row.updated_at)}
              >
                {getShortTimeAgo(row.updated_at)}
              </S.When>
            </S.Line>
            <S.Detail>{view.detail}</S.Detail>
          </S.Text>
        </S.Item>
      </li>
    );
  };

  const renderToggle = () =>
    count > PREVIEW_LENGTH && (
      <S.Action aria-controls={listId} aria-expanded={showAll} onClick={() => setShowAll(!showAll)} type="button">
        {showAll ? 'Show less' : 'See all'}
      </S.Action>
    );

  return (
    <S.Container {...analyticsArea('whats_new')} $compact={compact} aria-labelledby={headingId} data-private>
      {compact ? (
        <S.Bar aria-controls={listId} aria-expanded={expanded} onClick={handleToggle} type="button">
          <span id={headingId}>What’s new for you</span>
          <S.Count>{count.toLocaleString()}</S.Count>
          {expanded ? <ChevronUp aria-hidden size={18} /> : <ChevronDown aria-hidden size={18} />}
        </S.Bar>
      ) : (
        <S.Header>
          <S.Heading id={headingId}>What’s new for you</S.Heading>
          {renderToggle()}
        </S.Header>
      )}
      <S.Content $compact={compact} hidden={!open} id={listId}>
        {open && (
          <>
            <S.List>{(showAll ? results : results.slice(0, PREVIEW_LENGTH)).map(renderRow)}</S.List>
            {compact && renderToggle()}
            {showAll && count > results.length && (
              <S.Action disabled={loadingMore} onClick={() => load(results.length)} type="button">
                {loadingMore ? 'Loading…' : moreLabel}
              </S.Action>
            )}
          </>
        )}
      </S.Content>
    </S.Container>
  );
};

export default WhatsNew;
