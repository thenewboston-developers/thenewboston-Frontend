import {type SetStateAction, useCallback, useEffect, useRef, useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {
  AlertCircle,
  ArrowDown,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Compass,
  Copy,
  Crown,
  Hammer,
  Heart,
  Layers3,
  LockKeyhole,
  Menu,
  Package,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Swords,
  Trophy,
  UserRound,
  Users,
  Wallet,
  X,
  Zap,
} from 'lucide-react';

import {PATH_AUTHENTICATION} from 'constants/paths';
import {getAuthenticationPath} from 'utils/authentication';

import {loadAccountData, loadInitialSession} from './accountData';
import {createAccountRefreshGuard} from './accountRefresh';
import AlliancePage from './AlliancePage';
import {battleEndpoint} from './alliances';
import {api, CardData, Listing, Match, Me} from './api';
import {CharacterArt, FortArt} from './Art';
import AsyncButton from './AsyncButton';
import Battle from './Battle';
import BattleNotice from './BattleNotice';
import BattleReviewPage from './BattleReviewPage';
import {
  type Campaign,
  canOwnEdition,
  chapterRoute,
  chapterRouteEdition,
  type Edition,
  editionName,
  isCampaignComplete,
  keepBattleAction,
  recommendedChapter,
  recommendedStage,
} from './campaign';
import {CardDescription, CardLevelStats, GameCard} from './Card';
import ChaptersPage from './ChaptersPage';
import ClaimFortCTA from './ClaimFortCTA';
import CoinEarningPanel from './CoinEarningPanel';
import {CoinIcon as Coins} from './CoinIcon';
import type {PlayerSummary} from './community';
import CraftingPage from './CraftingPage';
import EditionCrest from './EditionCrest';
import FieldGuide from './FieldGuide';
import {battleAnalyticsProperties, cardAnalyticsProperties} from './gameplayAnalytics';
import GuestBattleDemo, {GuestBattlePreview} from './GuestBattleDemo';
import GuidedBattle from './GuidedBattle';
import {scrollGameToTop} from './host';
import LeaderboardPage from './LeaderboardPage';
import {MAX_LEVEL} from './levelProgress';
import {liveDataStore} from './liveDataStore';
import LoadingScreen from './LoadingScreen';
import Logo from './Logo';
import PackArtwork from './PackArtwork';
import PackExperience from './PackExperience';
import {createPackPurchaseGate} from './packOpening';
import PlayerAvatar from './PlayerAvatar';
import {type PracticeStatus, readPracticeStatus, savePracticeStatus} from './practiceProgress';
import {trackProductEvent} from './productAnalytics';
import ProfilePage from './ProfilePage';
import SendCoinsModal from './SendCoinsModal';
import {installSoundPolicy, playSound} from './sound';
import SoundToggle from './SoundToggle';

import './player-onboarding.css';
import './chapters.css';
import './toast.css';

type Tab =
  | 'chapters'
  | 'keep'
  | 'collection'
  | 'market'
  | 'wallet'
  | 'battle'
  | 'battles'
  | 'profile'
  | 'leaderboard'
  | 'alliance'
  | 'crafting'
  | 'war-battle'
  | 'practice'
  | 'guide';
function readRoute(): {tab: Tab; username: string} {
  const hash = window.location.hash.slice(1);
  if (hash === 'guide' || hash.startsWith('guide/')) return {tab: 'guide', username: hash.slice(6) || 'start'};
  if (hash.startsWith('war-battle/')) return {tab: 'war-battle', username: hash.slice(11)};
  if (hash.startsWith('battles/')) return {tab: 'battles', username: hash.slice(8)};
  const chapterEdition = chapterRouteEdition(hash);
  if (chapterEdition !== null) return {tab: 'chapters', username: chapterEdition};
  if (hash.startsWith('profile/')) {
    try {
      return {tab: 'profile', username: decodeURIComponent(hash.slice(8))};
    } catch {
      /* Fall back to the keep for malformed links. */
    }
  }
  return {
    tab: ([
      'collection',
      'market',
      'wallet',
      'battle',
      'leaderboard',
      'alliance',
      'crafting',
      'war-battle',
      'practice',
    ].includes(hash)
      ? hash
      : 'keep') as Tab,
    username: '',
  };
}
type ToastSeverity = 'error' | 'success';
interface ToastMessage {
  id: number;
  message: string;
  severity: ToastSeverity;
}
const count = (n: number) => new Intl.NumberFormat('en-US').format(n || 0);
export default function App() {
  const siteNavigate = useNavigate();
  const authPath = (mode: 'signup' | 'login') =>
    getAuthenticationPath(
      mode === 'signup' ? PATH_AUTHENTICATION.CREATE_ACCOUNT : PATH_AUTHENTICATION.SIGN_IN,
      `/hearthfront${window.location.hash}`,
    );
  useEffect(() => installSoundPolicy(), []);
  const serverDeck = useRef<string[]>([]);
  const refreshGuard = useRef(createAccountRefreshGuard());
  const initialSession = useRef<Promise<Me> | null>(null);
  const liveAccount = useRef<string | undefined>(undefined);
  const campaignRequest = useRef(0);
  const profileUpdate = useRef<{
    revision: number;
    profile: Pick<Me, 'fort_name' | 'avatar_url' | 'fort_image_url'> | null;
  }>({revision: 0, profile: null});
  const [history, setHistory] = useState<any[]>([]);
  const [me, setMe] = useState<Me | null>(null);
  const playerUsername = me?.user.username;
  const refreshAccount = useRef(refresh);
  refreshAccount.current = refresh;
  const [loading, setLoading] = useState(true);
  const [secondaryLoading, setSecondaryLoading] = useState(true);
  const [secondaryError, setSecondaryError] = useState('');
  const [tab, setTab] = useState<Tab>(() => readRoute().tab);
  const [profileUsername, setProfileUsername] = useState(() => readRoute().username);
  const [transferTo, setTransferTo] = useState<PlayerSummary | null | undefined>(undefined);
  const [profileRefreshKey, setProfileRefreshKey] = useState(0);
  const [cards, setCards] = useState<CardData[]>([]);
  const [deck, setDeck] = useState<string[]>([]);
  const [draft, setDraft] = useState<string[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [editions, setEditions] = useState<Edition[]>([]);
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [campaignError, setCampaignError] = useState('');
  const [packEditionId, setPackEditionId] = useState('hearthlands');
  const [editionFilter, setEditionFilter] = useState('all');
  const startingStage = useRef(false);
  const startingSkirmish = useRef(false);
  const [practiceProgress, setPracticeProgress] = useState<{
    username: string;
    status: PracticeStatus;
  }>({username: '', status: 'new'});
  useEffect(() => {
    if (!playerUsername) {
      setPracticeProgress({username: '', status: 'new'});
      return;
    }
    let status: PracticeStatus = 'new';
    try {
      status = readPracticeStatus(playerUsername, window.localStorage);
    } catch {
      // Storage is optional; practice can always be replayed.
    }
    setPracticeProgress({username: playerUsername, status});
  }, [playerUsername]);
  const [wallet, setWallet] = useState<any>({events: []});
  const [match, updateMatch] = useState<Match | null>(null);
  const [warMatch, setWarMatch] = useState<Match | null>(null);
  const [warLoading, setWarLoading] = useState(false);
  const warMatchRef = useRef<Match | null>(null);
  warMatchRef.current = warMatch;
  useEffect(() => {
    if (!playerUsername || tab === 'war-battle') return;
    let live = true;
    let pending = false;
    const account = refreshGuard.current.accountVersion();
    async function pollWar() {
      if (pending || document.visibilityState !== 'visible') return;
      pending = true;
      try {
        const response = await api<{match: Match | null}>('war-battles/current');
        let next = response.match;
        if (!next && warMatchRef.current?.status === 'active')
          next = await api<Match>(battleEndpoint(warMatchRef.current));
        if (live && account === refreshGuard.current.accountVersion()) setWarMatch((previous) => next ?? previous);
      } catch {
        /* The banner remains available during a temporary connection failure. */
      } finally {
        pending = false;
      }
    }
    void pollWar();
    const timer = window.setInterval(() => void pollWar(), 5000);
    document.addEventListener('visibilitychange', pollWar);
    return () => {
      live = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', pollWar);
    };
  }, [playerUsername, tab]);
  useEffect(() => {
    if (!playerUsername || tab !== 'war-battle') return;
    const id = profileUsername;
    if (id && warMatchRef.current?.id === id) {
      setWarLoading(false);
      return;
    }
    const account = refreshGuard.current.accountVersion();
    setWarMatch(null);
    setWarLoading(true);
    let live = true;
    const request = id
      ? api<Match>(`war-battles/${encodeURIComponent(id)}`)
      : api<{match: Match | null}>('war-battles/current').then((value) => value.match);
    void request
      .then((value) => {
        if (live && account === refreshGuard.current.accountVersion()) {
          setWarMatch(value);
          setWarLoading(false);
        }
      })
      .catch((cause) => {
        if (live && account === refreshGuard.current.accountVersion()) {
          setWarLoading(false);
          notify((cause as Error).message);
        }
      });
    return () => {
      live = false;
    };
  }, [playerUsername, tab, profileUsername]);
  const setMatch = useCallback((value: SetStateAction<Match | null>) => {
    // Record direct battle updates immediately, before React renders them.
    refreshGuard.current.changeMatch();
    updateMatch(value);
  }, []);
  const [battleNotice, setBattleNotice] = useState<'started' | 'away' | 'signout' | null>(null);
  const previousTab = useRef(tab);
  useEffect(() => {
    // Watch the actual route so header links, the battle exit, and browser
    // back/forward all explain that leaving does not stop the server's match.
    if (match?.status !== 'active') setBattleNotice(null);
    else if (previousTab.current === 'battle' && tab !== 'battle') setBattleNotice('away');
    else if (tab === 'battle') setBattleNotice((notice) => (notice === 'away' ? null : notice));
    previousTab.current = tab;
  }, [tab, match?.status]);
  useEffect(() => {
    if (!playerUsername || tab === 'battle' || match?.status !== 'active') return;
    const matchId = match.id;
    let live = true;
    let pending = false;
    async function updateBackgroundBattle() {
      if (pending || document.visibilityState !== 'visible') return;
      pending = true;
      try {
        const current = await api<Match>(`matches/${matchId}`);
        if (!live) return;
        setMatch((previous) => (previous?.id === matchId ? current : previous));
        if (current.status !== 'active') void refreshAccount.current().catch(() => undefined);
      } catch {
        // A temporary network failure must not imply that the match stopped.
        // The next poll or explicit return will retry the authoritative state.
      } finally {
        pending = false;
      }
    }
    const interval = window.setInterval(() => void updateBackgroundBattle(), 10000);
    const onVisible = () => void updateBackgroundBattle();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      live = false;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [tab, match?.id, match?.status, playerUsername, setMatch]);
  const toastId = useRef(0);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [deckMode, setDeckMode] = useState(false);
  const [dismissedRefill, setDismissedRefill] = useState<string | null>(null);
  const [detail, setDetail] = useState<CardData | null>(null);
  const [detailReadOnly, setDetailReadOnly] = useState(false);
  const [modal, setModal] = useState<'pack' | 'list' | 'grant' | null>(null);
  useEffect(() => {
    if (tab === 'guide') trackProductEvent('guide_opened');
  }, [tab]);
  const packPurchase = useRef(createPackPurchaseGate<CardData[]>());
  const [listingCard, setListingCard] = useState('');
  const [price, setPrice] = useState('25');
  const [amount, setAmount] = useState('');
  const [grantUser, setGrantUser] = useState('');
  const [mobileNav, setMobileNav] = useState(false);
  useEffect(() => {
    const updateRoute = () => {
      const route = readRoute();
      setTab(route.tab);
      setProfileUsername(route.username);
      setMobileNav(false);
      setDetail(null);
      if (window.location.hash === '#how-to-play') {
        requestAnimationFrame(showHowToPlay);
      } else {
        scrollGameToTop();
      }
    };
    window.addEventListener('hashchange', updateRoute);
    return () => window.removeEventListener('hashchange', updateRoute);
  }, []);
  useEffect(() => {
    if (loading || me || tab !== 'keep' || window.location.hash !== '#how-to-play') return;
    const frame = requestAnimationFrame(showHowToPlay);
    return () => cancelAnimationFrame(frame);
  }, [loading, me, tab]);
  const settings: Me['settings'] = me?.settings || {
    pack_cost: 100,
    pack_size: 5,
    marketplace_fee_percent: 5,
    win_reward: 10,
  };
  function inspectCard(card: CardData, readOnly = false) {
    playSound('select');
    setDetailReadOnly(readOnly);
    setDetail(card);
  }
  function notify(message: string, severity: ToastSeverity = 'error') {
    setToast({id: ++toastId.current, message, severity});
  }
  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(null), 6500);
    return () => clearTimeout(timeout);
  }, [toast]);
  async function refreshCampaign() {
    const account = refreshGuard.current.accountVersion();
    const request = ++campaignRequest.current;
    const isCurrent = () => account === refreshGuard.current.accountVersion() && request === campaignRequest.current;
    try {
      const [editionData, campaignData] = await Promise.all([
        api<{editions: Edition[]}>('editions'),
        api<Campaign>('campaign'),
      ]);
      if (!isCurrent()) return;
      setEditions(editionData.editions);
      setCampaign(campaignData);
      setCampaignError('');
    } catch (cause) {
      if (!isCurrent()) return;
      setCampaignError((cause as Error).message);
    }
  }
  async function refresh(session?: Me, onReady?: () => void) {
    const snapshot = refreshGuard.current.begin();
    const profileRevision = profileUpdate.current.revision;
    const data = loadAccountData(api, session);
    // Attach handlers immediately so secondary failures cannot become unhandled
    // while the collection or current battle is still loading.
    const secondary = data.secondary
      .then(([market, walletData, battles]) => {
        if (!refreshGuard.current.isCurrent(snapshot)) return;
        setListings(market.listings || []);
        setWallet(walletData);
        setHistory(battles.matches || []);
        setSecondaryError('');
      })
      .catch((cause) => {
        if (refreshGuard.current.isCurrent(snapshot)) {
          setSecondaryError((cause as Error).message);
          notify((cause as Error).message);
        }
      })
      .finally(() => {
        if (refreshGuard.current.isCurrent(snapshot)) setSecondaryLoading(false);
      });
    const [results] = await Promise.all([data.primary, refreshCampaign()]);
    if (!refreshGuard.current.isCurrent(snapshot)) return;
    if (liveAccount.current !== results[0].user.username) {
      liveDataStore.clear();
      liveAccount.current = results[0].user.username;
    }
    const freshCards = results[1].cards || [];
    const freshDeck = results[2].card_ids || [];
    const oldDeck = serverDeck.current;
    // Preserve profile edits if an older refresh finishes after the save.
    const freshMe =
      profileRevision === profileUpdate.current.revision
        ? results[0]
        : {...results[0], ...profileUpdate.current.profile};
    setMe({
      ...freshMe,
      deck_refill:
        results[2].deck_refill !== undefined
          ? results[2].deck_refill
          : results[1].deck_refill !== undefined
            ? results[1].deck_refill
            : freshMe.deck_refill,
    });
    setCards(freshCards);
    setDeck(freshDeck);
    setDraft((current) =>
      JSON.stringify(current) === JSON.stringify(oldDeck)
        ? freshDeck
        : current.filter((id) => freshCards.some((c) => c.id === id && !c.listed)),
    );
    serverDeck.current = freshDeck;
    const refreshedMatch: Match | null = results[3]?.id
      ? {
          ...results[3],
          fort_name: freshMe.fort_name,
          fort_image_url: freshMe.fort_image_url,
        }
      : null;
    updateMatch((previous) => refreshGuard.current.refreshedMatch(snapshot, previous, refreshedMatch));
    onReady?.();
    await secondary;
  }
  useEffect(() => {
    let live = true;
    const guard = refreshGuard.current;
    const account = guard.accountVersion();
    (async () => {
      try {
        initialSession.current ??= loadInitialSession(api);
        const session = await initialSession.current;
        if (!live || account !== guard.accountVersion()) return;
        liveDataStore.clear();
        setMe(session);
        await refreshAccount.current(session, () => {
          if (live && account === guard.accountVersion()) setLoading(false);
        });
      } catch (e) {
        if ((e as any).status !== 401 && live && account === guard.accountVersion()) notify((e as Error).message);
      } finally {
        if (live && account === guard.accountVersion()) setLoading(false);
      }
    })();
    return () => {
      live = false;
      guard.changeAccount();
      liveDataStore.clear();
    };
  }, []);
  useEffect(() => {
    if (!playerUsername || loading || (tab !== 'keep' && tab !== 'wallet')) return;
    let live = true;
    let pending = false;
    const refreshVisibleAccount = async () => {
      if (!live || pending || document.visibilityState !== 'visible') return;
      pending = true;
      try {
        await refreshAccount.current();
      } catch {
        // Keep the last known balance during a temporary network interruption.
      } finally {
        pending = false;
      }
    };
    void refreshVisibleAccount();
    const interval = window.setInterval(refreshVisibleAccount, 30000);
    window.addEventListener('focus', refreshVisibleAccount);
    document.addEventListener('visibilitychange', refreshVisibleAccount);
    return () => {
      live = false;
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshVisibleAccount);
      document.removeEventListener('visibilitychange', refreshVisibleAccount);
    };
  }, [loading, playerUsername, tab]);
  async function renameFort(fortName: string) {
    const updated = await api<Me>('me', 'PATCH', {fort_name: fortName});
    applyProfileUpdate(updated);
    notify('Your stronghold has a new name.', 'success');
  }
  function applyProfileUpdate(updated: Me) {
    profileUpdate.current = {
      revision: profileUpdate.current.revision + 1,
      profile: {
        fort_name: updated.fort_name,
        avatar_url: updated.avatar_url,
        fort_image_url: updated.fort_image_url,
      },
    };
    setMe(updated);
    setMatch((current) =>
      current
        ? {
            ...current,
            fort_name: updated.fort_name,
            fort_image_url: updated.fort_image_url,
          }
        : current,
    );
  }
  async function refreshProfile() {
    applyProfileUpdate(await api<Me>('me'));
  }
  function showProfile(username: string) {
    changeRoute('profile', username);
    setMobileNav(false);
    scrollGameToTop();
  }
  function sendToPlayer(player: PlayerSummary) {
    if (!me) {
      siteNavigate(authPath('login'));
      return;
    }
    setTransferTo(player);
  }
  function changeRoute(next: Tab, username = '') {
    const hash =
      next === 'profile'
        ? `#profile/${encodeURIComponent(username)}`
        : next === 'chapters'
          ? chapterRoute(username)
          : next === 'battles' || next === 'war-battle'
            ? `#${next}/${encodeURIComponent(username)}`
            : next === 'guide'
              ? `#guide${username && username !== 'start' ? `/${username}` : ''}`
              : `#${next}`;
    if (window.location.hash !== hash) window.location.hash = hash;
    setTab(next);
    setProfileUsername(username);
  }
  const guideOrigin = useRef({tab: 'keep' as Tab, username: ''});
  function showGuide() {
    if (tab !== 'guide') guideOrigin.current = {tab, username: profileUsername};
    setModal(null);
    setDetail(null);
    changeRoute('guide');
    setMobileNav(false);
    scrollGameToTop();
  }
  function closeGuide() {
    changeRoute(guideOrigin.current.tab, guideOrigin.current.username);
    scrollGameToTop();
  }
  function showChapter(id = '') {
    setDetail(null);
    setModal(null);
    changeRoute('chapters', id);
    setMobileNav(false);
    scrollGameToTop();
    void refreshCampaign();
  }
  function showPack(id = 'hearthlands') {
    setPackEditionId(id);
    setModal('pack');
  }
  function rememberPractice(status: 'skipped' | 'completed') {
    if (!me) return;
    let next: PracticeStatus =
      practiceProgress.username === me.user.username && practiceProgress.status === 'completed' ? 'completed' : status;
    try {
      next = savePracticeStatus(me.user.username, next as 'skipped' | 'completed', window.localStorage);
    } catch {
      // Remember it for this session even if persistent storage is blocked.
    }
    setPracticeProgress({username: me.user.username, status: next});
  }
  function showPractice() {
    setModal(null);
    navigate('practice');
  }
  function exitPractice() {
    rememberPractice('skipped');
    navigate('keep');
  }
  async function earnCoins() {
    await startNextAdventure();
    setModal(null);
  }
  function growCollection() {
    setModal(null);
    navigate('collection');
    setDeckMode(false);
  }
  /** Resolves true when the stage's battle has started. */
  async function startStage(id: string, stage: number): Promise<boolean> {
    if (startingStage.current) return false;
    const account = refreshGuard.current.accountVersion();
    startingStage.current = true;
    setBusy(true);
    trackProductEvent('battle_start_requested', {
      mode: 'campaign',
      edition_id: id,
      stage_number: stage,
    });
    try {
      const next = await api<Match>(`campaign/${encodeURIComponent(id)}/stages/${stage}/start`, 'POST', {});
      if (account !== refreshGuard.current.accountVersion()) return false;
      trackProductEvent('battle_started', battleAnalyticsProperties(next));
      if (next.show_start_notice) setBattleNotice('started');
      setMatch({
        ...next,
        fort_name: me?.fort_name,
        fort_image_url: me?.fort_image_url,
      });
      changeRoute('battle');
      scrollGameToTop();
      return true;
    } catch (cause) {
      if (account !== refreshGuard.current.accountVersion()) return false;
      notify((cause as Error).message);
      // Another tab may have started a battle; recover its authoritative state
      // so the chapter offers Resume instead of repeating the same conflict.
      await refresh().catch((refreshError) => setCampaignError((refreshError as Error).message));
      return false;
    } finally {
      if (account === refreshGuard.current.accountVersion()) setBusy(false);
      startingStage.current = false;
    }
  }
  async function startBattle() {
    if (startingSkirmish.current) return;
    startingSkirmish.current = true;
    if (match?.status === 'active') {
      try {
        await returnToBattle();
      } finally {
        startingSkirmish.current = false;
      }
      return;
    }
    const account = refreshGuard.current.accountVersion();
    setBusy(true);
    try {
      const current = await api('matches/current');
      if (account !== refreshGuard.current.accountVersion()) return;
      const resuming = current?.id && current.status === 'active';
      if (!resuming) trackProductEvent('battle_start_requested', {mode: 'skirmish'});
      const next = resuming ? current : await api<Match>('matches', 'POST', {});
      if (account !== refreshGuard.current.accountVersion()) return;
      trackProductEvent(resuming ? 'battle_resumed' : 'battle_started', battleAnalyticsProperties(next));
      setMatch(next);
      if (!resuming && next.show_start_notice) setBattleNotice('started');
      changeRoute('battle');
      scrollGameToTop();
    } catch (e) {
      if (account === refreshGuard.current.accountVersion()) notify((e as Error).message);
    } finally {
      startingSkirmish.current = false;
      if (account === refreshGuard.current.accountVersion()) setBusy(false);
    }
  }
  async function startNextAdventure() {
    const action = keepBattleAction(campaign, match);
    if (action.kind === 'resume') return resumeBattle(action.matchId);
    if (action.kind === 'stage') return startStage(action.chapter.edition_id, action.stage.number);
    if (action.kind === 'skirmish') return startBattle();
    showChapter();
  }
  async function returnToBattle() {
    if (!match) return;
    return resumeBattle(match.id);
  }
  async function resumeBattle(matchId: string) {
    const account = refreshGuard.current.accountVersion();
    setBusy(true);
    try {
      // Fetch this match even if it finished while browsing. Returning should
      // never silently create a new battle with a fresh timer.
      const current = await api<Match>(`matches/${matchId}`);
      if (account !== refreshGuard.current.accountVersion()) return;
      if (current.status === 'active') trackProductEvent('battle_resumed', battleAnalyticsProperties(current));
      setMatch(current);
      setBattleNotice(null);
      changeRoute('battle');
      scrollGameToTop();
    } catch (cause) {
      if (account === refreshGuard.current.accountVersion()) notify((cause as Error).message);
    } finally {
      if (account === refreshGuard.current.accountVersion()) setBusy(false);
    }
  }
  async function openWarBattle(id: string) {
    const account = refreshGuard.current.accountVersion();
    try {
      const next = await api<Match>(`war-battles/${encodeURIComponent(id)}`);
      if (account !== refreshGuard.current.accountVersion()) return;
      setWarMatch(next);
      changeRoute('war-battle', id);
      scrollGameToTop();
    } catch (cause) {
      if (account === refreshGuard.current.accountVersion()) notify((cause as Error).message);
    }
  }
  function navigate(t: Tab) {
    if (me && t !== 'battle') void refresh().catch((e) => notify((e as Error).message));
    changeRoute(t);
    setMobileNav(false);
    setQuery('');
    setFilter('all');
    setEditionFilter('all');
    scrollGameToTop();
  }
  function openGuestAuth(mode: 'signup' | 'login') {
    siteNavigate(authPath(mode));
  }

  function claimFort() {
    openGuestAuth('signup');
  }
  function showHowToPlay() {
    const section = document.getElementById('how-to-play');
    section?.scrollIntoView({
      block: 'start',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
    section?.focus({preventScroll: true});
  }
  function toggleDeck(card: CardData) {
    if (draft.includes(card.id)) {
      playSound('select');
      setDraft(draft.filter((id) => id !== card.id));
      return;
    }
    if (card.listed) {
      notify('Cancel this card’s listing before adding it to your deck.');
      return;
    }
    if (draft.length >= 24) {
      notify('Your deck has 24 cards. Remove a card first.');
      return;
    }
    const copies = draft
      .map((id) => cards.find((c) => c.id === id))
      .filter((c) => c?.definition_id === card.definition_id).length;
    if (copies >= 2) {
      notify('A deck can contain at most two copies of a card.');
      return;
    }
    playSound('place');
    setDraft([...draft, card.id]);
  }
  async function saveDeck() {
    setBusy(true);
    try {
      const data = await api('deck', 'PUT', {card_ids: draft});
      trackProductEvent('deck_saved', {
        card_count: (data.card_ids || draft).length,
      });
      setDeck(data.card_ids || draft);
      setDraft(data.card_ids || draft);
      setMe((current) => (current ? {...current, deck_refill: null} : current));
      serverDeck.current = data.card_ids || draft;
      notify('Deck saved for your next battle in every mode.', 'success');
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function purchasePack(editionId: string): Promise<CardData[]> {
    return packPurchase.current(async () => {
      trackProductEvent('pack_purchase_attempted', {
        edition_id: editionId,
        card_count: settings.pack_size,
        coin_amount: settings.pack_cost,
        currency: 'HEARTH',
      });
      const result = await api<{
        cards: CardData[];
        account: Me['account'];
        spent: number;
      }>('packs', 'POST', {edition_id: editionId});
      const properties = {
        edition_id: editionId,
        card_count: result.cards.length,
        coin_amount: result.spent,
        currency: 'HEARTH',
      };
      trackProductEvent('pack_purchase_completed', properties);
      // Keep the original event for existing reports; it is the same purchase.
      trackProductEvent('pack_opened', properties);
      // Ownership is committed by the server before the reveal can begin.
      setCards((previous) => {
        const owned = new Map(previous.map((card) => [card.id, card]));
        for (const card of result.cards) owned.set(card.id, card);
        return [...owned.values()];
      });
      setMe((previous) => (previous ? {...previous, account: result.account} : previous));
      setWallet((previous: any) => ({...previous, account: result.account}));
      // A refresh failure must not turn a successful purchase into a retry.
      void refresh().catch(() => undefined);
      return result.cards;
    });
  }
  function listingLocked(listing: Listing) {
    return (
      !listing.mine && (listing.can_buy === false || !canOwnEdition(listing.card.edition_id, me?.unlocked_edition_ids))
    );
  }
  async function listingAction(listing: Listing) {
    if (listingLocked(listing)) {
      showChapter(listing.card.edition_id);
      return;
    }
    setBusy(true);
    const properties = {
      ...cardAnalyticsProperties(listing.card),
      coin_amount: listing.price,
      currency: 'HEARTH',
    };
    if (!listing.mine) trackProductEvent('marketplace_purchase_attempted', properties);
    try {
      await api(`listings/${listing.id}/${listing.mine ? 'cancel' : 'buy'}`, 'POST', {});
      trackProductEvent(listing.mine ? 'marketplace_listing_cancelled' : 'marketplace_purchase_completed', properties);
      await refresh();
      notify(listing.mine ? 'Listing cancelled.' : `${listing.card.name} joined your collection.`, 'success');
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function createListing(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const result = await api<Listing>('listings', 'POST', {
        card_id: listingCard,
        price: Number(price),
      });
      trackProductEvent('marketplace_listing_created', {
        ...cardAnalyticsProperties(result.card),
        coin_amount: result.price,
        currency: 'HEARTH',
      });
      await refresh();
      setModal(null);
      notify('Your card is on the market.', 'success');
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function grant(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await api('admin/grant', 'POST', {
        username: grantUser.trim(),
        amount: Number(amount),
        reason: 'Admin grant from the keep',
      });
      await refresh();
      setModal(null);
      setAmount('');
      notify('Coins granted successfully.', 'success');
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function copyAccount() {
    try {
      await navigator.clipboard.writeText(me!.account.account_number);
      notify('Account number copied.', 'success');
    } catch {
      notify('Select and copy the account number below.');
    }
  }
  const transactionFee = Number(wallet.transaction_fee || 0);
  const characterCards = cards.filter((card) => card.type === 'character');
  const itemCount = cards.filter((card) => card.type === 'item').length;
  const earnedCrests = me?.crests || campaign?.crests || [];
  const nextAdventure = recommendedChapter(campaign, match);
  const keepAction = keepBattleAction(campaign, match);
  const nextStage = keepAction.kind === 'stage' ? keepAction.stage : recommendedStage(nextAdventure, match);
  const campaignComplete = isCampaignComplete(campaign);
  const campaignStarted = campaign?.chapters.some((chapter) => chapter.completed_stages > 0);
  const keepActionLabel =
    keepAction.kind === 'resume'
      ? 'Return to battle'
      : keepAction.kind === 'stage'
        ? campaignStarted
          ? 'Continue campaign'
          : 'Begin campaign'
        : campaignComplete
          ? 'Play an AI skirmish'
          : 'Explore campaign';
  const characterShare = cards.length ? (characterCards.length / cards.length) * 100 : 0;
  const tradeable = cards.filter((c) => !c.starter && !c.listed && !deck.includes(c.id));
  const visibleCards = cards.filter(
    (c) =>
      (!deckMode || draft.includes(c.id)) &&
      (editionFilter === 'all' || (c.edition_id || 'hearthlands') === editionFilter) &&
      (!query || c.name.toLowerCase().includes(query.toLowerCase())) &&
      (filter === 'all' || c.type === filter || c.element === filter),
  );
  const featured = cards
    .filter((c) => c.type === 'character')
    .filter((c, i, a) => a.findIndex((x) => x.definition_id === c.definition_id) === i)
    .slice(0, 5);
  const deckDirty = JSON.stringify(deck) !== JSON.stringify(draft);
  const practiceStatus = practiceProgress.username === me?.user.username ? practiceProgress.status : 'new';
  const hasBattleExperience =
    !!match || history.length > 0 || cards.some((card) => (card.battles || card.matches || 0) > 0);
  const offerFirstPractice = !hasBattleExperience && practiceStatus === 'new';
  const practiceBlocked = match?.status === 'active' || warMatch?.status === 'active';
  return (
    <>
      <header className="header">
        <div className="header-inner">
          <Link className="hearthfront-back" to="/games" aria-label="Back to games">
            ← Games
          </Link>
          <button className="brand-link" type="button" onClick={() => navigate('keep')}>
            <Logo />
          </button>
          {me && (
            <>
              <nav id="main-navigation" className={mobileNav ? 'open' : ''} aria-label="Main navigation">
                {(
                  [
                    ['keep', 'The keep', Shield],
                    ['chapters', 'Chapters', Compass],
                    ['collection', 'Collection', Layers3],
                    ['alliance', 'Alliance', Users],
                    ['crafting', 'Workshop', Hammer],
                    ['market', 'Marketplace', ShoppingBag],
                    ['wallet', 'Wallet', Wallet],
                    ['leaderboard', 'Leaderboard', Trophy],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    className={tab === id ? 'active' : ''}
                    onClick={() => navigate(id)}
                    onPointerEnter={() => {
                      if (id === 'alliance' || id === 'crafting') {
                        const path = id === 'alliance' ? 'alliances' : 'crafting';
                        void liveDataStore.load(path, () => api(path)).catch(() => {});
                      }
                    }}
                    onFocus={() => {
                      if (id === 'alliance' || id === 'crafting') {
                        const path = id === 'alliance' ? 'alliances' : 'crafting';
                        void liveDataStore.load(path, () => api(path)).catch(() => {});
                      }
                    }}
                  >
                    <Icon size={16} />
                    {label}
                  </button>
                ))}
                <button className="mobile-profile-link" onClick={() => showProfile(me.user.username)}>
                  <UserRound size={16} /> Your profile
                </button>
              </nav>
              <div className="header-account ph-no-capture ph-mask">
                <SoundToggle />
                <button className="balance-chip" onClick={() => navigate('wallet')}>
                  <Coins size={17} />
                  {count(me.account.balance)}
                  <span>coins</span>
                </button>
                <button
                  className="header-profile-button"
                  onClick={() => showProfile(me.user.username)}
                  title="Your profile"
                  aria-label={`Your profile: ${me.user.username}`}
                >
                  <PlayerAvatar username={me.user.username} src={me.avatar_url} size={36} />
                </button>
                <button
                  className="mobile-menu"
                  aria-expanded={mobileNav}
                  aria-controls="main-navigation"
                  onClick={() => setMobileNav(!mobileNav)}
                  aria-label="Toggle navigation"
                >
                  <Menu />
                </button>
              </div>
            </>
          )}
          {!me && (
            <div className="header-guest-controls">
              <span className="header-tagline">A LITTLE COURAGE. A LOT AT STAKE.</span>
              <SoundToggle />
              <button
                className="guest-community-link"
                onClick={() => navigate('leaderboard')}
                aria-label="Leaderboard"
                title="Leaderboard"
              >
                <Trophy size={16} aria-hidden="true" />
                <span>Leaderboard</span>
              </button>
              {(tab === 'profile' || tab === 'leaderboard') && (
                <button className="button secondary slim" onClick={() => openGuestAuth('login')}>
                  Sign in
                </button>
              )}
            </div>
          )}
        </div>
      </header>
      {me?.deck_refill && me.deck_refill.id !== dismissedRefill && (
        <div className="active-battle-banner deck-refill-banner" role="status">
          <ShieldCheck size={19} aria-hidden="true" />
          <span>
            <strong>Your deck was updated.</strong> {me.deck_refill.message}
            {!!me.deck_refill.added_cards.length && (
              <small className="deck-refill-cards">
                {me.deck_refill.removed_cards?.length
                  ? `Removed: ${me.deck_refill.removed_cards.map((card) => card.name).join(', ')}. `
                  : ''}
                Added: {me.deck_refill.added_cards.map((card) => card.name).join(', ')}.
              </small>
            )}
          </span>
          <button
            className="text-button"
            onClick={() => {
              setDeckMode(true);
              navigate('collection');
            }}
          >
            Review deck <ArrowRight size={14} aria-hidden="true" />
          </button>
          <button
            className="text-button"
            aria-label="Dismiss deck update"
            onClick={() => setDismissedRefill(me.deck_refill!.id)}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
      {me && warMatch?.status === 'active' && tab !== 'war-battle' && (
        <div className="active-battle-banner alliance-war-alert" role="status">
          <Swords size={18} aria-hidden="true" />
          <span>
            Your fort is in an alliance war battle
            {warMatch.opponent_name ? ` against ${warMatch.opponent_name}` : ''}. The round timer is running.
          </span>
          <AsyncButton className="text-button" onClick={() => openWarBattle(warMatch.id)}>
            Enter war battle <ArrowRight size={14} />
          </AsyncButton>
        </div>
      )}
      {me && match?.status === 'active' && tab !== 'battle' && (
        <div className="active-battle-banner" role="status">
          <Swords size={17} aria-hidden="true" />
          <span>Your battle is in progress. The round timer is still running.</span>
          <AsyncButton className="text-button" onClick={returnToBattle} disabled={busy}>
            Return to battle <ArrowRight size={14} />
          </AsyncButton>
        </div>
      )}
      {loading || (me && secondaryLoading && ['market', 'wallet'].includes(tab)) ? (
        <LoadingScreen />
      ) : me && secondaryError && ['market', 'wallet'].includes(tab) ? (
        <main className="main-content empty-state" role="alert">
          <h1>This page needs another moment.</h1>
          <p>{secondaryError}</p>
          <AsyncButton
            className="button secondary"
            onClick={() => {
              setSecondaryLoading(true);
              return refresh().catch((cause) => notify((cause as Error).message));
            }}
          >
            Try again
          </AsyncButton>
        </main>
      ) : tab === 'guide' ? (
        <main className="main-content guide-main">
          <FieldGuide
            settings={settings}
            chapterId={profileUsername}
            onChapterChange={(chapter) => changeRoute('guide', chapter)}
            onClose={closeGuide}
            onClaimFort={!me ? claimFort : undefined}
            onPractice={me ? showPractice : undefined}
          />
        </main>
      ) : tab === 'profile' || tab === 'leaderboard' ? (
        <main className="main-content community-main ph-no-capture ph-mask">
          {tab === 'leaderboard' ? (
            <LeaderboardPage
              onProfile={showProfile}
              currentUsername={me?.user.username}
              onClaimFort={!me ? claimFort : undefined}
            />
          ) : (
            <ProfilePage
              key={`${profileUsername}:${profileRefreshKey}`}
              username={profileUsername}
              me={me}
              onProfile={showProfile}
              onSendCoins={sendToPlayer}
              onUpdated={refreshProfile}
              onRenameFort={renameFort}
              onCard={(card) => inspectCard(card, true)}
              onGrowCollection={growCollection}
              onEarnCoins={earnCoins}
              winReward={settings.win_reward ?? 10}
            />
          )}
        </main>
      ) : tab === 'battles' ? (
        <main className="main-content community-main">
          <BattleReviewPage key={profileUsername} battleId={profileUsername} onProfile={showProfile} />
        </main>
      ) : !me ? (
        <main className="guest-page">
          <div className="guest-grid">
            <div className="guest-story">
              <p className="guest-game-description">A fantasy strategy card game</p>
              <h1>
                Build your ranks.
                <br />
                Hold your ground.
              </h1>
              <p>
                Place character cards across four lanes, plan your moves, and defend your fort against the AI. Both
                sides choose in secret, then reveal their plans together.
              </p>
              <div className="guest-intro-actions">
                <button className="button primary" onClick={showGuide}>
                  <BookOpen size={19} /> Read the field guide
                </button>
                <a
                  className="button secondary"
                  href="#how-to-play"
                  onClick={(event) => {
                    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                    event.preventDefault();
                    if (window.location.hash !== '#how-to-play') {
                      window.history.pushState(null, '', '#how-to-play');
                    }
                    showHowToPlay();
                  }}
                >
                  How to play <ArrowDown size={19} />
                </a>
                <button className="text-button guest-mobile-start" onClick={() => openGuestAuth('signup')}>
                  Claim your fort <ArrowRight size={17} />
                </button>
              </div>
              <GuestBattlePreview />
            </div>
            <div id="auth-panel" className="auth-panel ph-no-capture ph-mask">
              <div className="guest-auth-heading">
                <img src="/static/hearthfront/images/brand/hearthfront-crest.svg" width="44" height="48" alt="" />
                <h2>Make yourself at home.</h2>
              </div>
              <p>
                A fort, a free starter deck, and questionable companions await. Use your thenewboston account to save
                your adventure.
              </p>
              <div className="hearthfront-auth-actions">
                <Link className="button primary wide" to={authPath('signup')}>
                  Create an account <ArrowRight size={17} />
                </Link>
                <Link className="button secondary wide" to={authPath('login')}>
                  Sign in to thenewboston
                </Link>
              </div>
              <div className="auth-note">
                <ShieldCheck size={19} />
                <p>Free to start. Your 24-character starter deck is ready when you are.</p>
              </div>
              <button className="text-button centered" onClick={showGuide}>
                <BookOpen size={18} /> Read the field guide
              </button>
            </div>
          </div>
          <section id="how-to-play" tabIndex={-1} className="guest-howto" aria-labelledby="guest-howto-title">
            <div className="guest-howto-heading">
              <div>
                <span className="eyebrow">HOW TO PLAY</span>
                <h2 id="guest-howto-title">Your first battle, in three moves.</h2>
              </div>
              <button className="text-button" onClick={showGuide}>
                Read the field guide <ArrowRight size={15} />
              </button>
            </div>
            <ol>
              <li>
                <h3>Place your heroes.</h3>
                <p>
                  Start with a free deck of 24 characters. In each round, spend energy to place heroes from your hand in
                  any of four lanes. A hero in a lane stands between the enemy and your fort.
                </p>
              </li>
              <li>
                <h3>Give hidden orders.</h3>
                <p>
                  Choose Attack, Guard, Rest, or Retreat for each hero. Save enough energy for your attacks. Your
                  opponent makes a secret plan too, then both sides reveal and resolve together.
                </p>
              </li>
              <li>
                <h3>Bring down their fort.</h3>
                <p>
                  Attack through a lane with no enemy defender to hit their fort. Both forts start at 25 health. Bring
                  theirs to zero while protecting yours. Every character stays in your collection after battle.
                </p>
              </li>
            </ol>
            <div className="guest-battle-map">
              <GuestBattlePreview expanded />
            </div>
          </section>
          <GuestBattleDemo />
          <ClaimFortCTA onClaimFort={claimFort} />
        </main>
      ) : (
        <main
          className={`main-content ${(tab === 'battle' && match) || (tab === 'war-battle' && warMatch) ? 'battle-main' : ''}`}
        >
          {tab === 'practice' &&
            (practiceBlocked ? (
              <section className="practice-blocked empty-state">
                <Swords size={32} />
                <h1>Your real battle is still running.</h1>
                <p>
                  Finish it before starting untimed practice. Your current round timer keeps running while you browse.
                </p>
                <AsyncButton
                  className="button primary"
                  disabled={busy}
                  onClick={() => {
                    if (match?.status === 'active') return returnToBattle();
                    else if (warMatch?.status === 'active') return openWarBattle(warMatch.id);
                  }}
                >
                  Return to battle <ArrowRight size={17} />
                </AsyncButton>
              </section>
            ) : (
              <GuidedBattle
                key={me.user.username}
                onExit={exitPractice}
                onComplete={() => rememberPractice('completed')}
                onStartBattle={earnCoins}
                startBattleLabel={keepActionLabel}
                winReward={settings.win_reward ?? 10}
              />
            ))}
          {tab === 'alliance' && (
            <AlliancePage
              me={me}
              cards={cards}
              onBattle={openWarBattle}
              onProfile={showProfile}
              onRefresh={refresh}
              notify={notify}
            />
          )}
          {tab === 'crafting' && (
            <CraftingPage
              onRefresh={refresh}
              notify={notify}
              winReward={settings.win_reward ?? 10}
              onEarnCoins={earnCoins}
            />
          )}
          {tab === 'war-battle' && warMatch && (!profileUsername || warMatch.id === profileUsername) && (
            <Battle
              key={`war-${warMatch.id}`}
              match={warMatch}
              setMatch={setWarMatch}
              refresh={refresh}
              onExit={() => navigate('alliance')}
              notify={notify}
            />
          )}
          {tab === 'war-battle' && !warMatch && (
            <section className="empty-state">
              <Shield size={36} />
              <h1 role="status">{warLoading ? 'Opening your war battle…' : 'No war battle in progress.'}</h1>
              <p>Return to your alliance to see the war roster and available opponents.</p>
              <button className="button primary" onClick={() => navigate('alliance')}>
                Return to alliance
              </button>
            </section>
          )}
          {tab === 'keep' && (
            <>
              <div className="page-heading keep-heading">
                <div>
                  <span className="eyebrow">YOUR STRONGHOLD</span>
                  <h1 className="ph-no-capture ph-mask">Welcome to the keep, {me.user.username}.</h1>
                  <p>A quiet morning. A suspicious goose. Plenty of possibilities.</p>
                </div>
                <button className="button secondary slim" onClick={showGuide}>
                  <BookOpen size={15} /> Field guide
                </button>
              </div>
              <section className="hero" aria-labelledby="keep-hero-title">
                <div className="hero-art ph-no-capture ph-mask">
                  <FortArt src={me.fort_image_url} name={me.fort_name} />
                </div>
                <div className="hero-copy">
                  <span className="hero-campaign-label">
                    <Compass size={14} aria-hidden="true" />
                    {campaignComplete ? 'CAMPAIGN COMPLETE' : 'YOUR CHAPTER CAMPAIGN'}
                  </span>
                  <h2 id="keep-hero-title">
                    Build your ranks.
                    <br />
                    <em>Hold your ground.</em>
                  </h2>
                  <p>
                    {keepAction.kind === 'resume'
                      ? 'Your battle is still in progress. Return to the field and finish the fight before your next adventure.'
                      : campaignComplete
                        ? 'Every chapter conquered. Test your deck against a new AI opponent, or revisit your favorite stages.'
                        : 'Your adventure unfolds in chapters. Beat each stage to advance, earn crests, and unlock new cards to collect.'}
                  </p>
                  {nextAdventure && nextStage && !campaignComplete && (
                    <button
                      className="hero-campaign"
                      onClick={() => showChapter(nextAdventure.edition_id)}
                      aria-label={`View ${nextAdventure.name}: stage ${nextStage.number}, ${nextStage.name}. ${nextAdventure.completed_stages} of ${nextAdventure.stages.length} stages complete.`}
                    >
                      <EditionCrest editionId={nextAdventure.edition_id} size={38} />
                      <span className="hero-campaign-copy">
                        <small>
                          CHAPTER {nextAdventure.order} · {nextAdventure.name}
                        </small>
                        <strong>
                          Stage {nextStage.number}: {nextStage.name}
                        </strong>
                        <span className="hero-campaign-progress">
                          <span aria-hidden="true">
                            {nextAdventure.stages.map((stage) => (
                              <i
                                key={stage.number}
                                className={
                                  stage.completed ? 'is-complete' : stage.number === nextStage.number ? 'is-next' : ''
                                }
                              />
                            ))}
                          </span>
                          {nextAdventure.completed_stages}/{nextAdventure.stages.length} complete
                        </span>
                      </span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  )}
                  <div className="hero-actions">
                    <AsyncButton className="button gold" onClick={startNextAdventure} disabled={busy}>
                      <Swords size={18} />
                      {keepActionLabel}
                      <ArrowRight size={18} />
                    </AsyncButton>
                    <button className="hero-guide" onClick={() => showChapter()}>
                      <Compass size={16} /> View all chapters
                    </button>
                  </div>
                  <div className="hero-secondary-actions">
                    <button className="hero-guide" onClick={showPractice}>
                      <BookOpen size={16} />
                      {offerFirstPractice ? 'New here? Try guided practice' : 'Replay guided practice'}
                    </button>
                    {!campaignComplete && keepAction.kind !== 'resume' && (
                      <AsyncButton
                        className="hero-guide"
                        onClick={startBattle}
                        disabled={busy}
                        title="A standalone AI battle. Does not advance chapters."
                      >
                        <Swords size={14} /> AI skirmish (no chapter progress)
                      </AsyncButton>
                    )}
                  </div>
                  <span className="hero-caption">
                    <ShieldCheck size={13} />{' '}
                    {offerFirstPractice
                      ? 'Guided practice has no timer or stakes. Campaign battles advance your story.'
                      : `Each AI skirmish or chapter victory earns ${settings.win_reward ?? 10} coins.`}
                  </span>
                </div>
              </section>
              <section className="chapter-keep-banner" aria-label="Chapter progress">
                <EditionCrest editionId={nextAdventure?.edition_id || 'oddwick'} size={62} />
                <div>
                  <span className="eyebrow">{campaignComplete ? 'ALL CHAPTERS COMPLETE' : 'THE CAMPAIGN'}</span>
                  <h3>
                    {campaignComplete
                      ? 'Your crests tell the story.'
                      : nextAdventure?.name || 'Your next chapter awaits.'}
                  </h3>
                  <p>
                    {campaignComplete
                      ? 'Revisit any stage, challenge a chapter boss again, or keep earning coins in AI skirmishes.'
                      : nextAdventure
                        ? `${nextAdventure.completed_stages} of ${nextAdventure.stages.length} stages complete. Finish this chapter to earn its crest and unlock its packs and marketplace cards.`
                        : 'Follow the stages, challenge each chapter’s boss, and earn crests to unlock new cards.'}
                  </p>
                </div>
                <div className="chapter-keep-crests">
                  {campaign?.crests.map((crest) => (
                    <EditionCrest key={crest.edition_id} editionId={crest.edition_id} size={30} />
                  ))}
                </div>
                <button className="button secondary" onClick={() => showChapter()}>
                  View chapter map <ArrowRight size={16} />
                </button>
              </section>
              {!hasBattleExperience && (
                <ol className="first-steps" aria-label="Your first steps">
                  <li className={practiceStatus === 'completed' ? 'is-complete' : ''}>
                    <span>{practiceStatus === 'completed' ? <Check size={19} /> : '1'}</span>
                    <div>
                      <strong>Learn the battlefield</strong>
                      <p>
                        {practiceStatus === 'completed'
                          ? 'Practice complete. You’re ready for your first real match.'
                          : 'Try three guided rounds, with time to explore.'}
                      </p>
                    </div>
                  </li>
                  <li>
                    <span>2</span>
                    <div>
                      <strong>Begin the chapter campaign</strong>
                      <p>
                        Start with Oddwick. Every stage victory advances the story and earns {settings.win_reward ?? 10}{' '}
                        coins.
                      </p>
                    </div>
                  </li>
                  <li>
                    <span>3</span>
                    <div>
                      <strong>Grow your collection</strong>
                      <p>
                        Save {settings.pack_cost} coins for a pack of {settings.pack_size} cards, or browse the
                        marketplace.
                      </p>
                    </div>
                  </li>
                </ol>
              )}
              <div className="hero-pillars" aria-label="How Hearthfront plays">
                <span>
                  <Layers3 size={17} />
                  <b>Build your crew</b>
                  <small>24 cards. Endless possibilities.</small>
                </span>
                <span>
                  <Swords size={17} />
                  <b>Outthink the enemy</b>
                  <small>Four lanes. One hidden plan.</small>
                </span>
                <span>
                  <Crown size={17} />
                  <b>Make every life count</b>
                  <small>Survivors become legends.</small>
                </span>
              </div>
              <section className="keep-overview" aria-label="Your keep at a glance">
                <button
                  type="button"
                  className="keep-stat-tile keep-stat-collection"
                  aria-label={`View collection: ${cards.length} cards, ${characterCards.length} characters and ${itemCount} items`}
                  onClick={() => {
                    navigate('collection');
                    setDeckMode(false);
                  }}
                >
                  <span className="keep-stat-heading">
                    <span className="keep-stat-icon">
                      <Layers3 size={22} />
                    </span>
                    <span>Your collection</span>
                    <ArrowUpRight className="keep-stat-link" size={17} />
                  </span>
                  <span className="keep-stat-value">
                    <strong>{count(cards.length)}</strong>
                    <span>cards to build with</span>
                  </span>
                  <span className="keep-stat-detail">
                    <span className="keep-stat-track keep-collection-track" aria-hidden="true">
                      <i style={{width: `${characterShare}%`}} />
                      <i
                        style={{
                          width: `${cards.length ? 100 - characterShare : 0}%`,
                        }}
                      />
                    </span>
                    <span className="keep-stat-legend">
                      <span>
                        <i />
                        {characterCards.length} characters
                      </span>
                      <span>
                        <i />
                        {itemCount} items
                      </span>
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  className="keep-stat-tile keep-stat-deck"
                  aria-label={`Edit battle deck: ${deck.length} of 24 slots filled`}
                  onClick={() => {
                    navigate('collection');
                    setDeckMode(true);
                  }}
                >
                  <span className="keep-stat-heading">
                    <span className="keep-stat-icon">
                      <Shield size={22} />
                    </span>
                    <span>Your battle deck</span>
                    <ArrowUpRight className="keep-stat-link" size={17} />
                  </span>
                  <span className="keep-stat-value">
                    <strong>
                      {deck.length}
                      <small> / 24</small>
                    </strong>
                    <span>cards in formation</span>
                  </span>
                  <span className="keep-stat-detail">
                    <span className="keep-deck-slots" aria-hidden="true">
                      {Array.from({length: 24}, (_, slot) => (
                        <i key={slot} className={slot < deck.length ? 'is-filled' : ''} />
                      ))}
                    </span>
                    <span className="keep-stat-caption">
                      {deck.length === 24 ? (
                        <>
                          <Check size={12} />
                          All 24 slots filled
                        </>
                      ) : (
                        <>
                          {Math.max(0, 24 - deck.length)} {24 - deck.length === 1 ? 'slot' : 'slots'} to fill
                        </>
                      )}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  className="keep-stat-tile keep-stat-crests"
                  aria-label={`Explore chapters: ${earnedCrests.length} crests earned`}
                  onClick={() => showChapter()}
                >
                  <span className="keep-stat-heading">
                    <span className="keep-stat-icon">
                      <Crown size={22} />
                    </span>
                    <span>Your crests</span>
                    <ArrowUpRight className="keep-stat-link" size={17} />
                  </span>
                  <span className="keep-stat-value">
                    <strong>{earnedCrests.length}</strong>
                    <span>editions unlocked</span>
                  </span>
                  <span className="keep-stat-detail">
                    <span className="keep-crest-collection" aria-hidden="true">
                      {earnedCrests.map((crest) => (
                        <EditionCrest key={crest.edition_id} editionId={crest.edition_id} size={25} />
                      ))}
                    </span>
                    <span className="keep-stat-caption">
                      <Compass size={13} /> Win chapters to unlock more
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  className="keep-stat-tile keep-stat-coins ph-no-capture ph-mask"
                  aria-label={`View wallet: ${count(me.account.balance)} coins available`}
                  onClick={() => navigate('wallet')}
                >
                  <span className="keep-stat-heading">
                    <span className="keep-stat-icon">
                      <Coins size={22} />
                    </span>
                    <span>Your coin pouch</span>
                    <ArrowUpRight className="keep-stat-link" size={17} />
                  </span>
                  <span className="keep-stat-value">
                    <strong className={count(me.account.balance).length > 10 ? 'keep-stat-long-number' : ''}>
                      {count(me.account.balance)}
                    </strong>
                    <span>coins available</span>
                  </span>
                  <span className="keep-stat-detail keep-wallet-detail">
                    <span>
                      <Wallet size={16} />
                      Open your wallet
                    </span>
                    <span className="keep-wallet-seal" aria-hidden="true">
                      <Coins size={30} strokeWidth={1.1} />
                    </span>
                  </span>
                </button>
              </section>
              <div className="home-columns">
                <section>
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">GOOD HEROES. MOSTLY.</span>
                      <h2>Meet your motley crew.</h2>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => {
                        navigate('collection');
                        setDeckMode(false);
                      }}
                    >
                      All cards <ArrowRight size={15} />
                    </button>
                  </div>
                  <div className="featured-cards">
                    {featured.map((c) => (
                      <GameCard card={c} key={c.id} onClick={() => inspectCard(c)} />
                    ))}
                  </div>
                </section>
                <aside className="keep-pack-feature">
                  <span className="keep-pack-eyebrow">A LITTLE MYSTERY</span>
                  <div className="keep-pack-stage" aria-hidden="true">
                    <span className="keep-pack-halo" />
                    <div className="keep-pack-scale">
                      <PackArtwork size={settings.pack_size} />
                    </div>
                  </div>
                  <h3>
                    Someone new
                    <br />
                    at the gate.
                  </h3>
                  <p>Unseal {settings.pack_size} random cards. Find a new angle for your next battle.</p>
                  <p className="keep-pack-earning">
                    AI skirmish and chapter victories earn {settings.win_reward ?? 10} coins toward your next pack.
                  </p>
                  <button className="button secondary keep-pack-button" onClick={() => showPack()}>
                    <span>
                      Explore packs <ArrowRight size={14} />
                    </span>
                    <span>
                      <Coins size={15} />
                      {count(settings.pack_cost)}
                    </span>
                  </button>
                </aside>
              </div>
              <CoinEarningPanel
                balance={me.account.balance}
                packCost={settings.pack_cost}
                winReward={settings.win_reward ?? 10}
                onEarnCoins={earnCoins}
                compact
              />
              <div className="starter-banner">
                <span className="banner-icon">
                  <ShieldCheck size={24} />
                </span>
                <div>
                  <h3>Everyone deserves a fighting chance.</h3>
                  <p>
                    Every character stays in your collection and starts each battle at full health. Try a new
                    strategy—they’ll be back.
                  </p>
                </div>
              </div>
              {history.length > 0 && (
                <section className="recent-battles">
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">TALES FROM THE FRONT</span>
                      <h2>Your recent battles.</h2>
                    </div>
                  </div>
                  <div className="battle-history">
                    {history.slice(0, 5).map((h) => (
                      <AsyncButton
                        key={h.id}
                        onClick={() => {
                          if (h.status === 'finished') {
                            changeRoute('battles', h.id);
                            scrollGameToTop();
                            return;
                          }
                          setBusy(true);
                          return api<Match>(`matches/${h.id}`)
                            .then((result) => {
                              if (result.status === 'active')
                                trackProductEvent('battle_resumed', battleAnalyticsProperties(result));
                              setMatch(result);
                              changeRoute('battle');
                              scrollGameToTop();
                            })
                            .catch((e) => notify((e as Error).message))
                            .finally(() => setBusy(false));
                        }}
                        disabled={busy}
                      >
                        <span className="history-icon">
                          <Swords size={18} />
                        </span>
                        <span>
                          <b>
                            {h.chapter_id
                              ? `${editionName(h.chapter_id)} · Stage ${h.stage_number}`
                              : h.status === 'active'
                                ? 'Battle in progress'
                                : h.winner === 'player'
                                  ? 'A fort well defended'
                                  : h.winner === 'draw'
                                    ? 'A mutual catastrophe'
                                    : 'A lesson from the woodlands'}
                          </b>
                          <small>
                            {h.status === 'active'
                              ? 'Active match'
                              : h.winner === 'player'
                                ? 'Victory'
                                : h.winner === 'draw'
                                  ? 'Draw'
                                  : 'Defeat'}{' '}
                            · Round {h.round} · {new Date(h.created_at).toLocaleDateString()}
                          </small>
                        </span>
                        <ArrowUpRight size={16} />
                      </AsyncButton>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
          {tab === 'chapters' && (
            <ChaptersPage
              campaign={campaign}
              editions={editions}
              selectedId={profileUsername}
              match={match}
              busy={busy}
              onSelect={showChapter}
              onStart={startStage}
              onResume={() => {
                if (match?.status === 'active') trackProductEvent('battle_resumed', battleAnalyticsProperties(match));
                changeRoute('battle');
              }}
              onPack={showPack}
              onCard={(card) => inspectCard(card, true)}
              onRetry={refreshCampaign}
              error={campaignError}
              winReward={settings.win_reward}
            />
          )}
          {tab === 'collection' && (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">THE PEOPLE (AND GEESE) IN YOUR CORNER</span>
                  <h1>Your collection.</h1>
                  <p>
                    Collect more choices, then choose exactly 24 cards for your deck. Use that same deck for chapters,
                    skirmishes, and alliance wars.
                  </p>
                </div>
                <button
                  className="button primary"
                  onClick={() => {
                    showPack();
                  }}
                >
                  <Package size={16} /> Explore packs
                </button>
              </div>
              <section className="collection-growth" aria-labelledby="collection-growth-title">
                <div>
                  <span className="eyebrow">MORE WAYS TO PLAY</span>
                  <h2 id="collection-growth-title">Grow your collection.</h2>
                  <p>
                    Open packs for {settings.pack_size} random cards, buy a specific card from another player, or craft
                    useful items. Earn chapter crests to access new editions.
                  </p>
                </div>
                <div className="collection-growth-actions">
                  <button className="button secondary" onClick={() => showPack()}>
                    <Package size={17} /> Card packs
                  </button>
                  <button className="button secondary" onClick={() => navigate('market')}>
                    <ShoppingBag size={17} /> Browse marketplace
                  </button>
                  <button className="button secondary" onClick={() => navigate('crafting')}>
                    <Hammer size={17} /> Craft items
                  </button>
                  <button className="text-button" onClick={() => showChapter()}>
                    Unlock editions <ArrowRight size={15} />
                  </button>
                </div>
              </section>
              <CoinEarningPanel
                balance={me.account.balance}
                packCost={settings.pack_cost}
                winReward={settings.win_reward ?? 10}
                onEarnCoins={earnCoins}
                compact
              />
              <div className="collection-tools">
                <div className="segmented">
                  <button className={!deckMode ? 'active' : ''} onClick={() => setDeckMode(false)}>
                    All cards <span>{cards.length}</span>
                  </button>
                  <button className={deckMode ? 'active' : ''} onClick={() => setDeckMode(true)}>
                    Your deck <span>{draft.length}/24</span>
                  </button>
                </div>
                <label className="search-field">
                  <Search size={17} />
                  <input
                    placeholder="Find a familiar face…"
                    aria-label="Search cards"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                <select aria-label="Filter collection" value={filter} onChange={(e) => setFilter(e.target.value)}>
                  <option value="all">All cards</option>
                  <option value="character">Characters</option>
                  <option value="item">Items</option>
                  <option value="nature">Nature</option>
                  <option value="water">Water</option>
                  <option value="fire">Fire</option>
                  <option value="lightning">Lightning</option>
                </select>
              </div>
              <div className="collection-edition-filter">
                <label>
                  Edition{' '}
                  <select
                    aria-label="Filter collection by edition"
                    value={editionFilter}
                    onChange={(event) => setEditionFilter(event.target.value)}
                  >
                    <option value="all">All editions</option>
                    {editions.map((edition) => (
                      <option key={edition.id} value={edition.id}>
                        {edition.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="text-button" onClick={() => showChapter()}>
                  Explore every edition <ArrowRight size={13} />
                </button>
              </div>
              <div className="deck-toolbar">
                <div>
                  <Shield size={19} />
                  <span>
                    <b>{draft.length} / 24 cards</b> in your deck · Maximum 2 copies of each card
                  </span>
                </div>
                <div>
                  {deckDirty && (
                    <button className="text-button" onClick={() => setDraft(deck)}>
                      Reset
                    </button>
                  )}
                  <AsyncButton
                    className="button secondary slim"
                    disabled={busy || !deckDirty || draft.length !== 24}
                    onClick={saveDeck}
                  >
                    <Check size={15} /> Save deck
                  </AsyncButton>
                </div>
              </div>
              <p className="shared-deck-help">
                <Layers3 size={16} aria-hidden="true" />
                <span>
                  One deck for every mode. Save changes for your next battle; battles already underway keep their
                  starting lineup. Used items or sold cards are replaced with available starters.
                </span>
              </p>
              <div className="collection-grid">
                {visibleCards.map((c) => (
                  <div className="collection-entry" key={c.id}>
                    <GameCard card={c} onClick={() => inspectCard(c)} badge={c.listed ? 'For sale' : undefined} />
                    <button
                      className={`deck-add ${draft.includes(c.id) ? 'in-deck' : ''}`}
                      onClick={() => toggleDeck(c)}
                      disabled={c.listed}
                    >
                      {draft.includes(c.id) ? (
                        <>
                          <Check size={13} /> In deck · remove
                        </>
                      ) : (
                        <>
                          <Plus size={13} /> Add to deck
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
              {!visibleCards.length && (
                <div className="empty-state">
                  <Layers3 />
                  <h2>No cards here. Yet.</h2>
                  <p>
                    {deckMode
                      ? 'Add cards from your collection to assemble your deck.'
                      : 'Try another search or open a pack to grow your collection.'}
                  </p>
                  {deckMode && (
                    <button className="button secondary" onClick={() => setDeckMode(false)}>
                      Browse collection
                    </button>
                  )}
                </div>
              )}
            </>
          )}
          {tab === 'market' && (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">ONE HERO’S FAREWELL. ANOTHER’S FRESH START.</span>
                  <h1>The village market.</h1>
                  <p>Find a new companion. Pass on a veteran. Every card carries its history.</p>
                </div>
                <button
                  className="button primary"
                  onClick={() => {
                    setListingCard(tradeable[0]?.id || '');
                    setModal('list');
                  }}
                >
                  <Plus size={17} /> Sell a card
                </button>
              </div>
              <div className="market-note">
                <Coins size={20} />
                <p>
                  Fixed prices. Hearthfront coins. A {settings.marketplace_fee_percent}% fee on each sale is burned.
                  Starter cards stay with their original commander.
                </p>
              </div>
              <CoinEarningPanel
                balance={me.account.balance}
                packCost={settings.pack_cost}
                winReward={settings.win_reward ?? 10}
                onEarnCoins={earnCoins}
                compact
              />
              <div className="collection-tools">
                <div className="segmented">
                  <button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
                    All listings
                  </button>
                  <button className={filter === 'mine' ? 'active' : ''} onClick={() => setFilter('mine')}>
                    My listings <span>{listings.filter((l) => l.mine).length}</span>
                  </button>
                </div>
                <label className="search-field">
                  <Search size={17} />
                  <input
                    placeholder="Search the market…"
                    aria-label="Search market"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
              </div>
              <div className="market-grid">
                {listings
                  .filter(
                    (l) => (filter !== 'mine' || l.mine) && l.card.name.toLowerCase().includes(query.toLowerCase()),
                  )
                  .map((l) => (
                    <div className="market-entry" key={l.id}>
                      <GameCard card={l.card} onClick={() => inspectCard(l.card, true)} />
                      <span className="seller">Offered by {l.mine ? 'you' : l.seller}</span>
                      {listingLocked(l) && (
                        <div className="market-access-lock">
                          <p>
                            <LockKeyhole size={13} />
                            <span>
                              {l.lock_reason ||
                                `Earn the ${l.required_crest_name || `${editionName(l.card.edition_id)} Crest`} to own this card.`}
                            </span>
                          </p>
                          <button onClick={() => showChapter(l.card.edition_id)}>
                            Explore the chapter <ArrowRight size={12} />
                          </button>
                        </div>
                      )}
                      <AsyncButton
                        className={`button ${l.mine ? 'secondary' : 'primary'} wide`}
                        disabled={busy || listingLocked(l) || (!l.mine && me.account.balance < l.price)}
                        onClick={() => listingAction(l)}
                      >
                        {l.mine ? 'Cancel listing' : listingLocked(l) ? 'Crest required' : 'Buy card'}
                        <span>
                          <Coins size={14} />
                          {count(l.price)}
                        </span>
                      </AsyncButton>
                      {!l.mine && !listingLocked(l) && me.account.balance < l.price && (
                        <p className="market-coin-shortfall">
                          You need {count(l.price - me.account.balance)} more coins. Win an AI skirmish or chapter
                          battle to earn {settings.win_reward ?? 10}.
                        </p>
                      )}
                    </div>
                  ))}
              </div>
              {!listings.filter(
                (l) => (filter !== 'mine' || l.mine) && l.card.name.toLowerCase().includes(query.toLowerCase()),
              ).length && (
                <div className="empty-state market-empty">
                  <ShoppingBag size={40} />
                  <h2>{filter === 'mine' ? 'Your stall is ready.' : 'The market is quiet.'}</h2>
                  <p>
                    {filter === 'mine'
                      ? 'Cards you list for sale will appear here. Remove a collectible card from your deck to sell it.'
                      : 'No listings yet. Open a pack to find tradeable cards, then be the first to set up shop.'}
                  </p>
                  <button
                    className="button secondary"
                    onClick={() => {
                      showPack();
                    }}
                  >
                    Explore card packs <ArrowRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
          {tab === 'wallet' && (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">FOR PACKS, POTIONS, AND POSSIBILITIES</span>
                  <h1>Your coin pouch.</h1>
                  <p>Win battles, earn coins, and choose your next recruit.</p>
                </div>
                {me.user.is_staff && (
                  <button
                    className="button secondary"
                    onClick={() => {
                      setAmount('');
                      setModal('grant');
                    }}
                  >
                    <Crown size={16} /> Grant coins
                  </button>
                )}
              </div>
              <CoinEarningPanel
                balance={me.account.balance}
                packCost={settings.pack_cost}
                winReward={settings.win_reward ?? 10}
                onEarnCoins={earnCoins}
              />
              <div className="wallet-top ph-no-capture ph-mask">
                <div className="wallet-balance">
                  <span className="eyebrow">AVAILABLE BALANCE</span>
                  <div>
                    <Coins size={34} />
                    <strong>{count(me.account.balance)}</strong>
                    <span>coins</span>
                  </div>
                  <p>Coins buy packs and cards to expand your collection.</p>
                  <button className="button gold" onClick={() => setTransferTo(null)}>
                    <ArrowUpRight size={17} /> Transfer coins
                  </button>
                </div>
                <div className="wallet-address">
                  <span className="round-icon">
                    <ArrowDownLeft size={22} />
                  </span>
                  <h2>Send coins to your keep.</h2>
                  <p>Other Hearthfront players can send you game coins by selecting your username.</p>
                  <label>Your Hearthfront wallet</label>
                  <div className="address-box">
                    <code>{me.account.account_number}</code>
                    <button onClick={() => void copyAccount()} aria-label="Copy account number">
                      <Copy size={17} />
                    </button>
                  </div>
                  <small>
                    Hearthfront coins are earned and spent inside this game. They are separate from TNB and your other
                    currencies.
                  </small>
                </div>
              </div>
              <div className="section-heading">
                <div>
                  <span className="eyebrow">EVERY COIN HAS A STORY</span>
                  <h2>Recent activity.</h2>
                </div>
              </div>
              <div className="transactions ph-no-capture ph-mask">
                {(wallet.events || wallet.transactions || []).length ? (
                  (wallet.events || wallet.transactions).map((e: any, i: number) => (
                    <div className="transaction" key={e.id || i}>
                      <span className={`transaction-icon ${Number(e.amount) > 0 ? 'incoming' : ''}`}>
                        {Number(e.amount) > 0 ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                      </span>
                      <div>
                        <b>
                          {e.description ||
                            e.reason ||
                            String(e.kind || e.type || 'Coin transfer').replaceAll('_', ' ')}
                        </b>
                        <small>
                          {e.created_at || e.timestamp ? new Date(e.created_at || e.timestamp).toLocaleString() : ''}
                        </small>
                      </div>
                      <span className={Number(e.amount) > 0 ? 'positive' : ''}>
                        {Number(e.amount) > 0 ? '+' : ''}
                        {count(Number(e.amount))} <Coins size={14} />
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="empty-state">
                    <Coins size={32} />
                    <h3>A fresh coin pouch.</h3>
                    <p>Transfers, pack purchases, and marketplace activity will appear here.</p>
                  </div>
                )}
              </div>
              <div className="subtle-note">
                <ShieldCheck size={17} />
                <p>
                  Each AI skirmish or chapter victory earns {settings.win_reward ?? 10} coins. Practice and alliance
                  wars do not award victory coins. You can also receive transfers or sell tradeable cards in the
                  marketplace.
                </p>
              </div>
            </>
          )}
          {tab === 'battle' && match && (
            <Battle
              // Continuing to the next stage starts a new battle in place.
              key={match.id}
              match={match}
              setMatch={setMatch}
              refresh={refresh}
              onContinue={(next) => {
                trackProductEvent('stage_continue_selected', {
                  mode: 'campaign',
                  edition_id: next.edition_id,
                  stage_number: next.stage_number,
                });
                return startStage(next.edition_id, next.stage_number);
              }}
              onExit={() => {
                if (match.chapter_id) showChapter(match.chapter_id);
                else navigate('keep');
                void refresh().catch((cause) => notify((cause as Error).message));
              }}
              notify={notify}
            />
          )}
          {tab === 'battle' && !match && (
            <section className="empty-state" aria-labelledby="battle-empty-title">
              <Shield size={36} strokeWidth={1.4} />
              <h1 id="battle-empty-title">No battle in progress.</h1>
              <p>Return to your keep to prepare your deck and start your next battle.</p>
              <button className="button primary" onClick={() => navigate('keep')}>
                Back to your keep <ArrowRight size={16} />
              </button>
            </section>
          )}
        </main>
      )}
      <footer>
        <Logo />
        <span>UNLIKELY HEROES. UNFORGETTABLE STORIES.</span>
        <button onClick={showGuide}>
          Field guide <ArrowUpRight size={12} />
        </button>
      </footer>
      {battleNotice && match?.status === 'active' && (
        <BattleNotice
          reason={battleNotice}
          onClose={() => setBattleNotice(null)}
          onSignOut={async () => {
            siteNavigate(PATH_AUTHENTICATION.LOGOUT);
            setBattleNotice(null);
          }}
          onReturn={returnToBattle}
        />
      )}
      {me && transferTo !== undefined && (
        <SendCoinsModal
          me={me}
          fee={transactionFee}
          initialRecipient={transferTo}
          onClose={() => setTransferTo(undefined)}
          onSent={() => {
            setTransferTo(undefined);
            setProfileRefreshKey((value) => value + 1);
            notify('Coins sent successfully.', 'success');
            void refresh().catch(() => notify('Coins were sent. Refresh the page to update your balance.'));
          }}
        />
      )}
      {detail && (
        <div
          className="modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setDetail(null);
          }}
        >
          <div className="modal card-detail" role="dialog" aria-modal="true" aria-label={detail.name}>
            <button className="modal-close" onClick={() => setDetail(null)} aria-label="Close">
              <X />
            </button>
            <div className="detail-card-preview" aria-hidden="true" inert>
              <GameCard card={detail} />
            </div>
            <div className="detail-art">
              <CharacterArt
                name={detail.name}
                element={detail.element}
                item={detail.type === 'item'}
                sizes="auto, (max-width: 740px) calc(100vw - 48px), 280px"
              />
            </div>
            <div className="detail-content">
              <button
                className="edition-label detail-edition"
                onClick={() => showChapter(detail.edition_id || 'hearthlands')}
              >
                <EditionCrest editionId={detail.edition_id} size={22} />
                {editionName(detail.edition_id)} edition <ArrowRight size={12} />
              </button>
              <span className="eyebrow">
                {detail.rarity} · {detail.type} {detail.starter ? '· STARTER' : ''}
              </span>
              <h2>{detail.name}</h2>
              <CardDescription card={detail} />
              {detail.type === 'character' ? (
                <>
                  <div className="detail-stats">
                    <span>
                      <b>{detail.effective_attack ?? detail.attack}</b>Attack
                    </span>
                    <span>
                      <b>
                        {detail.health}/{detail.max_health}
                      </b>
                      Health
                    </span>
                    <span>
                      <b>{detail.play_cost}</b>Play cost
                    </span>
                    <span>
                      <b>{detail.attack_cost}</b>Attack cost
                    </span>
                  </div>
                  <div className="xp-line">
                    <span>
                      Level {detail.level || 1} / {settings.max_level ?? MAX_LEVEL}
                    </span>
                    <span>
                      {detail.xp || 0} XP · {detail.battles || 0} battles · {detail.wins || 0} wins
                    </span>
                  </div>
                  <p className="detail-note">
                    Characters stay in their collection and start every battle at full health.{' '}
                    {detail.starter && 'Starter cards cannot be traded.'}
                  </p>
                </>
              ) : (
                <p className="detail-note">
                  Single use. Attach to one of your characters during the Plan phase. Each character can hold one heal,
                  one boost, and one shield per round.
                </p>
              )}
              <CardLevelStats card={detail} />
              {me && !canOwnEdition(detail.edition_id, me.unlocked_edition_ids) && (
                <div className="detail-access-lock">
                  <LockKeyhole size={14} /> Earn the {editionName(detail.edition_id)} Crest to own cards from this
                  edition.{' '}
                  <button className="text-button" onClick={() => showChapter(detail.edition_id)}>
                    Explore its chapter <ArrowRight size={12} />
                  </button>
                </div>
              )}
              {!detailReadOnly && me && cards.some((c) => c.id === detail.id) && (
                <div className="detail-actions">
                  <button className="button secondary" disabled={detail.listed} onClick={() => toggleDeck(detail)}>
                    {draft.includes(detail.id) ? 'Remove from deck' : 'Add to deck'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {modal === 'pack' && me && (
        <PackExperience
          cost={settings.pack_cost}
          size={settings.pack_size}
          balance={me.account.balance}
          winReward={settings.win_reward ?? 10}
          onEarnCoins={earnCoins}
          editions={editions}
          editionId={packEditionId}
          onEdition={setPackEditionId}
          onChapter={showChapter}
          onPurchase={() => purchasePack(packEditionId)}
          onClose={() => setModal(null)}
          onCollection={() => {
            setModal(null);
            navigate('collection');
            setDeckMode(false);
          }}
        />
      )}
      {modal && modal !== 'pack' && (
        <div
          className="modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setModal(null);
          }}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label={modal === 'list' ? 'Sell a card' : modal === 'grant' ? 'Grant coins' : 'Transfer coins'}
          >
            <button className="modal-close" onClick={() => setModal(null)} aria-label="Close">
              <X />
            </button>
            {modal === 'list' && (
              <>
                <ShoppingBag className="modal-symbol" />
                <span className="eyebrow">SET UP YOUR STALL</span>
                <h2>A new home for a hero.</h2>
                <p>
                  Choose a collectible card outside your deck. Characters keep their level and battle record. Every
                  character begins battles at full health. Items are single-use.
                </p>
                <form className="ph-no-capture ph-mask" onSubmit={createListing}>
                  <label>
                    Card
                    <select value={listingCard} onChange={(e) => setListingCard(e.target.value)} required>
                      <option value="">Choose a card</option>
                      {tradeable.map((c) => (
                        <option value={c.id} key={c.id}>
                          {c.name}
                          {c.type === 'character'
                            ? ` · Lv. ${c.level} · ${c.health}/${c.max_health} HP`
                            : ' · Single-use'}
                        </option>
                      ))}
                    </select>
                  </label>
                  {!tradeable.length && (
                    <p className="form-hint">
                      No eligible cards yet. Open a pack, then remove a collectible card from your deck to sell it.
                    </p>
                  )}
                  <label>
                    Price in coins
                    <input
                      type="number"
                      min="1"
                      step="1"
                      max="1000000000"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      required
                    />
                  </label>
                  <div className="fee-note">
                    {settings.marketplace_fee_percent}% of the sale price is burned. Your listed card cannot be used in
                    a deck.
                  </div>
                  <AsyncButton
                    loading={busy}
                    loadingLabel="Saving…"
                    className="button primary wide"
                    disabled={busy || !listingCard}
                  >
                    List card for sale <ArrowRight size={16} />
                  </AsyncButton>
                </form>
              </>
            )}
            {modal === 'grant' && (
              <>
                <Crown className="modal-symbol" />
                <span className="eyebrow">ADMINISTRATION</span>
                <h2>Stock a coin pouch.</h2>
                <p>Grant Hearthfront game coins to a player account.</p>
                <form className="ph-no-capture ph-mask" onSubmit={grant}>
                  <label>
                    Player username
                    <input value={grantUser} onChange={(e) => setGrantUser(e.target.value)} required />
                  </label>
                  <label>
                    Amount in coins
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      required
                    />
                  </label>
                  <AsyncButton loading={busy} loadingLabel="Saving…" className="button primary wide" disabled={busy}>
                    Grant coins
                  </AsyncButton>
                </form>
              </>
            )}
          </div>
        </div>
      )}
      {toast && (
        <div
          key={toast.id}
          className={`toast toast-${toast.severity}`}
          role={toast.severity === 'error' ? 'alert' : 'status'}
          aria-live={toast.severity === 'error' ? 'assertive' : 'polite'}
          aria-atomic="true"
        >
          {toast.severity === 'error' ? (
            <AlertCircle className="toast-icon" size={19} aria-hidden="true" />
          ) : (
            <Check className="toast-icon" size={19} aria-hidden="true" />
          )}
          <span className="toast-message">{toast.message}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss notification">
            <X size={16} />
          </button>
        </div>
      )}
    </>
  );
}
