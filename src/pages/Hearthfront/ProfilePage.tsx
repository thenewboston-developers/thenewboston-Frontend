import {type FormEvent, type KeyboardEvent, useEffect, useId, useRef, useState} from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crown,
  History,
  ImagePlus,
  Layers3,
  LoaderCircle,
  RefreshCw,
  Scale,
  Send,
  Shield,
  ShieldX,
  Swords,
  Trash2,
  TrendingUp,
  Trophy,
  Upload,
} from 'lucide-react';

import {api, type CardData, type Me} from './api';
import AsyncButton from './AsyncButton';
import {CoinEarningPrompt} from './CoinEarningPanel';
import {CoinIcon as Coins} from './CoinIcon';
import {
  communityDate,
  communityError,
  communityNumber,
  type CommunityPage,
  communityWinRate,
  type PlayerSummary,
  type PublicBattle,
  type PublicProfile,
  type PublicTransfer,
} from './community';
import EditionCrest from './EditionCrest';
import PlayerAvatar from './PlayerAvatar';
import ProfileCards from './ProfileCards';
import {worldImageSources} from './worldImageSources';

import './community.css';

interface ProfilePageProps {
  username: string;
  me: Me | null;
  onProfile: (username: string) => void;
  onSendCoins: (player: PlayerSummary) => void;
  onUpdated: () => Promise<void>;
  onRenameFort: (name: string) => Promise<void>;
  onCard: (card: CardData) => void;
  onGrowCollection?: () => void;
  onEarnCoins?: () => void;
  winReward?: number;
}

type ImageKind = 'avatar' | 'fort-image';
const profileViews = [
  {id: 'deck', label: 'Battle Deck', Icon: Shield},
  {id: 'collection', label: 'Collection', Icon: Layers3},
  {id: 'battles', label: 'Past Battles', Icon: History},
  {id: 'transfers', label: 'Coin Transfers', Icon: Coins},
] as const;
type ProfileView = (typeof profileViews)[number]['id'];

function ImageUploadControl({
  kind,
  src,
  username,
  disabled,
  uploading,
  onUpload,
  onRemove,
}: {
  kind: ImageKind;
  src: string | null;
  username: string;
  disabled: boolean;
  uploading: boolean;
  onUpload: (file: File, kind: ImageKind) => void;
  onRemove: (kind: ImageKind) => Promise<void>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [removing, setRemoving] = useState(false);
  const title = kind === 'avatar' ? 'Keeper avatar' : 'Fort artwork';
  return (
    <div className="profile-image-editor">
      <div className="profile-image-preview" aria-hidden="true">
        {kind === 'avatar' ? (
          <PlayerAvatar username={username} src={src} size={48} />
        ) : src ? (
          <img src={src} alt="" />
        ) : (
          <ImagePlus size={26} strokeWidth={1.4} />
        )}
      </div>
      <div className="profile-image-actions">
        <h4>{title}</h4>
        <p>{kind === 'avatar' ? 'A square portrait for your profile.' : 'Your keep, your own landscape.'}</p>
        <div>
          <AsyncButton
            type="button"
            className="text-button"
            disabled={disabled}
            onClick={() => input.current?.click()}
            loading={uploading && !removing}
            loadingLabel="Saving…"
          >
            <Upload size={13} />
            {src ? 'Replace' : 'Upload'}
          </AsyncButton>
          {src && (
            <AsyncButton
              type="button"
              className="text-button profile-remove-image"
              disabled={disabled}
              onClick={async () => {
                setRemoving(true);
                try {
                  await onRemove(kind);
                } finally {
                  setRemoving(false);
                }
              }}
              loadingLabel="Removing…"
              aria-label={`Remove ${title.toLowerCase()}`}
            >
              <Trash2 size={13} />
              Remove
            </AsyncButton>
          )}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="community-hidden-input"
        aria-label={`Upload ${title.toLowerCase()}`}
        tabIndex={-1}
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) onUpload(file, kind);
        }}
      />
    </div>
  );
}

function HistoryPagination({
  data,
  loading,
  title,
  onPage,
}: {
  data: {count: number; page: number; pages: number} | null;
  loading: boolean;
  title: string;
  onPage: (page: number) => void;
}) {
  if (!data || data.count === 0) return null;
  return (
    <nav className="community-pagination" aria-label={`${title} pages`}>
      <p aria-live="polite">
        Page {data.page} of {Math.max(1, data.pages)} <span>· {communityNumber(data.count)} total</span>
      </p>
      <div>
        <button
          aria-label={`Previous ${title.toLowerCase()} page`}
          disabled={loading || data.page <= 1}
          onClick={() => onPage(data.page - 1)}
        >
          <ChevronLeft size={16} />
          <span>Previous</span>
        </button>
        <button
          aria-label={`Next ${title.toLowerCase()} page`}
          disabled={loading || data.page >= data.pages}
          onClick={() => onPage(data.page + 1)}
        >
          <span>Next</span>
          <ChevronRight size={16} />
        </button>
      </div>
    </nav>
  );
}

function PublicBattleHistory({username}: {username: string}) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<CommunityPage<PublicBattle> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let live = true;
    setLoading(true);
    setError('');
    api<CommunityPage<PublicBattle>>(`profiles/${encodeURIComponent(username)}/battles?page=${page}`)
      .then((result) => {
        if (live) setData(result);
      })
      .catch((reason) => {
        if (live) setError(communityError(reason));
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [username, page, retry]);
  const results = {win: 'Victory', loss: 'Defeat', draw: 'Draw'};
  return (
    <section className="community-panel profile-battles" aria-label="Past battles" aria-busy={loading}>
      <div className="community-panel-heading">
        <div>
          <span className="eyebrow">A KEEPER'S RECORD</span>
          <h2>Past battles</h2>
        </div>
        {loading ? (
          <LoaderCircle className="community-spinner" size={18} aria-label="Loading battles" />
        ) : (
          <Swords size={21} strokeWidth={1.4} />
        )}
      </div>
      {error ? (
        <div className="community-request-error" role="alert">
          <p>{error}</p>
          <button className="text-button" onClick={() => setRetry((value) => value + 1)}>
            <RefreshCw size={14} />
            Try again
          </button>
        </div>
      ) : !data ? (
        <div className="community-empty" role="status">
          Fetching the battle record…
        </div>
      ) : data.results.length === 0 ? (
        <div className="community-empty">
          <Shield size={27} strokeWidth={1.4} />
          <h3>A quiet keep, for now.</h3>
          <p>Completed battles will be recorded here.</p>
        </div>
      ) : (
        <ul className="profile-battle-list">
          {data.results.map((battle) => (
            <li key={battle.id} className={`battle-${battle.result}`}>
              <a
                className="profile-battle-link"
                href={`#battles/${battle.id}`}
                aria-label={`Review ${username}'s ${results[battle.result].toLowerCase()} against ${battle.opponent}, ${communityDate(battle.finished_at || battle.created_at, true)}`}
              >
                <span className={`profile-battle-result result-${battle.result}`}>
                  {battle.result === 'win' ? (
                    <Trophy size={16} aria-hidden="true" />
                  ) : battle.result === 'loss' ? (
                    <ShieldX size={16} aria-hidden="true" />
                  ) : (
                    <Scale size={16} aria-hidden="true" />
                  )}
                  {results[battle.result]}
                </span>
                <div className="profile-battle-opponent">
                  <strong>{battle.opponent}</strong>
                  <span>
                    Round {battle.round} · Review battle <ChevronRight size={12} aria-hidden="true" />
                  </span>
                </div>
                <time dateTime={battle.finished_at || battle.created_at}>
                  {communityDate(battle.finished_at || battle.created_at)}
                </time>
              </a>
            </li>
          ))}
        </ul>
      )}
      <HistoryPagination data={data} loading={loading} title="Battle history" onPage={setPage} />
    </section>
  );
}

function PublicTransferHistory({username, onProfile}: {username: string; onProfile: (username: string) => void}) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<CommunityPage<PublicTransfer> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let live = true;
    setLoading(true);
    setError('');
    api<CommunityPage<PublicTransfer>>(`profiles/${encodeURIComponent(username)}/transfers?page=${page}`)
      .then((result) => {
        if (live) setData(result);
      })
      .catch((reason) => {
        if (live) setError(communityError(reason));
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [username, page, retry]);
  return (
    <section className="community-panel profile-transfers" aria-label="Public coin transfers" aria-busy={loading}>
      <div className="community-panel-heading">
        <div>
          <span className="eyebrow">ON THE CORE LEDGER</span>
          <h2>Coin transfers</h2>
          <p>Public transfers to and from this keeper's account.</p>
        </div>
        {loading ? (
          <LoaderCircle className="community-spinner" size={18} aria-label="Loading transfers" />
        ) : (
          <Coins size={22} strokeWidth={1.4} />
        )}
      </div>
      {error ? (
        <div className="community-request-error" role="alert">
          <p>{error}</p>
          <button className="text-button" onClick={() => setRetry((value) => value + 1)}>
            <RefreshCw size={14} />
            Try again
          </button>
        </div>
      ) : !data ? (
        <div className="community-empty" role="status">
          Reading the public ledger…
        </div>
      ) : data.results.length === 0 ? (
        <div className="community-empty">
          <Coins size={27} strokeWidth={1.4} />
          <h3>No transfers yet.</h3>
          <p>Sent and received coins will appear here.</p>
        </div>
      ) : (
        <ul className="profile-transfer-list">
          {data.results.map((transfer) => {
            const incoming = transfer.direction === 'received';
            const {counterparty} = transfer;
            return (
              <li key={`${transfer.id}-${transfer.direction}`}>
                <span
                  className={`profile-transfer-direction ${incoming ? 'is-received' : 'is-sent'}`}
                  aria-label={incoming ? 'Received' : 'Sent'}
                >
                  {incoming ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                </span>
                <div className="profile-transfer-person">
                  <span>{incoming ? 'From' : 'To'}</span>
                  {counterparty.username ? (
                    <button className="profile-counterparty" onClick={() => onProfile(counterparty.username!)}>
                      <PlayerAvatar username={counterparty.username} src={counterparty.avatar_url} size={23} />
                      <strong>{counterparty.username}</strong>
                    </button>
                  ) : (
                    <span className="profile-external-account" title={counterparty.account_number}>
                      <strong>Hearthfront wallet</strong>
                      <code>{counterparty.account_number}</code>
                    </span>
                  )}
                  <time dateTime={transfer.created_at || undefined}>{communityDate(transfer.created_at, true)}</time>
                </div>
                <div className={`profile-transfer-amount ${incoming ? 'is-received' : 'is-sent'}`}>
                  <strong>
                    {incoming ? '+' : '−'}
                    {communityNumber(transfer.amount)} <Coins size={12} aria-label="coins" />
                  </strong>
                  <span>
                    {incoming ? 'Received' : transfer.fee ? `+ ${communityNumber(transfer.fee)} fee` : 'Sent'}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <HistoryPagination data={data} loading={loading} title="Transfer history" onPage={setPage} />
    </section>
  );
}

export default function ProfilePage({
  username,
  me,
  onProfile,
  onSendCoins,
  onUpdated,
  onRenameFort,
  onCard,
  onGrowCollection,
  onEarnCoins,
  winReward,
}: ProfilePageProps) {
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [profileView, setProfileView] = useState<ProfileView>('deck');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [fortName, setFortName] = useState('');
  const [mutation, setMutation] = useState<ImageKind | 'fort-name' | null>(null);
  const [editError, setEditError] = useState('');
  const [success, setSuccess] = useState('');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');
  const [failedBanner, setFailedBanner] = useState<string | null>(null);
  const [useOriginalBanner, setUseOriginalBanner] = useState(false);
  const nameId = useId();
  const hintId = useId();
  const profileTabId = useId();
  const profileTabs = useRef<(HTMLButtonElement | null)[]>([]);
  const customization = useRef<HTMLElement>(null);
  const loadedFortName = useRef<{username: string; name: string} | null>(null);
  const currentUsername = useRef(username);
  currentUsername.current = username;
  const ownProfile = me?.user.username === username;

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError('');
    api<PublicProfile>(`profiles/${encodeURIComponent(username)}`)
      .then((result) => {
        if (live) {
          setProfile(result);
          const previousName = loadedFortName.current;
          // Image refreshes should preserve a name the keeper is still editing.
          setFortName((current) =>
            previousName?.username !== username || current === previousName.name ? result.fort_name : current,
          );
          loadedFortName.current = {username, name: result.fort_name};
        }
      })
      .catch((reason) => {
        if (live) setError(communityError(reason));
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [username, revision]);

  useEffect(() => {
    setProfile(null);
    setProfileView('deck');
    setMutation(null);
    setEditError('');
    setSuccess('');
    setCopied(false);
    setCopyError('');
  }, [username]);

  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 2500);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  function selectProfileTab(index: number, focus = false) {
    setProfileView(profileViews[index].id);
    const tab = profileTabs.current[index];
    if (focus) tab?.focus({preventScroll: true});
    tab?.scrollIntoView({block: 'nearest', inline: 'nearest'});
  }

  function handleProfileTabKeys(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    if (event.key === 'ArrowRight') next = (index + 1) % profileViews.length;
    else if (event.key === 'ArrowLeft') next = (index + profileViews.length - 1) % profileViews.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = profileViews.length - 1;
    else return;
    event.preventDefault();
    selectProfileTab(next, true);
  }

  async function saveImage(file: File | null, kind: ImageKind) {
    if (mutation || !ownProfile) return;
    setEditError('');
    setSuccess('');
    if (file && file.size > 5 * 1024 * 1024) {
      setEditError('Choose an image smaller than 5 MB.');
      return;
    }
    if (file && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setEditError('Choose a JPEG, PNG, or WebP image.');
      return;
    }
    setMutation(kind);
    const targetUsername = username;
    try {
      const form = new FormData();
      if (file) form.append('file', file);
      await api(`me/${kind}`, file ? 'POST' : 'DELETE', file ? form : undefined);
      await onUpdated();
      if (currentUsername.current === targetUsername) {
        setRevision((value) => value + 1);
        setSuccess(`${kind === 'avatar' ? 'Avatar' : 'Fort artwork'} ${file ? 'updated' : 'removed'}.`);
      }
    } catch (reason) {
      if (currentUsername.current === targetUsername) setEditError(communityError(reason));
    } finally {
      if (currentUsername.current === targetUsername) setMutation(null);
    }
  }

  async function saveFortName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutation || !ownProfile) return;
    const trimmedName = fortName.trim();
    setEditError('');
    setSuccess('');
    if (!trimmedName || Array.from(trimmedName).length > 40) {
      setEditError('Give your fort a name between 1 and 40 characters.');
      return;
    }
    setMutation('fort-name');
    const targetUsername = username;
    try {
      await onRenameFort(trimmedName);
      if (currentUsername.current === targetUsername) {
        setFortName(trimmedName);
        setRevision((value) => value + 1);
        setSuccess('Fort renamed.');
      }
    } catch (reason) {
      if (currentUsername.current === targetUsername) setEditError(communityError(reason));
    } finally {
      if (currentUsername.current === targetUsername) setMutation(null);
    }
  }

  async function copyAccount() {
    if (!profile) return;
    setCopyError('');
    try {
      await navigator.clipboard.writeText(profile.account_number);
      setCopied(true);
    } catch {
      setCopyError('Copy was unavailable. Select the account number to copy it.');
    }
  }

  if (error)
    return (
      <div className="community-page community-panel community-page-error" role="alert">
        <Shield size={34} />
        <h1>This fort could not be reached.</h1>
        <p>{error}</p>
        <button className="button secondary" onClick={() => setRevision((value) => value + 1)}>
          <RefreshCw size={15} />
          Try again
        </button>
      </div>
    );
  if (!profile || profile.username !== username)
    return (
      <div className="community-page community-profile-loading" role="status">
        <LoaderCircle className="community-spinner" size={26} />
        <p>Finding {username}'s fort…</p>
      </div>
    );
  const customBanner =
    profile.fort_image_url && failedBanner !== profile.fort_image_url ? profile.fort_image_url : null;
  const bannerSources = worldImageSources('player-fort.png');

  return (
    <div className="community-page profile-page" aria-busy={loading}>
      <section className="profile-banner" aria-label={`${profile.username}'s fort`}>
        <picture>
          {!customBanner && !useOriginalBanner && (
            <source
              type="image/webp"
              srcSet={bannerSources.srcSet}
              sizes="(max-width: 740px) calc(100vw - 40px), (max-width: 1440px) 70vw, 1008px"
            />
          )}
          <img
            className="profile-banner-art"
            src={customBanner || bannerSources.original}
            width={bannerSources.width}
            height={bannerSources.height}
            alt=""
            decoding="async"
            onError={() => {
              if (customBanner) setFailedBanner(customBanner);
              else if (!useOriginalBanner) setUseOriginalBanner(true);
            }}
          />
        </picture>
        <div className="profile-banner-content">
          <div className="profile-identity">
            <PlayerAvatar username={profile.username} src={profile.avatar_url} size={72} />
            <div>
              <span className="eyebrow">{ownProfile ? 'YOUR PUBLIC PROFILE' : 'KEEPER OF THE REALM'}</span>
              <p className="profile-username">{profile.username}</p>
            </div>
          </div>
          <h1>{profile.fort_name}</h1>
          <p className="profile-joined">
            <CalendarDays size={13} />
            Keeper since {communityDate(profile.joined_at)}
          </p>
          <div className="profile-banner-actions">
            {!ownProfile && (
              <button className="button gold" onClick={() => onSendCoins(profile)}>
                <Send size={15} />
                {me ? 'Send coins' : 'Sign in to send coins'}
              </button>
            )}
            {ownProfile && (
              <button
                className="button secondary"
                onClick={() => {
                  customization.current?.scrollIntoView({block: 'start'});
                  customization.current?.focus({preventScroll: true});
                }}
              >
                <ImagePlus size={15} />
                Customize profile
              </button>
            )}
            <span className="profile-rank">
              <Crown size={15} />
              Rank #{communityNumber(profile.rank)}
            </span>
          </div>
        </div>
      </section>
      <section className="profile-stat-strip" aria-label="Battle statistics">
        <div className="profile-stat-battles">
          <span className="profile-stat-icon" aria-hidden="true">
            <Swords size={23} />
          </span>
          <strong>{communityNumber(profile.stats.battles)}</strong>
          <span>Battles</span>
        </div>
        <div className="profile-stat-wins">
          <span className="profile-stat-icon" aria-hidden="true">
            <Trophy size={23} />
          </span>
          <strong>{communityNumber(profile.stats.wins)}</strong>
          <span>Victories</span>
        </div>
        <div className="profile-stat-losses">
          <span className="profile-stat-icon" aria-hidden="true">
            <ShieldX size={23} />
          </span>
          <strong>{communityNumber(profile.stats.losses)}</strong>
          <span>Defeats</span>
        </div>
        <div className="profile-stat-draws">
          <span className="profile-stat-icon" aria-hidden="true">
            <Scale size={23} />
          </span>
          <strong>{communityNumber(profile.stats.draws)}</strong>
          <span>Draws</span>
        </div>
        <div className="profile-stat-rate">
          <span className="profile-stat-icon" aria-hidden="true">
            <TrendingUp size={23} />
          </span>
          <strong>{communityWinRate(profile.stats)}</strong>
          <span>Win Rate</span>
        </div>
      </section>
      <div className="profile-columns">
        <div className="profile-history-column">
          <div className="profile-main-tabs" role="tablist" aria-label="Profile sections">
            {profileViews.map(({id, label, Icon}, index) => (
              <button
                type="button"
                role="tab"
                key={id}
                ref={(node) => {
                  profileTabs.current[index] = node;
                }}
                id={`${profileTabId}-${id}-tab`}
                aria-controls={`${profileTabId}-panel`}
                aria-selected={profileView === id}
                tabIndex={profileView === id ? 0 : -1}
                onClick={() => selectProfileTab(index)}
                onKeyDown={(event) => handleProfileTabKeys(event, index)}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <div
            className="profile-main-panel"
            role="tabpanel"
            id={`${profileTabId}-panel`}
            aria-labelledby={`${profileTabId}-${profileView}-tab`}
            tabIndex={0}
          >
            {ownProfile && onGrowCollection && (profileView === 'deck' || profileView === 'collection') && (
              <section className="profile-grow-collection">
                <div>
                  <h2>More heroes. More ways to play.</h2>
                  <p>
                    Add cards through packs, the marketplace, and crafting. Your battle deck stays at 24 cards: swap
                    cards in to try a new strategy.
                  </p>
                </div>
                <button type="button" className="button primary" onClick={onGrowCollection}>
                  <Layers3 size={17} aria-hidden="true" /> Grow your collection
                </button>
              </section>
            )}
            {profileView === 'battles' ? (
              <PublicBattleHistory key={`battles-${username}`} username={username} />
            ) : profileView === 'transfers' ? (
              <PublicTransferHistory key={`transfers-${username}`} username={username} onProfile={onProfile} />
            ) : (
              <ProfileCards key={username} username={username} onCard={onCard} view={profileView} />
            )}
          </div>
        </div>
        <aside className="profile-sidebar">
          {!!profile.crests?.length && (
            <section className="community-panel chapter-profile-crests">
              <span className="eyebrow">A KEEPER’S JOURNEY</span>
              <h2>Earned crests</h2>
              <div>
                {profile.crests.map((crest) => (
                  <figure key={crest.edition_id}>
                    <EditionCrest editionId={crest.edition_id} size={45} />
                    <figcaption>{crest.name}</figcaption>
                  </figure>
                ))}
              </div>
            </section>
          )}
          <section className="community-panel profile-wallet">
            <div className="community-panel-heading">
              <div>
                <span className="eyebrow">THE TREASURY</span>
                <h2>Coin balance</h2>
              </div>
              <Coins size={21} />
            </div>
            <p className="profile-coin-balance">
              {communityNumber(profile.balance)}
              <span>coins</span>
            </p>
            {ownProfile && onEarnCoins && (
              <CoinEarningPrompt winReward={winReward ?? me?.settings.win_reward ?? 10} onEarnCoins={onEarnCoins} />
            )}
            <p className="profile-account-label">Public Account Number</p>
            <div className="profile-account-number">
              <code>{profile.account_number}</code>
              <button
                className="community-icon-button"
                onClick={copyAccount}
                aria-label={copied ? 'Account number copied' : 'Copy account number'}
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
            <p className="profile-copy-feedback" role="status">
              {copied ? 'Account number copied.' : copyError}
            </p>
          </section>
          {ownProfile && (
            <section
              id="profile-customization"
              className="community-panel profile-customization"
              ref={customization}
              tabIndex={-1}
              aria-label="Customize your profile"
            >
              <div className="community-panel-heading">
                <div>
                  <span className="eyebrow">MAKE IT YOURS</span>
                  <h2>Your identity</h2>
                  <p>These details appear on your public profile.</p>
                </div>
              </div>
              <div className="profile-editor-content">
                <ImageUploadControl
                  kind="avatar"
                  src={profile.avatar_url}
                  username={username}
                  disabled={mutation !== null}
                  uploading={mutation === 'avatar'}
                  onUpload={(file, kind) => void saveImage(file, kind)}
                  onRemove={(kind) => saveImage(null, kind)}
                />
                <ImageUploadControl
                  kind="fort-image"
                  src={profile.fort_image_url}
                  username={username}
                  disabled={mutation !== null}
                  uploading={mutation === 'fort-image'}
                  onUpload={(file, kind) => void saveImage(file, kind)}
                  onRemove={(kind) => saveImage(null, kind)}
                />
                <p className="profile-upload-hint">
                  JPEG, PNG, or WebP · up to 5 MB. Avatars are cropped to a square. Fort artwork keeps its proportions.
                </p>
                <form className="profile-name-form" onSubmit={saveFortName}>
                  <label htmlFor={nameId}>Fort name</label>
                  <input
                    id={nameId}
                    value={fortName}
                    onChange={(event) => setFortName(Array.from(event.target.value).slice(0, 40).join(''))}
                    disabled={mutation !== null}
                    required
                    autoComplete="off"
                    aria-describedby={hintId}
                  />
                  <p id={hintId}>Up to 40 characters. A name worth defending.</p>
                  <AsyncButton
                    className="button primary slim"
                    disabled={mutation !== null || fortName.trim() === profile.fort_name || !fortName.trim()}
                    type="submit"
                    loading={mutation === 'fort-name'}
                    loadingLabel="Saving…"
                  >
                    <Check size={14} /> Save name
                  </AsyncButton>
                </form>
                {editError && (
                  <p className="community-inline-message is-error" role="alert">
                    {editError}
                  </p>
                )}
                {success && (
                  <p className="community-inline-message is-success" role="status">
                    <Check size={14} />
                    {success}
                  </p>
                )}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
