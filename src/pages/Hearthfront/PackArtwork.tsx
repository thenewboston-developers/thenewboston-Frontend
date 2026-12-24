import {editionName} from './campaign';
import EditionCrest from './EditionCrest';

import './pack-experience.css';

export function PackCrest() {
  return (
    <svg viewBox="0 0 100 112" fill="none" aria-hidden="true">
      <path d="M50 5 88 19v34c0 23-16 40-38 53C28 93 12 76 12 53V19L50 5Z" stroke="currentColor" strokeWidth="1.3" />
      <path
        d="M50 12 81 24v29c0 19-13 34-31 46C32 87 19 72 19 53V24L50 12Z"
        stroke="currentColor"
        strokeWidth=".7"
        opacity=".5"
      />
      <path d="M28 70V43h10v8h7V32h10v19h7v-8h10v27H28Z" fill="currentColor" />
      <path d="M45 70V60a5 5 0 0 1 10 0v10" fill="#183b32" />
      <path d="m50 20 2 4-2 4-2-4 2-4ZM31 82l19 8 19-8" stroke="currentColor" />
    </svg>
  );
}

export default function PackArtwork({size, editionId = 'hearthlands'}: {size: number; editionId?: string}) {
  return (
    <>
      <div className="pack-sealed-shadow" />
      <div className="pack-sealed-wrapper">
        <span className="pack-foil-edge" />
        <span className="pack-brand">HEARTHFRONT</span>
        <span className="pack-set-number">{editionName(editionId).toUpperCase()} EDITION</span>
        <EditionCrest editionId={editionId} size={84} />
        <strong>{editionName(editionId)}</strong>
        <span className="pack-seal-rule" />
        <small>{size} CARDS · UNLIKELY HEROES</small>
        <span className="pack-foil-edge pack-foil-bottom" />
      </div>
    </>
  );
}
