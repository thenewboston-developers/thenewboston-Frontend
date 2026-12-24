import {type CSSProperties, useState} from 'react';

import './community.css';

export interface PlayerAvatarProps {
  username: string;
  src?: string | null;
  size?: number;
  className?: string;
}

export default function PlayerAvatar({username, src, size = 42, className = ''}: PlayerAvatarProps) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const initials = Array.from(username.trim()).slice(0, 2).join('').toUpperCase() || '?';
  return (
    <span
      className={`player-avatar ${className}`}
      style={{'--avatar-size': `${size}px`} as CSSProperties}
      role={src && failedSource !== src ? undefined : 'img'}
      aria-label={src && failedSource !== src ? undefined : `${username}'s avatar`}
    >
      {src && failedSource !== src ? (
        <img src={src} alt={`${username}'s avatar`} loading="lazy" onError={() => setFailedSource(src)} />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </span>
  );
}
