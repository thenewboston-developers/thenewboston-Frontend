import {
  memo,
  RefObject,
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useOptimistic,
  useRef,
  useState,
} from 'react';
import {useSelector} from 'react-redux';
import {Link, useLocation, useNavigate} from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Backpack,
  BookOpen,
  Check,
  CircleCheck,
  ClipboardList,
  Hammer,
  Info,
  LayoutDashboard,
  LoaderCircle,
  LogIn,
  LucideIcon,
  Map as MapIcon,
  RefreshCw,
  Scale,
  Store,
  Swords,
  TriangleAlert,
  Users,
  Vote,
  X,
} from 'lucide-react';

import {PATH_AUTHENTICATION} from 'constants/paths';
import useArcadeSounds from 'hooks/useArcadeSounds';
import {getSelf} from 'selectors/state';
import {TribesAction, TribesEmblemUpload, TribesPanelProps, TribesState} from 'types/tribes';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';
import {getAuthenticationPath} from 'utils/authentication';
import {captureGameplayEvent} from 'utils/gameplayAnalytics';
import {onTribesMessage} from 'utils/tribesChat';

import CountryHero from './art/CountryHero';
import {HeroPhase} from './art/HeroScene';
import ItemIcon from './art/ItemIcon';
import Leaderboard from './Career/Leaderboard';
import AnimatedNumber from './components/AnimatedNumber';
import Countdown from './components/Countdown';
import Flag from './components/Flag';
import Masthead from './components/Masthead';
import SoundToggle from './components/SoundToggle';
import {plotTiebreak, standingsFor} from './History/standings';
import {UnreadBadge} from './Messages/Styles';
import {electionPhase, electionSchedule} from './Rosters/elections';
import {overthrowVoteNeeded} from './Rosters/overthrow';
import Activity from './Activity';
import Career from './Career';
import Collect from './Collect';
import {date, day, hallLink, marketLink, plural} from './common';
import Dashboard from './Dashboard';
import Guide from './Guide';
import History from './History';
import Inventory from './Inventory';
import Jobs from './Jobs';
import Locked from './Locked';
import Market from './Market';
import Messages from './Messages';
import Military from './Military';
import {NoticeContext} from './notices';
import PublicGuide from './PublicGuide';
import {requestsWaiting} from './requests';
import Rosters from './Rosters';
import {actionSound, stateSounds} from './sounds';
import * as S from './Styles';
import Tournaments from './Tournaments';
import {useTribes} from './useTribes';
import Workers from './Workers';
import World from './World';

// The sections a player works in come first. The rosters are looked at now and then, so they follow those. The
// war log records attacks throughout the tournament. The market is entered at a marketplace on the map, so it has a section of its own only in a
// game where no marketplace stands. The job board is the whole world's, so it is a section rather than a building.
const SECTIONS: {icon: LucideIcon; id: string; text: string}[] = [
  {icon: LayoutDashboard, id: 'home', text: 'Overview'},
  {icon: MapIcon, id: 'world', text: 'World'},
  {icon: Hammer, id: 'work', text: 'Work'},
  {icon: Backpack, id: 'inventory', text: 'Inventory'},
  {icon: Store, id: 'market', text: 'Marketplace'},
  {icon: ClipboardList, id: 'jobs', text: 'Job board'},
  {icon: Swords, id: 'military', text: 'Military'},
  {icon: BookOpen, id: 'history', text: 'History'},
  {icon: Users, id: 'rosters', text: 'Countries'},
  {icon: BookOpen, id: 'guide', text: 'How to play'},
];

// Shown for a moment after the server confirms an action, so every move gets an answer
const CONFIRMATIONS: Record<string, string> = {
  cancel_builds: 'Constructions cancelled. Unused materials returned.',
  cancel_contract: 'Job taken down. The TNB it had not paid out is back.',
  cancel_job: 'Work cancelled. Unused materials returned.',
  cancel_listing: 'Listing cancelled. Committed goods or TNB released.',
  create_listing: 'Your listing is on the market.',
  deliver_contract: 'Delivered and paid.',
  deploy: 'Weapon orders saved.',
  fill_listing: 'Trade complete.',
  fill_listings: 'Trade complete.',
  launch_attack: 'Attack launched. Its progress is public until it lands.',
  post_contract: 'Your job is on the board. Its reward is set aside.',
  purchase_land: 'Settlement queued. The plot becomes usable when your claim finishes.',
  move_units: 'Weapons moved.',
  queue_builds: 'Added to your queue.',
  queue_job: 'Added to your queue.',
  collect_all: 'Collected into the warehouse and food store.',
  collect_building: 'Collected.',
  collect_resource: 'Collected.',
  vote: 'Vote saved.',
  grant_asset_access: 'Access to shared assets granted.',
  join_country: 'You joined the country.',
  accept_invite: 'Invitation accepted.',
  decline_invite: 'Invitation declined.',
  withdraw_invite: 'Invitation withdrawn.',
  speed_up: 'Construction completed.',
  transfer_items: 'Goods moved.',
  treasury_deposit: 'Deposited into the treasury.',
  treasury_withdraw: 'Withdrawn to your wallet.',
  upgrade_pack: 'Your pack is bigger.',
};

const ALERT_TIME = 8000;
const DAY = 86400000;
// Sections that were folded into another one or renamed. An address from then opens the section that took them in.
const MOVED: Record<string, string> = {pack: 'inventory', production: 'work', tribe: 'rosters'};
// The address a notification about a country's government opens. It leads to the town hall, or to the Countries page
// where none stands.
const TOWN_HALL = 'town-hall';
// A move that takes longer than this to be answered says so, so a slow connection never looks like a dead button
const SLOW = 900;
// News the game brings by itself is heard a moment after the sound of the action that brought it
const NEWS_DELAY = 220;
// Messages that arrive together are read in one go
const MESSAGE_READ_DELAY = 250;
// The landscape changes with country membership or tournament phase, not with the clock.
const Scene = memo(CountryHero);

// Moving the highlight or fading the edges during a swipe must not render the tournament panel again before paint.
const SectionTabs = memo(
  ({
    current,
    jobs,
    leaderVoteNeeded,
    marketTab,
    navigation,
    onSelect,
    requests,
    unreadChat,
    unreadLetters,
    upcoming,
    voteNeeded,
  }: {
    current: string;
    jobs: boolean;
    leaderVoteNeeded: boolean;
    marketTab: boolean;
    navigation: RefObject<HTMLDivElement | null>;
    onSelect: (id: string) => void;
    requests: number;
    unreadChat: number;
    unreadLetters: number;
    upcoming: boolean;
    voteNeeded: boolean;
  }) => {
    const [edges, setEdges] = useState({left: false, right: false});
    const [indicator, setIndicator] = useState<{left: number; width: number} | null>(null);
    const [pending, setPending] = useOptimistic<string | null>(null);
    const requestsTab = upcoming ? 'home' : 'rosters';
    // The job board has a tab once the server keeps one
    const sections = SECTIONS.filter(
      (entry) =>
        !(upcoming && entry.id === 'rosters') && (entry.id !== 'market' || marketTab) && (entry.id !== 'jobs' || jobs),
    );

    // Places the sliding highlight under the current section and notes which edges of the navigation are cut off
    const handleMeasure = useCallback(() => {
      const scroller = navigation.current;
      if (!scroller) return;
      const item = scroller.querySelector<HTMLElement>('[aria-current="page"]');
      if (item) {
        const {offsetLeft: left, offsetWidth: width} = item;
        setIndicator((value) => (value?.left === left && value.width === width ? value : {left, width}));
      }
      const left = scroller.scrollLeft > 4;
      const right = scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 4;
      setEdges((value) => (value.left === left && value.right === right ? value : {left, right}));
    }, [navigation]);

    // Give the pressed button immediate feedback. React can yield to input while mounting a large section.
    // Keep aria-current and the scroll position on the displayed section until navigation commits.
    const handleSelect = (id: string) => {
      startTransition(() => {
        setPending(id);
        onSelect(id);
      });
    };

    // Slide the highlight under the current section and keep that section in view on narrow screens
    useLayoutEffect(() => {
      handleMeasure();
      const scroller = navigation.current;
      const item = scroller?.querySelector<HTMLElement>('[aria-current="page"]');
      if (scroller && item && scroller.scrollWidth > scroller.clientWidth) {
        scroller.scrollTo?.({
          behavior: 'smooth',
          left: item.offsetLeft - (scroller.clientWidth - item.offsetWidth) / 2,
        });
      }
    }, [
      current,
      handleMeasure,
      leaderVoteNeeded,
      navigation,
      requests,
      sections.length,
      unreadChat,
      unreadLetters,
      voteNeeded,
    ]);

    // Labels change width when the window resizes or the interface font finishes loading
    useEffect(() => {
      window.addEventListener('resize', handleMeasure);
      document.fonts?.ready.then(handleMeasure).catch(() => undefined);
      return () => window.removeEventListener('resize', handleMeasure);
    }, [handleMeasure]);

    // What waits for the player in a section, counted on its tab
    const renderCount = (id: string) => {
      // The conversations are on the overview
      const chat = id === 'home' ? unreadChat : 0;
      const letters = id === 'home' ? unreadLetters : 0;
      const waiting = id === requestsTab ? requests : 0;
      // The ballot and invitations share a tab badge
      const ballot = id === requestsTab && voteNeeded ? 1 : 0;
      const leaderVote = id === requestsTab && leaderVoteNeeded ? 1 : 0;
      if (!chat && !letters && !waiting && !ballot && !leaderVote) return null;
      const label = [
        chat ? `${plural(chat, 'unread message')} in your country’s chat` : '',
        letters ? `${letters} unread diplomacy messages` : '',
        waiting ? `${plural(waiting, 'invitation')} waiting for your answer` : '',
        ballot ? 'your vote in the election is needed' : '',
        leaderVote ? 'your vote on replacing the leader is needed' : '',
      ]
        .filter(Boolean)
        .join(', ');
      return (
        <UnreadBadge aria-label={label} role="status">
          {chat + letters + waiting + ballot + leaderVote}
        </UnreadBadge>
      );
    };

    return (
      <S.NavScroller $fadeLeft={edges.left} $fadeRight={edges.right} onScroll={handleMeasure} ref={navigation}>
        {indicator && <S.NavIndicator style={{transform: `translateX(${indicator.left}px)`, width: indicator.width}} />}
        {sections.map(({icon: Icon, id, text}) => (
          <S.NavItem
            {...analyticsTarget(id)}
            $active={current === id}
            $plain={!indicator}
            aria-busy={pending === id || undefined}
            aria-current={current === id ? 'page' : undefined}
            key={id}
            onClick={() => handleSelect(id)}
          >
            {pending === id ? (
              <S.Spinner aria-hidden>
                <LoaderCircle size={16} />
              </S.Spinner>
            ) : (
              <Icon size={16} strokeWidth={2.2} />
            )}
            {text}
            {renderCount(id)}
          </S.NavItem>
        ))}
      </S.NavScroller>
    );
  },
);
SectionTabs.displayName = 'SectionTabs';

const TournamentGame = ({tournamentId, section}: {tournamentId: number; section?: string}) => {
  const [alerts, setAlerts] = useState<{id: number; text: string}[]>([]);
  const [dismissed, setDismissed] = useState('');
  const [slow, setSlow] = useState(false);
  const [toast, setToast] = useState<{id: number; text: string} | null>(null);
  const lastViewedSection = useRef('');
  const location = useLocation();
  const navigate = useNavigate();
  const self = useSelector(getSelf);
  const game = useTribes(self.id, tournamentId);
  const alertTimers = useRef<number[]>([]);
  const container = useRef<HTMLDivElement>(null);
  // The reading of the game before this one, which the next is compared with to hear what happened in between
  const heard = useRef<TribesState | null>(null);
  const navigation = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  // Whether the navigation was pinned to the top of the screen when the player asked for another section
  const pinned = useRef<boolean | null>(null);
  const {playSound, soundEnabled, toggleSound} = useArcadeSounds('tribes');
  const sequence = useRef(0);
  const {
    act,
    busy,
    error,
    loading,
    now,
    pending,
    readFailed,
    refresh,
    retry,
    retrying,
    state,
    takeNotice,
    unconfirmed,
    uploadEmblem,
  } = game;
  const loaded = !!state;
  // What the game said when it refused the player's last action. Reading the game again does not change that answer.
  const refusal = error && !readFailed && !unconfirmed ? error : '';
  const lastRefusal = useRef(refusal);
  lastRefusal.current = refusal;
  // The section that was open before the one open now
  const refusalSection = useRef('');
  const working = busy && !unconfirmed;

  const moved = section ? MOVED[section] : undefined;
  // Until the game is read, an address for the town hall shows the Countries tab, which is where it leads without one
  const requested = section === TOWN_HALL ? 'rosters' : (moved ?? section);
  const tab = SECTIONS.some((entry) => entry.id === requested) ? requested! : 'home';
  const tribe = state?.tribes.find((entry) => entry.id === state.viewer?.tribe_id);
  // Where an address for the town hall leads
  const hallPath = state ? hallLink(tribe) : null;
  // Where the market is entered: a marketplace on the map, or the market's own section in a game without one
  const marketPath = state ? marketLink(state, tribe) : null;
  const unreadLetters = state?.diplomacy_unread?.reduce((total, entry) => total + entry.unread_count, 0) ?? 0;
  const unreadChat = state?.chat_unread?.unread_count ?? 0;
  const status = state?.tournament.status;
  const startsAt = state ? new Date(state.tournament.starts_at).getTime() : 0;
  const endsAt = state ? new Date(state.tournament.ends_at).getTime() : 0;
  const active = status === 'active' && now < endsAt;
  const hasAssetAccess = state?.viewer?.has_asset_access !== false;
  // The lobby is the overview while tribes form, and the final standings is the overview once a tournament is over
  let selected = tab;
  if (tab === 'home' && status === 'upcoming') selected = 'rosters';
  if (tab === 'home' && status === 'finished') selected = 'history';
  let current = tab;
  if (status === 'upcoming' && tab === 'rosters') current = 'home';
  // The market has a tab only where it is a section: once the game runs and no marketplace stands in it
  const marketTab = marketPath === 'market' && status !== 'upcoming';
  // Personal invitations appear on the Countries tab, or the overview before kickoff.
  const requests = state ? requestsWaiting(state) : 0;
  // The viewer's country is voting and the viewer has no vote in it that counts
  const ownElection = tribe ? electionSchedule(tribe.elections).current : undefined;
  const voteNeeded =
    !!tribe &&
    !!ownElection &&
    electionPhase(ownElection, now) === 'open' &&
    !tribe.members.some((member) => member.id === ownElection.my_vote);
  // The viewer's country is voting on whether to replace its leader and the viewer has not said for or against
  const leaderVoteNeeded = overthrowVoteNeeded(tribe, now);
  // The overview opens with the tall landscape. Every other section opens with one line, so its work starts near the
  // top of the screen.
  const slim = current !== 'home';
  const shown = useRef({slim, tab});

  let phase: HeroPhase = 'upcoming';
  if (status === 'active') phase = endsAt - now < DAY ? 'final' : 'active';
  if (status === 'finished') phase = 'finished';
  let headline = 'The world is in motion.';
  let statusLine = 'Tournament in progress';
  let timerLabel = 'Tournament ends in';
  if (tribe) headline = tribe.motto || 'Build, trade and defend. Choose when to strike.';
  if (status === 'active') {
    statusLine = `Day ${Math.min(Math.ceil((endsAt - startsAt) / DAY), Math.max(1, Math.floor((now - startsAt) / DAY) + 1))} of ${Math.ceil((endsAt - startsAt) / DAY)}`;
    if (!active) statusLine = 'Final standings are being prepared';
    else if (phase === 'final') statusLine = 'The tournament ends in hours';
  }
  if (status === 'upcoming') {
    headline = 'Build your world together. Protect your country and choose when to strike.';
    statusLine = 'Upcoming tournament';
    timerLabel = 'Tournament starts in';
  }
  if (status === 'finished') {
    headline = 'The tournament is complete. Every decision and every strike is now part of the record.';
    statusLine = 'Tournament complete';
  }
  if (!state) {
    headline = 'Build your world together. Protect your country and choose when to strike.';
    statusLine = 'Multiplayer strategy tournaments';
  }
  // A player's country names the page, and the tournament does for someone without one. "Tribes" is the game they
  // are both part of, so it is the small line above. While nothing is known yet the line is kept empty instead of
  // showing a name that is about to change.
  let heading = tribe?.name ?? state?.tournament.title ?? 'Tribes';
  if (!state && loading) heading = '';
  let headingSize: 'large' | 'medium' | 'small' = 'large';
  if (heading.length > 18) headingSize = heading.length > 40 ? 'small' : 'medium';

  // A short-lived message about something that went wrong, raised from anywhere in the game
  const handleAlert = useCallback((text: string) => {
    sequence.current += 1;
    const id = sequence.current;
    setAlerts((value) => [...value.filter((entry) => entry.text !== text), {id, text}].slice(-3));
    const timer = window.setTimeout(() => {
      setAlerts((value) => value.filter((entry) => entry.id !== id));
      alertTimers.current = alertTimers.current.filter((entry) => entry !== timer);
    }, ALERT_TIME);
    alertTimers.current.push(timer);
  }, []);

  const handleAct = useCallback<TribesAction>(
    async (action, data) => {
      const success = await act(action, data);
      // The server's own account of what the action did comes before the stock answer, as after a collection that
      // left goods behind
      const text = takeNotice() || CONFIRMATIONS[action];
      if (success && text) setToast({id: Date.now(), text});
      // Every answer can be heard as well: the sound of what was done, or a dull one when it was refused. Nothing
      // plays until the player has turned sound on.
      const sound = success ? actionSound(action, data) : 'refuse';
      if (sound) playSound(sound);
      return success;
    },
    [act, playSound, takeNotice],
  );

  const handleGo = useCallback(
    (next: string) => {
      // The navigation is pinned once it has left its place under the header
      const bar = navigation.current?.parentElement;
      const header = bar?.previousElementSibling;
      if (bar?.parentElement && header && next.split('?')[0] !== shown.current.tab) {
        const gap = parseFloat(window.getComputedStyle(bar.parentElement).rowGap) || 0;
        pinned.current = bar.getBoundingClientRect().top - header.getBoundingClientRect().bottom > gap + 1;
      }
      navigate(`/tribes/tournaments/${tournamentId}/${next}`);
    },
    [navigate, tournamentId],
  );

  const handleRetry = async () => {
    if (await retry()) setToast({id: Date.now(), text: 'Your last action went through.'});
  };

  const handleUploadEmblem = useCallback<TribesEmblemUpload>(
    async (image) => {
      const success = await uploadEmblem(image);
      if (success) setToast({id: Date.now(), text: 'Your emblem is flying.'});
      return success;
    },
    [uploadEmblem],
  );

  // The vote on the leader is at the town hall, or on the Countries page in a game that has none
  const handleLeaderVote = () => {
    if (tribe?.sites?.town_hall) handleGo(hallLink(tribe));
    else if (selected === 'rosters')
      document.getElementById('replace-leader')?.scrollIntoView?.({behavior: 'smooth', block: 'start'});
    else handleGo('rosters');
  };

  // The ballot is at the town hall. Before kickoff none stands, and the ballot is on the Countries page, which is the
  // overview while countries form.
  const handleVote = () => {
    if (status !== 'upcoming' && tribe?.sites?.town_hall) handleGo(hallLink(tribe));
    else if (selected === 'rosters')
      document.getElementById('election')?.scrollIntoView?.({behavior: 'smooth', block: 'start'});
    else handleGo('rosters');
  };

  useEffect(() => {
    if (lastViewedSection.current === tab) return;
    lastViewedSection.current = tab;
    captureGameplayEvent('game_section_viewed', 'tribes', {section: tab});
  }, [tab]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 3400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // A message in this tournament is read as soon as the site hears of it, rather than at the next regular reading, so
  // the conversation keeps up with the people in it
  useEffect(() => {
    let timer: number | undefined;
    const stop = onTribesMessage((id) => {
      if (id !== tournamentId) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => refresh(), MESSAGE_READ_DELAY);
    });
    return () => {
      stop();
      window.clearTimeout(timer);
    };
  }, [refresh, tournamentId]);

  // The player's own work finishing and a message arriving are heard wherever they are in the game. Every reading
  // becomes the one the next is compared with, heard or not, so nothing old is ever played back.
  useEffect(() => {
    if (!state) return;
    stateSounds(heard.current, state).forEach((sound, index) => playSound(sound, NEWS_DELAY + index * 160));
    heard.current = state;
  }, [playSound, state]);

  // A dismissed error may come back the next time the same thing goes wrong
  useEffect(() => {
    if (!error) setDismissed('');
  }, [error]);

  // A refused action is news for a moment, like every other alert, so it goes away by itself
  useEffect(() => {
    if (!refusal) return undefined;
    const timer = window.setTimeout(() => setDismissed(refusal), ALERT_TIME);
    return () => window.clearTimeout(timer);
  }, [refusal]);

  // It is also news about the section it happened in, so it does not follow the player into another one
  useEffect(() => {
    const left = refusalSection.current && refusalSection.current !== tab;
    refusalSection.current = tab;
    if (left && lastRefusal.current) setDismissed(lastRefusal.current);
  }, [tab]);

  useEffect(() => {
    if (!working) {
      setSlow(false);
      return undefined;
    }
    const timer = window.setTimeout(() => setSlow(true), SLOW);
    return () => window.clearTimeout(timer);
  }, [working]);

  useEffect(
    () => () => {
      alertTimers.current.forEach((timer) => window.clearTimeout(timer));
    },
    [],
  );

  // Changing section keeps the player's place on the screen. With the navigation pinned to the top, the new section
  // starts right below it and the navigation stays under the pointer. With the header in view, the page stays at its
  // top when the header changes height between the overview and the other sections.
  useLayoutEffect(() => {
    const bar = navigation.current?.parentElement;
    const element = panel.current;
    const resized = shown.current.slim !== slim;
    const wasPinned = pinned.current;
    pinned.current = null;
    shown.current = {slim, tab};
    if (!bar || !element) return;
    if (wasPinned === false && resized) container.current?.scrollIntoView?.({block: 'start'});
    else if (wasPinned || element.getBoundingClientRect().top < bar.getBoundingClientRect().bottom)
      element.scrollIntoView?.({block: 'start'});
  }, [slim, tab]);

  // The conversations used to be a section of their own. An address from then opens the overview at the messages.
  useEffect(() => {
    if (section !== 'messages' || !loaded) return;
    document.getElementById('messages')?.scrollIntoView?.({block: 'start'});
    navigate(`/tribes/tournaments/${tournamentId}/home${location.search}`, {replace: true});
  }, [loaded, location.search, navigate, section, tournamentId]);

  // The tribe page was folded into the rosters and the final standings into the overview, and Production and My pack
  // became Work and Inventory. An address from then is rewritten to where its contents went, keeping what it asked
  // that page to open on, such as `?craft=bread`.
  useEffect(() => {
    if (moved) navigate(`/tribes/tournaments/${tournamentId}/${moved}${location.search}`, {replace: true});
  }, [location.search, moved, navigate, tournamentId]);

  // The market moved into the marketplace on each capital. An address from then opens that building, or the overview
  // before kickoff, when nothing is built.
  useEffect(() => {
    if (section !== 'market' || !marketPath || marketTab) return;
    navigate(`/tribes/tournaments/${tournamentId}/${status === 'upcoming' ? 'home' : marketPath}`, {replace: true});
  }, [marketPath, marketTab, navigate, section, status, tournamentId]);

  // A notification about a country's government opens its town hall
  useEffect(() => {
    if (section !== TOWN_HALL || !hallPath) return;
    navigate(`/tribes/tournaments/${tournamentId}/${hallPath}`, {replace: true});
  }, [hallPath, navigate, section, tournamentId]);

  const renderPanel = () => {
    if (tab === 'guide') {
      const standings = state && standingsFor(state);
      return <Guide catalog={state?.catalog} plots={standings?.length ? plotTiebreak(standings) : undefined} />;
    }
    if (!state) return null;
    const props: TribesPanelProps = {
      act: handleAct,
      busy,
      canPlay: !!(active && tribe),
      go: handleGo,
      markMessagesRead: game.markMessagesRead,
      now,
      state,
      tribe,
      uploadEmblem: handleUploadEmblem,
      uploadMessageImage: game.uploadMessageImage,
    };
    const waiting = state.tournament.status === 'upcoming';
    // The conversations and the activity record live on the overview, whichever page stands in for it in this phase
    // of the tournament
    const messages = current === 'home' && tribe ? <Messages {...props} /> : null;
    const record = current === 'home' && tribe ? <Activity now={now} state={state} /> : null;
    switch (selected) {
      case 'rosters':
        return (
          <>
            <Rosters {...props} />
            {messages}
            {record}
          </>
        );
      case 'world':
        return waiting ? <Locked {...props} section="world" /> : <World {...props} />;
      case 'work':
        return waiting ? <Locked {...props} section="work" /> : <Workers {...props} />;
      case 'inventory':
        return waiting ? <Locked {...props} section="inventory" /> : <Inventory {...props} />;
      case 'market':
        // An address from when the market was a section is on its way to a marketplace
        return marketTab ? <Market {...props} /> : null;
      case 'jobs':
        return waiting ? <Locked {...props} section="jobs" /> : <Jobs {...props} />;
      case 'military':
        return waiting ? (
          <Locked {...props} section="military" />
        ) : (
          <Military {...props} canPlay={props.canPlay && hasAssetAccess} />
        );
      case 'history':
        return (
          <>
            <History {...props} />
            {messages}
            {record}
          </>
        );
      default:
        return <Dashboard {...props} />;
    }
  };

  const phaseState = (index: number): 'done' | 'next' | 'now' => {
    let position = 0;
    if (status === 'active') position = active ? 1 : 2;
    if (status === 'finished') position = 3;
    if (index < position) return 'done';
    return index === position ? 'now' : 'next';
  };

  return (
    <S.Container {...analyticsArea('tribes')} ref={container}>
      <S.Content>
        {slim ? (
          <Masthead
            now={now}
            signInPath={self.id ? undefined : getAuthenticationPath(PATH_AUTHENTICATION.SIGN_IN, location.pathname)}
            state={state}
            statusLine={statusLine}
            title={heading}
            tribe={tribe}
          />
        ) : (
          <S.Hero>
            <Scene countryCode={tribe?.country_code} phase={phase} />
            <S.HeroScrim />
            <S.HeroBody>
              <S.HeroTop>
                <S.HeroLink to="/tribes">
                  <ArrowLeft size={16} /> All tournaments
                </S.HeroLink>
                <S.Actions>
                  <S.HeroBadge>Multiplayer strategy tournaments</S.HeroBadge>
                  <S.HeroLink to="/wallets/home">
                    <ItemIcon item="tnb" size={18} /> TNB economy
                  </S.HeroLink>
                </S.Actions>
              </S.HeroTop>
              <S.HeroCopy>
                <S.HeroStatus>
                  {state && status !== 'finished' && <S.Live />}
                  {state && (
                    <>
                      Tribes
                      <span aria-hidden>·</span>
                    </>
                  )}
                  {state && tribe && (
                    <>
                      {state.tournament.title}
                      <span aria-hidden>·</span>
                    </>
                  )}
                  {statusLine}
                </S.HeroStatus>
                <S.HeroTitle $size={headingSize}>
                  {tribe && <Flag code={tribe.country_code} decorative name={tribe.name} />}
                  {heading || <span className="sr-only">Tribes</span>}
                </S.HeroTitle>
                <S.HeroTagline>{headline}</S.HeroTagline>
                <S.Actions style={{marginTop: 20}}>
                  {voteNeeded && (
                    <S.Button $size="large" $variant="accent" onClick={handleVote} type="button">
                      <Vote size={18} /> Vote for your leader
                    </S.Button>
                  )}
                  {leaderVoteNeeded && (
                    <S.Button $size="large" $variant="accent" onClick={handleLeaderVote} type="button">
                      <Scale size={18} /> Vote on your leader
                    </S.Button>
                  )}
                  {!self.id && (
                    <S.Button
                      $size="large"
                      $variant="accent"
                      as={Link}
                      to={getAuthenticationPath(PATH_AUTHENTICATION.SIGN_IN, location.pathname)}
                    >
                      <LogIn size={18} /> Sign in to play
                    </S.Button>
                  )}
                  <S.HeroGhost onClick={() => handleGo('guide')} type="button">
                    How it works <ArrowRight size={15} />
                  </S.HeroGhost>
                </S.Actions>
              </S.HeroCopy>
              {state && (
                <S.HeroFooter>
                  <S.HeroTimer>
                    <span>{status === 'finished' ? 'Tournament finished' : timerLabel}</span>
                    {status === 'finished' ? (
                      <S.HeroDate>{date(state.tournament.ends_at)}</S.HeroDate>
                    ) : (
                      <Countdown now={now} target={status === 'upcoming' ? startsAt : endsAt} />
                    )}
                  </S.HeroTimer>
                  <S.HeroStats>
                    <S.HeroStat>
                      <span>Countries</span>
                      <strong>
                        <AnimatedNumber value={state.tribes.length} />
                      </strong>
                      <small>
                        {state.tribes.length
                          ? plural(
                              state.tribes.reduce((total, team) => total + team.members.length, 0),
                              'player',
                            )
                          : 'Countries being prepared'}
                      </small>
                    </S.HeroStat>
                    {!!self.id && (
                      <S.HeroStat>
                        <span>Wallet</span>
                        <strong>
                          <AnimatedNumber value={state.viewer?.wallet_balance ?? 0} />
                        </strong>
                        <small>TNB</small>
                      </S.HeroStat>
                    )}
                    {tribe && (
                      <S.HeroStat>
                        <span>Treasury</span>
                        <strong>
                          <AnimatedNumber value={tribe.treasury ?? 0} />
                        </strong>
                        <small>TNB</small>
                      </S.HeroStat>
                    )}
                  </S.HeroStats>
                </S.HeroFooter>
              )}
            </S.HeroBody>
          </S.Hero>
        )}
        {state && !slim && (
          <S.TournamentBar>
            <S.Phases aria-label="Tournament timeline">
              {[
                ['Setup and election', `Until ${day(state.tournament.starts_at)}`],
                ['Build, trade and defend', `${day(state.tournament.starts_at)} — ${day(state.tournament.ends_at)}`],
                ['Tournament ends', date(state.tournament.ends_at)],
                ['History', 'Final standings'],
              ].map(([title, note], index) => (
                <S.Phase $state={phaseState(index)} key={title}>
                  <span>{phaseState(index) === 'done' ? <Check size={14} strokeWidth={3} /> : index + 1}</span>
                  <div>
                    {title}
                    <small>{note}</small>
                  </div>
                </S.Phase>
              ))}
            </S.Phases>
          </S.TournamentBar>
        )}
        <S.Nav aria-label="Tribes sections">
          <SectionTabs
            current={current}
            jobs={!!state?.contracts}
            leaderVoteNeeded={leaderVoteNeeded}
            marketTab={marketTab}
            navigation={navigation}
            onSelect={handleGo}
            requests={requests}
            unreadChat={unreadChat}
            unreadLetters={unreadLetters}
            upcoming={status === 'upcoming'}
            voteNeeded={voteNeeded}
          />
          {/* Goods waiting in production buildings can be collected from any page */}
          {state && tribe && active && hasAssetAccess && (
            <Collect act={handleAct} busy={busy} go={handleGo} state={state} tribe={tribe} />
          )}
          {state?.viewer && <SoundToggle onToggle={toggleSound} soundEnabled={soundEnabled} />}
        </S.Nav>
        {active && tribe && !hasAssetAccess && (
          <S.Banner $tone="sky">
            <Info size={18} />
            <div>
              You can vote in {tribe.name}, gather, craft and trade from your pack. Ask your leader for access to shared
              stores, the treasury and payouts.
            </div>
            <S.Button $size="small" onClick={handleVote} type="button">
              Election
            </S.Button>
          </S.Banner>
        )}
        {unreadLetters > 0 && (
          <S.Banner $tone="sky">
            <Info size={18} />
            <div>{plural(unreadLetters, 'unread diplomacy message')} from other countries.</div>
            <S.Button
              $size="small"
              onClick={() =>
                handleGo(
                  `messages?conversation=${state?.diplomacy_unread?.find((entry) => entry.unread_count > 0)?.tribe_id}`,
                )
              }
            >
              Read letters
            </S.Button>
          </S.Banner>
        )}
        {state?.tournament.status === 'finished' && (
          <S.Banner $tone="sky">
            <Info size={18} />
            <div>
              You are viewing an archived tournament. Goods and territory are historical; your TNB wallet balance
              persists.
            </div>
          </S.Banner>
        )}
        {active && !tribe && !['home', 'rosters'].includes(selected) && (
          <S.Banner>
            <Info size={18} />
            <div>Join any country for free to become a citizen and vote in open elections.</div>
            <S.Button $size="small" onClick={() => handleGo('rosters')} type="button">
              Choose a country
            </S.Button>
          </S.Banner>
        )}
        {state?.tournament.status === 'active' && !active && (
          <S.Banner $tone="ember">
            <Swords size={18} />
            <div>The tournament has ended. Final standings will appear once its last events have been processed.</div>
          </S.Banner>
        )}
        {loading && !state && tab !== 'guide' && (
          <S.Loading role="status">
            <S.Compass aria-hidden>
              <ItemIcon item="forest" size={44} />
            </S.Compass>
            Opening the world…
          </S.Loading>
        )}
        <NoticeContext.Provider value={handleAlert}>
          <S.PanelFrame ref={panel}>
            <S.Panel key={`${self.id}:${selected}:${state?.tournament.id ?? 0}`}>{renderPanel()}</S.Panel>
          </S.PanelFrame>
        </NoticeContext.Provider>
        {state && (
          <S.Meta>
            <span>
              {state.tournament.title} · {date(state.tournament.starts_at)} — {date(state.tournament.ends_at)}
            </span>
            <span>One world. Real people. Lasting stories.</span>
          </S.Meta>
        )}
      </S.Content>
      <S.Notices aria-label="Notifications" role="region">
        {unconfirmed && (
          <S.Notice role="alert">
            <TriangleAlert size={18} />
            <div>
              {error && <strong>{error} </strong>}
              Your last action has not been confirmed. Retry it safely before making another move; the same transaction
              receipt prevents duplicate charges.
            </div>
            <S.Button $size="small" disabled={retrying} onClick={handleRetry}>
              {retrying ? 'Confirming…' : 'Retry last action'}
            </S.Button>
          </S.Notice>
        )}
        {error && !unconfirmed && error !== dismissed && (
          <S.Notice role="alert">
            <TriangleAlert size={18} />
            <div>{error}</div>
            {readFailed && !pending && (
              <S.Button $secondary $size="small" onClick={() => refresh()}>
                <RefreshCw size={14} /> Refresh
              </S.Button>
            )}
            <S.NoticeClose aria-label="Dismiss" onClick={() => setDismissed(error)} type="button">
              <X size={15} />
            </S.NoticeClose>
          </S.Notice>
        )}
        {alerts.map((entry) => (
          <S.Notice key={entry.id} role="alert">
            <TriangleAlert size={18} />
            <div>{entry.text}</div>
            <S.NoticeClose
              aria-label="Dismiss"
              onClick={() => setAlerts((value) => value.filter((other) => other.id !== entry.id))}
              type="button"
            >
              <X size={15} />
            </S.NoticeClose>
          </S.Notice>
        ))}
        {slow && working && (
          <S.Pending aria-live="polite" role="status">
            <S.Spinner aria-hidden>
              <LoaderCircle size={16} />
            </S.Spinner>
            Sending your move…
          </S.Pending>
        )}
        {toast && (
          <S.Toast key={toast.id} role="status">
            <CircleCheck size={18} />
            {toast.text}
          </S.Toast>
        )}
      </S.Notices>
    </S.Container>
  );
};

const Tribes = () => {
  const location = useLocation();
  if (/^\/tribes\/guide\/?$/.test(location.pathname)) return <PublicGuide />;
  if (/^\/tribes\/leaderboard\/?$/.test(location.pathname)) return <Leaderboard />;
  // A career without an id is the reader's own
  const career = /^\/tribes\/career(?:\/([1-9]\d*))?\/?$/.exec(location.pathname);
  if (career) {
    const userId = career[1] ? Number(career[1]) : undefined;
    return <Career key={userId ?? 'own'} userId={userId} />;
  }
  const match = /^\/tribes\/tournaments\/([1-9]\d*)(?:\/([^/]+))?\/?$/.exec(location.pathname);
  const tournamentId = match ? Number(match[1]) : null;
  return tournamentId && Number.isSafeInteger(tournamentId) ? (
    <TournamentGame key={tournamentId} section={match?.[2]} tournamentId={tournamentId} />
  ) : (
    <Tournaments />
  );
};

export default Tribes;
