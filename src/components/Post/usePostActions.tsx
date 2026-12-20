import {useState} from 'react';
import {shallowEqual, useDispatch, useSelector} from 'react-redux';
import {useLocation, useNavigate} from 'react-router-dom';

import {PATH_HOME} from 'constants/paths';
import {deletePost, likePost, unlikePost} from 'dispatchers/posts';
import {ToastType} from 'enums';
import {useRequireAuthentication, useToggle} from 'hooks';
import ConfirmationModal from 'modals/ConfirmationModal';
import PostLikesModal from 'modals/PostLikesModal';
import PostModal from 'modals/PostModal';
import {getCommentsOfPost, getSelf} from 'selectors/state';
import {AppDispatch, Post as TPost, RootState} from 'types';
import {displayErrorToast, displayToast} from 'utils/toasts';

const LIKE_ANIMATION_MS = 600;

/**
 * What can be done with a post, wherever it is shown. `modals` has to be rendered next to the post.
 */
const usePostActions = (post: TPost) => {
  const [animateLike, setAnimateLike] = useState(false);
  const [deleteModalIsOpen, toggleDeleteModal] = useToggle(false);
  const [likesModalIsOpen, toggleLikesModal] = useToggle(false);
  const [postModalIsOpen, togglePostModal] = useToggle(false);
  const {id, is_liked, like_count, owner} = post;
  const comments = useSelector((state: RootState) => getCommentsOfPost(state, id), shallowEqual);
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const {pathname} = useLocation();
  const requireAuthentication = useRequireAuthentication();
  const self = useSelector(getSelf);
  const isOwner = owner.id === self.id;
  const postPath = `/posts/${id}`;

  const copy = async (text: string, name: string) => {
    try {
      await navigator.clipboard.writeText(text);
      displayToast(`${name} copied.`, ToastType.SUCCESS);
    } catch (error) {
      displayErrorToast(`Error copying ${name.toLowerCase()}`);
    }
  };

  const handleDelete = async () => {
    toggleDeleteModal(false);
    try {
      await dispatch(deletePost(id));
      displayToast('Post deleted!', ToastType.SUCCESS);
    } catch (error) {
      displayErrorToast('Error deleting post');
    }
  };

  const handleLikeClick = async () => {
    if (!requireAuthentication('like this post')) return;

    try {
      if (is_liked) {
        await dispatch(unlikePost(id));
      } else {
        // Trigger animation only when liking
        setAnimateLike(true);
        setTimeout(() => setAnimateLike(false), LIKE_ANIMATION_MS);
        await dispatch(likePost(id));
      }
    } catch (error) {
      displayErrorToast('Error updating like status');
    }
  };

  const menuOptions = [
    {label: 'Go to post', onClick: () => navigate(postPath, {state: {fromFeed: pathname === PATH_HOME}})},
    ...(post.content.trim() ? [{label: 'Copy text', onClick: () => copy(post.content, 'Text')}] : []),
    {label: 'Copy link', onClick: () => copy(`${window.location.origin}${postPath}`, 'Link')},
    {label: 'Copy as JSON', onClick: () => copy(JSON.stringify({...post, comments}, null, 2), 'Post JSON')},
    ...(isOwner
      ? [
          {label: 'Edit', onClick: togglePostModal},
          {label: 'Delete', onClick: toggleDeleteModal},
        ]
      : []),
  ];

  const modals = (
    <>
      {deleteModalIsOpen ? (
        <ConfirmationModal
          close={toggleDeleteModal}
          confirmText="Delete"
          header="Delete post"
          message={
            comments.length
              ? 'This deletes the post and its comments for everyone. It cannot be undone.'
              : 'This deletes the post for everyone. It cannot be undone.'
          }
          onConfirm={handleDelete}
        />
      ) : null}
      {likesModalIsOpen ? (
        <PostLikesModal
          close={toggleLikesModal}
          likeCount={like_count}
          onLike={is_liked ? undefined : handleLikeClick}
          postId={id}
        />
      ) : null}
      {postModalIsOpen ? <PostModal close={togglePostModal} post={post} /> : null}
    </>
  );

  return {animateLike, comments, handleLikeClick, isOwner, menuOptions, modals, postPath, self, toggleLikesModal};
};

export default usePostActions;
