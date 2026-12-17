import {useDispatch, useSelector} from 'react-redux';

import Avatar from 'components/Avatar';
import Linkify from 'components/Linkify';
import {sendPost} from 'dispatchers/posts';
import {getSelf} from 'selectors/state';
import {unsetOutgoingPost} from 'store/outgoingPosts';
import {AppDispatch, OutgoingPost} from 'types';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';

import {AvatarLink, Container, Heading, Username} from '../Message/Styles';

import * as S from './Styles';

interface OutgoingMessageProps {
  isContinuation: boolean;
  post: OutgoingPost;
}

const OutgoingMessage = ({isContinuation, post}: OutgoingMessageProps) => {
  const {content, error, key} = post;
  const dispatch = useDispatch<AppDispatch>();
  const self = useSelector(getSelf);
  const profilePath = `/profile/${self.id}`;

  return (
    <Container {...analyticsArea('outgoing_post')} $isContinuation={isContinuation} $isHighlighted={false}>
      {!isContinuation && (
        <>
          <AvatarLink aria-hidden tabIndex={-1} to={profilePath}>
            <Avatar fallbackName={self.username ?? undefined} size="40px" src={self.avatar} />
          </AvatarLink>
          <Heading>
            <Username to={profilePath}>{self.username}</Username>
          </Heading>
        </>
      )}
      <S.Content $isSending={!error}>
        <Linkify>{content.trim()}</Linkify>
      </S.Content>
      {error ? (
        <S.Failure role="alert">
          Not sent. {error}
          <S.Action {...analyticsTarget('retry')} onClick={() => dispatch(sendPost(content, key))} type="button">
            Try again
          </S.Action>
          <S.Action {...analyticsTarget('discard')} onClick={() => dispatch(unsetOutgoingPost(key))} type="button">
            Discard
          </S.Action>
        </S.Failure>
      ) : (
        <S.Announcement role="status">Sending post</S.Announcement>
      )}
    </Container>
  );
};

export default OutgoingMessage;
