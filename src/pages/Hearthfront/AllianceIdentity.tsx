import {type CSSProperties, useRef, useState} from 'react';
import {Flag, Shield, Trash2, Upload} from 'lucide-react';

import type {AllianceDetail, AllianceSummary} from './alliances';
import AsyncButton from './AsyncButton';
import PlayerAvatar from './PlayerAvatar';

export function AllianceEmblem({name, src, size = 64}: {name: string; src?: string | null; size?: number}) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  return (
    <span
      className={`alliance-emblem${src && failedSource !== src ? ' has-image' : ''}`}
      style={{'--emblem-size': `${size}px`} as CSSProperties}
    >
      {src && failedSource !== src ? (
        <img src={src} alt={`${name} emblem`} loading="lazy" onError={() => setFailedSource(src)} />
      ) : (
        <Shield size={size * 0.52} strokeWidth={1.4} aria-hidden="true" />
      )}
    </span>
  );
}

export function AllianceMemberPreview({alliance}: {alliance: AllianceSummary}) {
  const members = alliance.member_preview ?? [];
  return (
    <div className="alliance-company-preview">
      {members.length > 0 && (
        <div className="alliance-avatar-stack">
          {members.slice(0, 4).map((member) => (
            <PlayerAvatar key={member.player_id} username={member.username} src={member.avatar_url} size={32} />
          ))}
          {alliance.member_count > 4 && <span className="alliance-avatar-overflow">+{alliance.member_count - 4}</span>}
        </div>
      )}
      <span>
        <strong>{alliance.member_count}</strong> {alliance.member_count === 1 ? 'member' : 'members'}
      </span>
    </div>
  );
}

export function AllianceEmblemEditor({
  alliance,
  busy,
  saving,
  onSave,
}: {
  alliance: AllianceSummary;
  busy: boolean;
  saving: 'upload' | 'remove' | null;
  onSave: (file: File | null) => Promise<void>;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="alliance-emblem-editor">
      <AllianceEmblem name={alliance.name} src={alliance.emblem_url} />
      <div>
        <h3>Your alliance emblem</h3>
        <p>A shared symbol for your alliance, shown in the directory.</p>
        <div className="alliance-actions">
          <AsyncButton
            type="button"
            className="button secondary slim"
            disabled={busy}
            loading={saving === 'upload'}
            loadingLabel="Uploading…"
            onClick={() => input.current?.click()}
          >
            <Upload size={14} />
            {alliance.emblem_url ? 'Replace emblem' : 'Upload emblem'}
          </AsyncButton>
          {alliance.emblem_url && (
            <AsyncButton
              type="button"
              className="text-button"
              disabled={busy}
              loading={saving === 'remove'}
              loadingLabel="Removing…"
              onClick={() => onSave(null)}
            >
              <Trash2 size={14} /> Remove
            </AsyncButton>
          )}
        </div>
        <small>JPEG, PNG or WebP · up to 5 MB · cropped to a square</small>
      </div>
      <input
        ref={input}
        className="community-hidden-input"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="Upload alliance emblem"
        tabIndex={-1}
        disabled={busy}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void onSave(file);
        }}
      />
    </div>
  );
}

export function AllianceActivityLog({events}: {events: AllianceDetail['events']}) {
  return (
    <ol className="alliance-log">
      {events.map((event) => (
        <li key={event.id}>
          {event.actor ? (
            <PlayerAvatar username={event.actor} src={event.actor_avatar_url} size={32} />
          ) : (
            <span className="alliance-log-system" aria-label="Alliance activity">
              <Flag size={15} aria-hidden="true" />
            </span>
          )}
          <div>
            <p>{event.message}</p>
            <time dateTime={event.created_at}>{new Date(event.created_at).toLocaleString()}</time>
          </div>
        </li>
      ))}
    </ol>
  );
}
