import {UserReadSerializer} from 'types';

/**
 * The picture for an avatar shown at a small size: the thumbnail, or the uploaded avatar where there is none (yet).
 */
export const getSmallAvatar = ({avatar, avatar_thumbnail}: Pick<UserReadSerializer, 'avatar' | 'avatar_thumbnail'>) =>
  avatar_thumbnail || avatar;
