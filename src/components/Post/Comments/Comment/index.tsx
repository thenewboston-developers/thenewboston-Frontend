import {useEffect, useRef, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {mdiDotsVertical} from '@mdi/js';

import Avatar from 'components/Avatar';
import ContentWithMentions from 'components/ContentWithMentions';
import DropdownMenu from 'components/DropdownMenu';
import SaveButton from 'components/SaveButton';
import {deleteComment} from 'dispatchers/comments';
import {ToastType} from 'enums';
import {useToggle} from 'hooks';
import CommentEditModal from 'modals/CommentEditModal';
import {getSelf} from 'selectors/state';
import {AppDispatch, Comment as TComment, SFC} from 'types';
import {getSmallAvatar} from 'utils/avatars';
import {shortDate} from 'utils/dates';
import {displayErrorToast, displayToast} from 'utils/toasts';

import * as S from './Styles';

export interface CommentProps {
  comment: TComment;
  isFirst: boolean;
  // The comment a notification points to: it is scrolled into view and stays highlighted
  isHighlighted?: boolean;
}

// Longest wait for images above the comment, which push it out of view when they finish loading after the scroll
const IMAGE_WAIT_MS = 1500;

const waitForImagesAbove = (element: HTMLElement) => {
  const pendingImages = Array.from(document.images).filter(
    (image) => !image.complete && element.compareDocumentPosition(image) === Node.DOCUMENT_POSITION_PRECEDING,
  );
  const imagesLoaded = pendingImages.map(
    (image) =>
      new Promise((resolve) => {
        image.addEventListener('error', resolve, {once: true});
        image.addEventListener('load', resolve, {once: true});
      }),
  );
  const timeout = new Promise((resolve) => {
    setTimeout(resolve, IMAGE_WAIT_MS);
  });

  return Promise.race([Promise.all(imagesLoaded), timeout]);
};

const Comment: SFC<CommentProps> = ({className, comment, isFirst = false, isHighlighted = false}) => {
  const [commentEditModalIsOpen, toggleCommentEditModal] = useToggle(false);
  const [hasScrolledIntoView, setHasScrolledIntoView] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const dispatch = useDispatch<AppDispatch>();
  const self = useSelector(getSelf);

  const {content, created_date, id, mentioned_users, owner, price_amount, price_currency} = comment;
  const profilePath = `/profile/${owner.id}`;

  useEffect(() => {
    const element = containerRef.current;
    if (!isHighlighted || !element) return undefined;

    let isCancelled = false;
    waitForImagesAbove(element).then(() => {
      if (isCancelled) return;

      element.scrollIntoView({behavior: 'smooth', block: 'center'});
      setHasScrolledIntoView(true);
    });

    return () => {
      isCancelled = true;
    };
  }, [isHighlighted]);

  const handleDelete = async () => {
    try {
      await dispatch(deleteComment(id));
      displayToast('Comment deleted!', ToastType.SUCCESS);
    } catch (error) {
      displayErrorToast('Error deleting comment');
    }
  };

  const menuOptions = [
    {
      label: 'Edit',
      onClick: toggleCommentEditModal,
    },
    {
      label: 'Delete',
      onClick: handleDelete,
    },
  ];

  const renderMetadata = () => {
    return (
      <S.Metadata>
        <S.Date>{shortDate(created_date, true)}</S.Date>
        {renderPriceMini()}
      </S.Metadata>
    );
  };

  const renderPriceMini = () => {
    if (!price_amount || !price_currency) return null;

    return (
      <>
        <S.Dot aria-hidden="true">·</S.Dot>
        <S.PriceMini currency={price_currency} price={price_amount} />
      </>
    );
  };

  return (
    <>
      <S.Container $isFirst={isFirst} className={className} ref={containerRef}>
        <S.AvatarLink aria-hidden="true" tabIndex={-1} to={profilePath}>
          <Avatar fallbackName={owner.username} size="32px" src={getSmallAvatar(owner)} />
        </S.AvatarLink>
        <S.Main>
          <S.BubbleRow>
            <S.Bubble $isHighlighted={isHighlighted} $showsRing={hasScrolledIntoView}>
              <S.Username to={profilePath}>{owner.username}</S.Username>
              <S.Content>
                <ContentWithMentions content={content} mentionedUsers={mentioned_users || []} />
              </S.Content>
            </S.Bubble>
            <S.Actions>
              <SaveButton kind="comment" size={16} targetId={id} />
              {self.id === owner.id && <DropdownMenu icon={mdiDotsVertical} options={menuOptions} />}
            </S.Actions>
          </S.BubbleRow>
          {renderMetadata()}
        </S.Main>
      </S.Container>
      {commentEditModalIsOpen ? <CommentEditModal close={toggleCommentEditModal} comment={comment} /> : null}
    </>
  );
};

export default Comment;
