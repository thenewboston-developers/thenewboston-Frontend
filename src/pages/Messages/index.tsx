import {useEffect, useState} from 'react';
import {useSelector} from 'react-redux';
import {useMatch, useNavigate} from 'react-router-dom';
import {MessagesSquare, SquarePen} from 'lucide-react';

import {PATH_MESSAGES} from 'constants/paths';
import {getSelf} from 'selectors/state';
import {SFC} from 'types';
import {analyticsTarget} from 'utils/analyticsAttributes';

import Inbox from './Inbox';
import * as S from './Styles';
import Thread from './Thread';

/**
 * The member's private conversations: the list of them, and next to it the one that is open. A phone shows one of
 * the two at a time.
 */
const Messages: SFC = ({className}) => {
  const [isComposing, setIsComposing] = useState(false);
  const match = useMatch(`${PATH_MESSAGES}/:userId`);
  const navigate = useNavigate();
  const self = useSelector(getSelf);
  const param = match?.params.userId ?? '';
  const userId = /^\d{1,15}$/.test(param) ? Number(param) : null;
  // A conversation is with another member
  const isValid = !param || (!!userId && userId !== self.id);
  const openUserId = isValid ? userId : null;

  useEffect(() => {
    if (!isValid) navigate(PATH_MESSAGES, {replace: true});
  }, [isValid, navigate]);

  const renderPlaceholder = () => (
    <S.Placeholder>
      <S.PlaceholderIcon>
        <MessagesSquare aria-hidden size={28} />
      </S.PlaceholderIcon>
      <S.PlaceholderTitle>Your messages</S.PlaceholderTitle>
      <S.PlaceholderText>Pick a conversation, or write to a member for the first time.</S.PlaceholderText>
      <S.PlaceholderButton {...analyticsTarget('new_message')} onClick={() => setIsComposing(true)} type="button">
        <SquarePen aria-hidden size={16} />
        New message
      </S.PlaceholderButton>
    </S.Placeholder>
  );

  return (
    <S.Container className={className}>
      <S.InboxPane $isHidden={!!openUserId}>
        <Inbox activeUserId={openUserId} isComposing={isComposing} onCompose={setIsComposing} />
      </S.InboxPane>
      <S.ThreadPane $isHidden={!openUserId}>
        {openUserId ? <Thread key={openUserId} userId={openUserId} /> : renderPlaceholder()}
      </S.ThreadPane>
    </S.Container>
  );
};

export default Messages;
