import {Coins} from 'lucide-react';

import Linkify from 'components/Linkify';
import PostImages from 'components/Post/PostImages';
import * as Feed from 'pages/Feed/Message/Styles';
import {SFC} from 'types';
import {ConversationUser, OutgoingDirectMessage} from 'types/directMessages';

import Byline from '../Byline';
import * as S from '../Message/Styles';

export interface OutgoingMessageProps {
  // The member who is sending it
  author: ConversationUser;
  // Once it has arrived, the message says underneath whether it was seen
  hasReceipt?: boolean;
  isContinuation: boolean;
  message: OutgoingDirectMessage;
  onDiscard(): void;
  onRetry(): void;
}

/** A message the member just wrote, on its way to the other member, or one that did not get there. */
const OutgoingMessage: SFC<OutgoingMessageProps> = ({
  author,
  className,
  hasReceipt = false,
  isContinuation,
  message,
  onDiscard,
  onRetry,
}) => {
  const {transfer} = message;
  const isPending = !message.error;

  const renderStatus = () => {
    if (isPending) return <span role="status">Sending…</span>;

    return (
      <>
        <S.Failed role="alert">
          {transfer ? '' : 'Not sent. '}
          {message.error}
        </S.Failed>
        <S.StatusButton onClick={onRetry} type="button">
          Try again
        </S.StatusButton>
        <S.StatusButton onClick={onDiscard} type="button">
          Discard
        </S.StatusButton>
      </>
    );
  };

  return (
    <Feed.Container $isContinuation={isContinuation} $isHighlighted={false} className={className}>
      <Byline author={author} createdDate={message.createdDate} isContinuation={isContinuation} />
      {transfer ? (
        <S.Transfer $isPending={isPending}>
          <Coins aria-hidden size={18} />
          {transfer.amount.toLocaleString()} {transfer.currency.ticker}
        </S.Transfer>
      ) : null}
      {message.content ? (
        <S.Content $isPending={isPending}>
          <Linkify>{message.content}</Linkify>
        </S.Content>
      ) : null}
      {message.images?.length ? (
        <S.Pending $isPending={isPending}>
          <PostImages images={message.images} />
        </S.Pending>
      ) : null}
      {/* Where the receipt of the message that arrived will be, so nothing moves when it does */}
      <Feed.Footer>
        <S.Status $isQuiet={isPending && !hasReceipt}>{renderStatus()}</S.Status>
      </Feed.Footer>
    </Feed.Container>
  );
};

export default OutgoingMessage;
