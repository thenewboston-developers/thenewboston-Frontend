import {Coins} from 'lucide-react';

import {SFC} from 'types';
import {OutgoingDirectMessage} from 'types/directMessages';

import * as S from '../Message/Styles';

export interface OutgoingMessageProps {
  isContinuation: boolean;
  message: OutgoingDirectMessage;
  onDiscard(): void;
  onRetry(): void;
}

/** A message the member just wrote, on its way to the other member, or one that did not get there. */
const OutgoingMessage: SFC<OutgoingMessageProps> = ({className, isContinuation, message, onDiscard, onRetry}) => {
  const {transfer} = message;

  // The line under the message is there from the start, so nothing moves when sending fails
  const renderMeta = () => {
    if (!message.error) return 'Sending…';

    return (
      <>
        <S.Failed role="alert">
          {transfer ? '' : 'Not sent. '}
          {message.error}
        </S.Failed>
        <S.MetaButton onClick={onRetry} type="button">
          Try again
        </S.MetaButton>
        <S.MetaButton onClick={onDiscard} type="button">
          Discard
        </S.MetaButton>
      </>
    );
  };

  return (
    <S.Container $isContinuation={isContinuation} className={className}>
      <S.Line $isOwn>
        <S.Bubble $isOwn $isPending={!message.error} data-private={!!transfer || undefined}>
          {transfer ? (
            <S.Transfer>
              <Coins aria-hidden size={20} />
              {transfer.amount.toLocaleString()} {transfer.currency.ticker}
            </S.Transfer>
          ) : null}
          {message.content}
        </S.Bubble>
      </S.Line>
      <S.Meta $isOwn>{renderMeta()}</S.Meta>
    </S.Container>
  );
};

export default OutgoingMessage;
