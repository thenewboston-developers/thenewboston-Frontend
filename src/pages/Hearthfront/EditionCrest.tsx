import {useId} from 'react';

import {editionName} from './campaign';

export default function EditionCrest({
  editionId = 'hearthlands',
  earned = true,
  size = 72,
}: {
  editionId?: string;
  earned?: boolean;
  size?: number;
}) {
  const id = useId().replaceAll(':', '');
  return (
    <svg
      className={`edition-crest crest-${editionId} ${earned ? 'is-earned' : 'is-unearned'}`}
      width={size}
      height={size * 1.12}
      viewBox="0 0 100 112"
      role="img"
      aria-label={`${editionName(editionId)} Crest${earned ? '' : ' · not yet earned'}`}
    >
      <defs>
        <linearGradient id={`metal-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#f5e8b4" />
          <stop offset=".37" stopColor="#c3994f" />
          <stop offset=".57" stopColor="#ffedb8" />
          <stop offset="1" stopColor="#907035" />
        </linearGradient>
        <linearGradient id={`enamel-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="var(--crest-light, #426e4b)" />
          <stop offset="1" stopColor="var(--crest-dark, #152f29)" />
        </linearGradient>
      </defs>
      <path d="M50 3 92 20v33c0 25-18 43-42 56C26 96 8 78 8 53V20Z" fill={`url(#metal-${id})`} />
      <path d="M50 10 85 24v29c0 21-15 37-35 49C30 90 15 74 15 53V24Z" fill={`url(#enamel-${id})`} stroke="#765b32" />
      <path
        d="M50 16 79 28v25c0 17-12 31-29 42C33 84 21 70 21 53V28Z"
        fill="none"
        stroke="#ebd497"
        strokeWidth=".7"
        opacity=".6"
      />
      <g fill="none" stroke={`url(#metal-${id})`} strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
        {editionId === 'oddwick' ? (
          <>
            <path d="M29 56c-3-17 11-29 23-22 13-8 26 6 21 22-4 14-31 25-44 0Z" />
            <path d="M40 48v3m20-3v3M41 62q10 8 19-1M47 34q1-10 10-11" />
            <path d="M24 72 18 79m60-7 5 7" />
          </>
        ) : editionId === 'starfall' ? (
          <>
            <path d="M31 48c-1-25 41-25 39 0-1 16-13 29-20 33-7-4-19-17-19-33Z" />
            <path d="M38 49q8 1 8 10-8-1-8-10Zm24 0q-8 1-8 10 8-1 8-10Z" fill={`url(#metal-${id})`} />
            <path d="M46 70h8M24 34h-7m3-3v6m58 19h-7m3-3v6" />
          </>
        ) : editionId === 'neon-nexus' ? (
          <>
            <rect x="30" y="36" width="40" height="39" rx="8" />
            <path d="M50 36v-9m-24 21h-5v14h5m48-14h5v14h-5M39 49v5m22-5v5M40 65h20M42 75v8m16-8v8" />
            <circle cx="50" cy="25" r="3" />
          </>
        ) : (
          <>
            <path d="M29 73V47h10v8h7V35h9v20h7v-8h10v26Z" />
            <path d="M46 73V63a5 5 0 0 1 10 0v10M32 37q10-1 11-10M66 35q-9-1-10-9" />
          </>
        )}
      </g>
      <path d="m50 18 3 4-3 4-3-4Zm0 70 3 4-3 4-3-4Z" fill="#e6ce91" />
    </svg>
  );
}
