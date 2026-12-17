import DefaultAvatar from 'assets/default-avatar.svg';
import {SFC} from 'types';

import * as S from './Styles';

export interface AvatarProps {
  fallbackName?: string;
  loading?: 'eager' | 'lazy';
  src: string | null;
  size?: string;
}

const Avatar: SFC<AvatarProps> = ({className, fallbackName, loading, src, size = '36px'}) => {
  const hue = Array.from(fallbackName || '').reduce((value, letter) => (value * 31 + letter.charCodeAt(0)) % 360, 0);
  return (
    <S.Container className={className}>
      {!src && fallbackName ? (
        <S.Initial $hue={hue} $size={size} aria-hidden data-initial={fallbackName[0].toUpperCase()} />
      ) : (
        <S.Img $size={size} alt="avatar" loading={loading} src={src || DefaultAvatar} />
      )}
    </S.Container>
  );
};

export default Avatar;
