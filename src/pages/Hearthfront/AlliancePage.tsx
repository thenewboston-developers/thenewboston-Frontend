import {type FormEvent, useEffect, useRef, useState} from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  ChevronDown,
  Clock3,
  Flag,
  Hammer,
  Landmark,
  Layers3,
  LockKeyhole,
  ScrollText,
  Shield,
  Swords,
  Users,
} from 'lucide-react';

import {AllianceActivityLog, AllianceEmblem, AllianceEmblemEditor, AllianceMemberPreview} from './AllianceIdentity';
import {
  type AllianceDetail,
  type AllianceOverview,
  type AllianceSummary,
  type AllianceWar,
  type CraftingOverview,
  forgeTierProgress,
  quantity,
  timeRemaining,
} from './alliances';
import {AssetList, assetName, ConfirmDialog, useAllianceAction, useClock, useLiveData} from './AllianceUi';
import {api, type CardData, type Match, type Me} from './api';
import AsyncButton from './AsyncButton';
import {CoinIcon} from './CoinIcon';
import {Workshop} from './CraftingPage';
import PlayerAvatar from './PlayerAvatar';
import WorldSceneArt from './WorldSceneArt';

import './alliances.css';

type Notify = (message: string, severity: 'success' | 'error') => void;
type Run = <T>(path: string, body?: Record<string, unknown>, message?: string, economic?: boolean) => Promise<T | null>;
const stateName = {
  peaceful: 'Peaceful',
  ready: 'Ready for war',
  war: 'At war',
};

export function SharedDeckPanel({alliance}: {alliance: AllianceDetail}) {
  const size = alliance.current_deck_size ?? 0;
  return (
    <section className="alliance-panel shared-deck-panel" id="alliance-deck">
      <div className="shared-deck-icon">
        <Layers3 size={30} aria-hidden="true" />
      </div>
      <div className="shared-deck-copy">
        <p className="eyebrow">ONE DECK FOR EVERY BATTLE</p>
        <h2>
          Your deck <span className="shared-deck-count">{size}/24 cards</span>
        </h2>
        <p>
          Your campaign battles and alliance wars use this same deck. Edit and save it in Collection, even during a war.
          Changes apply to your next battle; battles already in progress keep their starting cards.
        </p>
        <div className="alliance-actions">
          <a className="button primary" href="#collection">
            <Layers3 size={17} aria-hidden="true" /> Edit deck
          </a>
          <span className="alliance-muted">War battles keep your items. Campaign battles consume played items.</span>
        </div>
        <p className="shared-deck-hint">
          Missing cards are replaced with starter characters to keep your deck ready. You can review any replacements in
          Collection.
        </p>
      </div>
    </section>
  );
}

export function ForgeTierProgress({alliance, thresholds}: {alliance: AllianceDetail; thresholds: number[]}) {
  const progress = forgeTierProgress(alliance.bank_coins, thresholds, alliance.recipes);
  const target = progress.next?.balance ?? progress.tiers.at(-1)?.balance ?? 1;
  return (
    <div className="forge-tier-progress">
      <div className="forge-tier-heading">
        <div>
          <p className="eyebrow">GROW YOUR SHARED FORGE</p>
          <h3>
            {progress.next
              ? `${progress.remaining.toLocaleString()} coins to your next crafting tier`
              : 'All crafting tiers funded'}
          </h3>
        </div>
        <span className="forge-tier-balance">
          <CoinIcon size={18} />
          {alliance.bank_coins.toLocaleString()} / {target.toLocaleString()}
        </span>
      </div>
      <div
        className="forge-tier-track"
        role="progressbar"
        aria-label={progress.next ? 'Coins toward next crafting tier' : 'All crafting tiers funded'}
        aria-valuemin={0}
        aria-valuemax={target}
        aria-valuenow={Math.min(Math.max(0, alliance.bank_coins), target)}
        aria-valuetext={
          progress.next
            ? `${alliance.bank_coins.toLocaleString()} bank coins; ${progress.remaining.toLocaleString()} more to reach ${target.toLocaleString()} coins`
            : `All tiers funded with ${alliance.bank_coins.toLocaleString()} bank coins`
        }
      >
        <span style={{width: `${progress.percent}%`}} />
      </div>
      <ol className="forge-tier-milestones">
        {progress.tiers.map((tier, index) => (
          <li key={tier.balance} className={alliance.bank_coins >= tier.balance ? 'is-funded' : ''}>
            <div>
              {alliance.bank_coins >= tier.balance ? (
                <Check size={15} aria-hidden="true" />
              ) : (
                <LockKeyhole size={14} aria-hidden="true" />
              )}
              <strong>
                Tier {index + 1} · {tier.balance.toLocaleString()} coins
              </strong>
            </div>
            <span>
              {tier.slots} forge {tier.slots === 1 ? 'slot' : 'slots'} ·{' '}
              {alliance.bank_coins >= tier.balance ? 'Funded' : 'Not yet funded'}
            </span>
            <p>
              {tier.recipes.length
                ? `New recipes: ${tier.recipes.map((recipe) => recipe.name).join(', ')}`
                : 'More room to craft shared items'}
            </p>
          </li>
        ))}
      </ol>
      <p className="forge-tier-status">
        <Hammer size={16} aria-hidden="true" />
        {alliance.state === 'war'
          ? 'Forge paused during war. Craft funded recipes once your alliance is Ready for war again.'
          : alliance.state === 'ready'
            ? 'Craft funded recipes below with bank supplies and an open forge slot.'
            : 'Become Ready for war to craft funded recipes. Reaching a tier unlocks new items for your alliance to make.'}
      </p>
      <p className="forge-tier-help">
        Coins stay in the bank; they are not spent to unlock a tier or start a recipe. Keep the required balance to
        craft. Withdrawals can pause projects.
      </p>
    </div>
  );
}

function BankPanel({
  alliance,
  me,
  cards,
  busy,
  saving,
  thresholds,
  run,
}: {
  alliance: AllianceDetail;
  me: Me;
  cards: CardData[];
  busy: boolean;
  saving: boolean;
  thresholds: number[];
  run: Run;
}) {
  const personal = useLiveData<CraftingOverview>('crafting');
  const [direction, setDirection] = useState<'deposit' | 'withdraw'>('deposit');
  const [kind, setKind] = useState('coins');
  const [amount, setAmount] = useState('1');
  const [material, setMaterial] = useState('herbs');
  const [item, setItem] = useState('');
  const count = quantity(amount);
  const supplyIds = [
    ...new Set([
      ...(personal.data?.supplies?.map((supply) => supply.id) ?? ['herbs', 'ore', 'essence']),
      ...Object.keys(alliance.materials),
      ...Object.keys(personal.data?.materials ?? {}),
    ]),
  ];
  const items =
    direction === 'deposit'
      ? cards
          .filter((c) => c.type === 'item' && !c.starter && !c.listed)
          .map((c) => ({id: c.id, name: c.name, amount: 1}))
      : Object.entries(alliance.items)
          .filter(([, n]) => n > 0)
          .map(([id, n]) => ({id, name: assetName(id), amount: n}));
  const selected = items.find((i) => i.id === item)?.id ?? items[0]?.id ?? '';
  const available =
    kind === 'coins'
      ? direction === 'deposit'
        ? me.account.balance
        : alliance.bank_coins - (alliance.state === 'ready' ? alliance.minimum_bank : 0)
      : kind === 'material'
        ? ((direction === 'deposit' ? personal.data?.materials[material] : alliance.materials[material]) ?? 0)
        : (items.find((i) => i.id === selected)?.amount ?? 0);
  const locked = alliance.state === 'war';
  async function submit(e: FormEvent) {
    e.preventDefault();
    const body: Record<string, unknown> = {
      direction,
      kind,
      amount: kind === 'item' && direction === 'deposit' ? 1 : count,
    };
    if (kind === 'material') body.material_id = material;
    if (kind === 'item') body[direction === 'deposit' ? 'card_id' : 'definition_id'] = selected;
    if (
      await run(
        `alliances/${alliance.id}/bank`,
        body,
        direction === 'deposit' ? 'Added to the shared bank.' : 'Withdrawn to your inventory.',
        true,
      )
    )
      void personal.load().catch(() => {});
  }
  return (
    <section className="alliance-panel alliance-bank" id="alliance-bank">
      <div className="alliance-section-title">
        <h2>
          <Landmark size={23} />
          The shared bank
        </h2>
        <strong className="alliance-balance">
          <CoinIcon size={23} />
          {alliance.bank_coins.toLocaleString()}
        </strong>
      </div>
      <p>
        Every member can deposit and withdraw. Contributions belong to the alliance and each movement appears in the
        activity log.
      </p>
      <ForgeTierProgress alliance={alliance} thresholds={thresholds} />
      <div className="bank-inventory">
        <AssetList
          assets={{
            coins: 0,
            materials: alliance.materials,
            items: alliance.items,
          }}
        />
      </div>
      {alliance.state === 'war' ? (
        <p className="alliance-warning">
          <LockKeyhole size={17} />
          Deposits and withdrawals are locked until this war ends. The losing bank becomes the winner’s loot.
        </p>
      ) : alliance.state === 'ready' ? (
        <p className="alliance-note">
          <Shield size={17} />
          {alliance.minimum_bank} coins must stay in the bank while ready, including the peace countdown.
        </p>
      ) : null}
      <form className="bank-form" onSubmit={(e) => void submit(e)}>
        <div className="alliance-segmented" aria-label="Bank direction">
          {(['deposit', 'withdraw'] as const).map((d) => (
            <button
              type="button"
              aria-pressed={direction === d}
              key={d}
              onClick={() => {
                setDirection(d);
                setItem('');
              }}
            >
              {d === 'deposit' ? <ArrowDownToLine size={16} /> : <ArrowUpFromLine size={16} />}
              {d === 'deposit' ? 'Deposit' : 'Withdraw'}
            </button>
          ))}
        </div>
        <div className="alliance-form-row">
          <label>
            Resource
            <span className="alliance-select">
              <select value={kind} onChange={(e) => setKind(e.target.value)}>
                <option value="coins">Coins</option>
                <option value="material">Crafting supplies</option>
                <option value="item">Item cards</option>
              </select>
              <ChevronDown size={16} aria-hidden="true" />
            </span>
          </label>
          {kind === 'material' && (
            <label>
              Supply
              <span className="alliance-select">
                <select value={material} onChange={(e) => setMaterial(e.target.value)}>
                  {supplyIds.map((id) => (
                    <option value={id} key={id}>
                      {assetName(id)}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} aria-hidden="true" />
              </span>
            </label>
          )}
          {kind === 'item' && (
            <label>
              Item
              <span className="alliance-select">
                <select value={selected} onChange={(e) => setItem(e.target.value)} disabled={!items.length}>
                  {!items.length && <option value="">No available items</option>}
                  {items.map((entry, index) => (
                    <option value={entry.id} key={entry.id}>
                      {entry.name}
                      {direction === 'deposit' ? ` · copy ${index + 1}` : ` · ${entry.amount} in bank`}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} aria-hidden="true" />
              </span>
            </label>
          )}
          {!(kind === 'item' && direction === 'deposit') && (
            <label>
              Amount
              <input
                type="number"
                min="1"
                step="1"
                max={kind === 'coins' ? undefined : 100}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
          )}
          <AsyncButton
            className="button primary"
            loading={saving}
            loadingLabel="Moving supplies…"
            disabled={
              busy ||
              locked ||
              !available ||
              ((kind !== 'item' || direction === 'withdraw') &&
                (!count || count > available || (kind !== 'coins' && count > 100))) ||
              (kind === 'item' && !selected)
            }
          >
            {locked ? 'Bank locked during war' : direction === 'deposit' ? 'Deposit to bank' : 'Withdraw from bank'}
          </AsyncButton>
        </div>
        <small className="alliance-muted">
          {Math.max(0, available).toLocaleString()} available{' '}
          {direction === 'deposit' ? 'in your inventory' : 'to withdraw'}.
          {kind === 'item' &&
            direction === 'deposit' &&
            ' Depositing an item removes that copy from your collection and deck.'}
        </small>
      </form>
    </section>
  );
}

function WarPanel({
  id,
  mine,
  playerId,
  onBattle,
  notify,
}: {
  id: string;
  mine: string;
  playerId: number;
  onBattle: (id: string) => Promise<unknown>;
  notify: Notify;
}) {
  const {data, error, load} = useLiveData<AllianceWar | {war: AllianceWar}>(`alliance-wars/${id}`);
  const war = data && ('war' in data ? data.war : data);
  const now = useClock(war?.status === 'active');
  const [busy, setBusy] = useState(false);
  if (!war)
    return (
      <section id="alliance-war" className="alliance-panel">
        <h2>
          <Swords />
          War roster
        </h2>
        <p role={error ? 'alert' : 'status'}>{error || 'Opening the war roster…'}</p>
        {error && (
          <AsyncButton className="button secondary" onClick={() => load().catch(() => {})}>
            Retry
          </AsyncButton>
        )}
      </section>
    );
  const self = war.teams.flatMap((t) => t.members).find((m) => m.player_id === playerId);
  const names = new Map(war.teams.flatMap((team) => team.members).map((member) => [member.player_id, member.username]));
  async function attack(target: number) {
    setBusy(true);
    try {
      const result = await api<Match | {match: Match}>(`alliance-wars/${id}/battles`, 'POST', {
        target_player_id: target,
      });
      await onBattle('match' in result ? result.match.id : result.id);
    } catch (e) {
      notify((e as Error).message, 'error');
      void load().catch(() => {});
    } finally {
      setBusy(false);
    }
  }
  return (
    <section id="alliance-war" className="alliance-panel war-panel">
      <div className="alliance-section-title">
        <div>
          <p className="eyebrow">{war.status === 'active' ? 'THE WAR IS LIVE' : 'WAR COMPLETE'}</p>
          <h2>
            <Swords size={24} />
            {war.attacker.name} <span>vs.</span> {war.defender.name}
          </h2>
        </div>
        <span className={`alliance-badge ${war.status === 'active' ? 'state-war' : ''}`}>
          {war.status === 'active'
            ? 'At war'
            : war.winner_alliance_id
              ? war.winner_alliance_id === mine
                ? 'Victory'
                : 'Defeat'
              : 'Draw'}
        </span>
      </div>
      {war.status === 'active' ? (
        <>
          <p>
            Attack a free opponent with your current deck. The defender can enter at any time. A loss eliminates that
            player; a draw eliminates both. Winners can fight again.
          </p>
          <div className="war-deadlines">
            <span>
              <Clock3 size={15} />
              Inactivity limit: {timeRemaining(war.deadline, now)}
            </span>
            <span>Maximum war time: {timeRemaining(war.hard_deadline, now)}</span>
          </div>
          <p className="alliance-muted">
            At a time limit, current battles finish before the war is settled. An elimination resets the inactivity
            limit.
          </p>
          {war.current_battle_id && (
            <AsyncButton className="button gold" onClick={() => onBattle(war.current_battle_id!)}>
              <Swords size={17} />
              Enter your battle
            </AsyncButton>
          )}
          {self?.eliminated && (
            <p className="alliance-note">You are out of this war. Your remaining teammates can still win it.</p>
          )}
        </>
      ) : (
        <>
          <p>
            {war.winner_alliance_id
              ? 'The winning alliance received the defeated alliance’s bank and unfinished projects.'
              : 'Both alliances keep their banks.'}{' '}
            Both alliances return to peace with a 24-hour war cooldown.
          </p>
          {war.loot && (
            <div className="war-loot">
              <h3>War loot</h3>
              <AssetList
                assets={{
                  coins: war.loot.coins ?? 0,
                  materials: war.loot.materials ?? {},
                  items: war.loot.items ?? {},
                }}
              />
              {'projects' in war.loot && <p>{war.loot.projects?.length ?? 0} unfinished projects transferred.</p>}
            </div>
          )}
        </>
      )}
      <div className="war-teams">
        {war.teams.map((team) => (
          <section key={team.alliance_id}>
            <h3>
              {team.name}{' '}
              <small>
                {team.members.filter((m) => !m.eliminated).length} / {team.members.length} standing
              </small>
            </h3>
            {team.members.map((member) => (
              <div className={`war-member${member.eliminated ? ' is-eliminated' : ''}`} key={member.player_id}>
                <span className="war-member-identity">
                  <PlayerAvatar username={member.username} src={member.avatar_url} size={37} />
                  <span>
                    <b>
                      {member.username}
                      {member.player_id === playerId ? ' (you)' : ''}
                    </b>
                    <small>
                      {member.eliminated ? 'Eliminated' : member.battle_id ? 'In battle' : 'Ready to fight'}
                    </small>
                  </span>
                </span>
                {war.status === 'active' && team.alliance_id !== mine && !member.eliminated && (
                  <AsyncButton
                    className="button slim secondary"
                    disabled={
                      busy ||
                      !war.can_attack ||
                      member.can_attack === false ||
                      !!self?.eliminated ||
                      !!self?.battle_id ||
                      !!member.battle_id
                    }
                    onClick={() => attack(member.player_id)}
                  >
                    {member.battle_id ? 'Occupied' : 'Attack'}
                  </AsyncButton>
                )}
                {member.player_id === playerId && member.battle_id && (
                  <AsyncButton className="button slim primary" onClick={() => onBattle(member.battle_id!)}>
                    Enter
                  </AsyncButton>
                )}
              </div>
            ))}
          </section>
        ))}
      </div>
      {war.battles.length > 0 && (
        <details className="alliance-details">
          <summary>Battles · {war.battles.length}</summary>
          {war.battles.map((b) => {
            return (
              <p key={b.id}>
                {names.get(b.attacker_player_id)} vs. {names.get(b.defender_player_id)} ·{' '}
                {b.status === 'active'
                  ? `Round ${b.round}`
                  : b.winner_player_id
                    ? `${names.get(b.winner_player_id)} won`
                    : 'Draw'}
                {[b.attacker_player_id, b.defender_player_id].includes(playerId) && (
                  <AsyncButton className="text-button" onClick={() => onBattle(b.id)}>
                    {b.status === 'active' ? 'Enter battle' : 'Review'}
                  </AsyncButton>
                )}
              </p>
            );
          })}
        </details>
      )}
    </section>
  );
}

export default function AlliancePage({
  me,
  cards,
  onBattle,
  onProfile,
  onRefresh,
  notify,
}: {
  me: Me;
  cards: CardData[];
  onBattle: (id: string) => Promise<unknown>;
  onProfile: (username: string) => void;
  onRefresh: () => Promise<unknown>;
  notify: Notify;
}) {
  const {data, error, load, updatedAt} = useLiveData<AllianceOverview>('alliances');
  const {busy: actionBusy, pendingPath, run} = useAllianceAction(load, onRefresh, notify);
  const [emblemSaving, setEmblemSaving] = useState<'upload' | 'remove' | null>(null);
  const emblemRunning = useRef(false);
  const busy = actionBusy || emblemSaving !== null;
  const now = useClock(
    Boolean(
      data?.mine?.peace_at ||
        (data?.mine?.cooldown_until && Date.parse(data.mine.cooldown_until) > Date.now()) ||
        data?.alliances.some((entry) => entry.peace_at),
    ),
  );
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [invite, setInvite] = useState('');
  const [dialog, setDialog] = useState<'ready' | 'peace' | 'leave' | null>(null);
  const [enemy, setEnemy] = useState<AllianceSummary | null>(null);
  const [viewed, setViewed] = useState<AllianceDetail | null>(null);
  const [warId, setWarId] = useState<string | null>(null);
  const alliance = data?.mine;
  async function saveEmblem(file: File | null) {
    if (!alliance || actionBusy || emblemRunning.current) return;
    if (file && file.size > 5 * 1024 * 1024) {
      notify('Choose an image smaller than 5 MB.', 'error');
      return;
    }
    if (file && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      notify('Choose a JPEG, PNG, or WebP image.', 'error');
      return;
    }
    emblemRunning.current = true;
    setEmblemSaving(file ? 'upload' : 'remove');
    try {
      const form = new FormData();
      if (file) form.append('file', file);
      await api(`alliances/${alliance.id}/emblem`, file ? 'POST' : 'DELETE', file ? form : undefined);
      try {
        await load();
        notify(`Alliance emblem ${file ? 'updated' : 'removed'}.`, 'success');
      } catch {
        notify('Your emblem was saved. Reopen the page to refresh it.', 'success');
      }
    } catch (cause) {
      notify((cause as Error).message, 'error');
    } finally {
      emblemRunning.current = false;
      setEmblemSaving(null);
    }
  }
  useEffect(() => {
    if (warId) document.getElementById('alliance-war')?.scrollIntoView({block: 'start'});
  }, [warId]);
  async function inspect(id: string) {
    try {
      setViewed((await api<{alliance: AllianceDetail}>(`alliances/${id}`)).alliance);
    } catch (e) {
      notify((e as Error).message, 'error');
    }
  }
  async function declare() {
    if (!enemy) return;
    const result = await run<AllianceWar | {war: AllianceWar}>(
      'alliance-wars',
      {defender_id: enemy.id},
      'War has begun. Both banks are now locked.',
    );
    if (result) {
      setWarId('war' in result ? result.war.id : result.id);
      setEnemy(null);
    }
  }
  const activeWar = alliance?.active_war_id ?? warId;
  return (
    <div className="alliance-page">
      <header className="alliance-hero">
        <WorldSceneArt filename="alliance-camp-v1.webp" className="alliance-hero-art" />
        <div className="alliance-hero-copy">
          <p className="eyebrow">
            <Flag size={15} /> STRONGER TOGETHER
          </p>
          {alliance ? (
            <div className="alliance-hero-identity">
              <AllianceEmblem name={alliance.name} src={alliance.emblem_url} size={72} />
              <h1>{alliance.name}</h1>
            </div>
          ) : (
            <h1>Find your people.</h1>
          )}
          <p>
            {alliance?.description ||
              'A place to gather, a bank to build, and a cause worth fighting for. Make your mark together.'}
          </p>
          {alliance ? (
            <span className={`alliance-badge state-${alliance.state}`}>
              <Shield size={15} />
              {stateName[alliance.state]}
            </span>
          ) : (
            <span className="alliance-hero-caption">
              <Users size={16} /> Every member has a voice.
            </span>
          )}
        </div>
        {alliance && (
          <div className="alliance-hero-stats">
            <div>
              <Users size={21} />
              <span>
                <strong>{alliance.members.length}</strong>
                <small>Alliance members</small>
              </span>
            </div>
            <div>
              <CoinIcon size={24} />
              <span>
                <strong>{alliance.bank_coins.toLocaleString()}</strong>
                <small>Coins in the bank</small>
              </span>
            </div>
            <div>
              <Hammer size={21} />
              <span>
                <strong>{alliance.forge_slots}</strong>
                <small>Shared forge {alliance.forge_slots === 1 ? 'slot' : 'slots'}</small>
              </span>
            </div>
          </div>
        )}
      </header>
      {error && (
        <div className="alliance-error" role="alert">
          {error}
          <AsyncButton className="button secondary slim" onClick={() => load().catch(() => {})}>
            Retry
          </AsyncButton>
        </div>
      )}
      {!data ? (
        <p role="status">Gathering the alliances…</p>
      ) : (
        <>
          {!alliance && (
            <section className="alliance-panel alliance-welcome">
              <div>
                <Users size={35} />
                <h2>Everyone has a say.</h2>
                <p>
                  There are no leaders or admins. Every member can approve requests, manage the bank, craft, and declare
                  war. Join people you trust.
                </p>
                <p>
                  Peaceful alliances are safe from attacks. Becoming ready opens special crafting and puts the whole
                  bank at risk.
                </p>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void run('alliances', {name, description}, 'Your alliance is ready to welcome members.');
                }}
              >
                <h3>Start an alliance</h3>
                <label>
                  Alliance name
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    maxLength={40}
                    placeholder="The Mossy Fellowship"
                  />
                </label>
                <label>
                  Description
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    maxLength={300}
                    rows={2}
                    placeholder="A little about your alliance…"
                  />
                </label>
                <AsyncButton
                  className="button primary"
                  loading={pendingPath === 'alliances'}
                  loadingLabel="Creating alliance…"
                  disabled={busy || !name.trim()}
                >
                  <Users size={17} />
                  Create alliance
                </AsyncButton>
              </form>
            </section>
          )}
          {!alliance && data.invitations.length > 0 && (
            <section className="alliance-panel">
              <h2>Invitations & applications</h2>
              {data.invitations.map((request) => (
                <article className="alliance-member" key={request.id}>
                  <div>
                    <b>{request.alliance_name}</b>
                    <small>
                      {request.can_rejoin
                        ? 'The alliance is empty. You can rejoin as its last member.'
                        : request.kind === 'invitation'
                          ? 'You have been invited'
                          : request.alliance_empty
                            ? 'No members are available to approve your request. Waiting for the last member to reopen the alliance.'
                            : 'Your application is pending'}
                    </small>
                  </div>
                  {request.can_rejoin && (
                    <AsyncButton
                      className="button primary slim"
                      disabled={busy}
                      onClick={() => run(`alliances/${request.alliance_id}/request`, {}, 'You rejoined the alliance.')}
                    >
                      Rejoin alliance
                    </AsyncButton>
                  )}
                  {request.kind === 'invitation' && (
                    <div className="alliance-actions">
                      <AsyncButton
                        className="button primary slim"
                        disabled={busy}
                        onClick={() =>
                          run(
                            `alliances/${request.alliance_id}/requests/${request.id}`,
                            {action: 'accept'},
                            'You joined the alliance.',
                          )
                        }
                      >
                        Accept
                      </AsyncButton>
                      <AsyncButton
                        className="button secondary slim"
                        disabled={busy}
                        onClick={() =>
                          run(
                            `alliances/${request.alliance_id}/requests/${request.id}`,
                            {action: 'deny'},
                            'Invitation declined.',
                          )
                        }
                      >
                        Decline
                      </AsyncButton>
                    </div>
                  )}
                  {request.kind === 'request' && (
                    <AsyncButton
                      className="button secondary slim"
                      disabled={busy}
                      loadingLabel="Withdrawing…"
                      onClick={() =>
                        run(
                          `alliances/${request.alliance_id}/requests/${request.id}`,
                          {action: 'withdraw'},
                          'Application withdrawn.',
                        )
                      }
                    >
                      Withdraw application
                    </AsyncButton>
                  )}
                </article>
              ))}
            </section>
          )}
          {alliance && (
            <>
              <SharedDeckPanel alliance={alliance} />
              <section className="alliance-panel alliance-readiness">
                <div>
                  <h2>
                    <Flag size={23} />
                    Choose your stance
                  </h2>
                  <p>
                    {alliance.state === 'war'
                      ? 'Your roster and bank are committed to this war. Defend together, or attack to eliminate the other alliance.'
                      : alliance.state === 'ready'
                        ? 'Other ready alliances can attack without asking. Special crafting is active while the bank and forge requirements are met.'
                        : 'Your alliance is safe from declarations. Become Ready for war to use the shared forge and challenge other alliances.'}
                  </p>
                  {alliance.peace_at && (
                    <p className="alliance-warning">
                      <Clock3 size={17} />
                      Peace begins in {timeRemaining(alliance.peace_at, now)}. You remain attackable until then.
                    </p>
                  )}
                  {alliance.cooldown_until && Date.parse(alliance.cooldown_until) > now && (
                    <p className="alliance-note">
                      <Clock3 size={17} />
                      War cooldown: {timeRemaining(alliance.cooldown_until, now)} remaining.
                    </p>
                  )}
                </div>
                <div className="alliance-actions">
                  {alliance.state !== 'war' &&
                    (alliance.state === 'peaceful' || alliance.peace_at ? (
                      <button
                        className="button gold"
                        disabled={
                          busy ||
                          alliance.bank_coins < alliance.minimum_bank ||
                          (!!alliance.cooldown_until && Date.parse(alliance.cooldown_until) > now)
                        }
                        onClick={() => setDialog('ready')}
                      >
                        <Swords size={17} />
                        {alliance.peace_at ? 'Stay ready' : 'Ready for war'}
                      </button>
                    ) : (
                      <button className="button secondary" disabled={busy} onClick={() => setDialog('peace')}>
                        Request peace
                      </button>
                    ))}
                  <span className="alliance-muted">Minimum ready reserve: {alliance.minimum_bank} coins</span>
                </div>
              </section>
              {activeWar && (
                <WarPanel
                  key={activeWar}
                  id={activeWar}
                  mine={alliance.id}
                  playerId={data.player_id}
                  onBattle={onBattle}
                  notify={notify}
                />
              )}
              <div className="alliance-two-columns">
                <section className="alliance-panel">
                  <h2>
                    <Users size={23} />
                    Your members <small>{alliance.members.length}</small>
                  </h2>
                  <p>
                    Equal permissions, shared responsibility. Every member can review join requests. There is no kick
                    action.
                  </p>
                  <AllianceEmblemEditor alliance={alliance} busy={busy} saving={emblemSaving} onSave={saveEmblem} />
                  <div className="alliance-members">
                    {alliance.members.map((member) => (
                      <div className="alliance-member" key={member.player_id}>
                        <button className="alliance-member-profile" onClick={() => onProfile(member.username)}>
                          <PlayerAvatar username={member.username} src={member.avatar_url} size={43} />
                          <span>
                            <b>
                              {member.username}
                              {member.player_id === data.player_id ? ' (you)' : ''}
                            </b>
                            <small>
                              Joined{' '}
                              {new Date(member.joined_at).toLocaleDateString(undefined, {
                                month: 'short',
                                day: 'numeric',
                              })}
                            </small>
                          </span>
                        </button>
                        {member.deck_size === 24 ? (
                          <span className="member-ready">
                            <Check size={13} /> Deck ready
                          </span>
                        ) : member.player_id === data.player_id ? (
                          <a className="member-setup" href="#collection">
                            Edit deck
                          </a>
                        ) : (
                          <span className="alliance-muted">Deck refills before battle</span>
                        )}
                      </div>
                    ))}
                  </div>
                  <form
                    className="alliance-invite"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void (async () => {
                        if (await run(`alliances/${alliance.id}/invite`, {username: invite}, 'Invitation sent.'))
                          setInvite('');
                      })();
                    }}
                  >
                    <label>
                      Invite a player
                      <input
                        value={invite}
                        onChange={(e) => setInvite(e.target.value)}
                        placeholder="Username"
                        required
                      />
                    </label>
                    <AsyncButton
                      className="button primary"
                      loading={pendingPath === `alliances/${alliance.id}/invite`}
                      loadingLabel="Sending…"
                      disabled={busy || !invite.trim()}
                    >
                      Invite
                    </AsyncButton>
                  </form>
                  {(alliance.requests ?? []).map((request) => (
                    <article className="alliance-member" key={request.id}>
                      <span>
                        <b>{request.username}</b>
                        <small>{request.kind === 'invitation' ? 'Invitation pending' : 'Would like to join'}</small>
                      </span>
                      {request.kind !== 'invitation' && (
                        <div className="alliance-actions">
                          <AsyncButton
                            className="button primary slim"
                            disabled={busy || alliance.state === 'war'}
                            onClick={() =>
                              run(
                                `alliances/${alliance.id}/requests/${request.id}`,
                                {action: 'accept'},
                                'Member welcomed to your alliance.',
                              )
                            }
                          >
                            Accept
                          </AsyncButton>
                          <AsyncButton
                            className="button secondary slim"
                            disabled={busy}
                            onClick={() =>
                              run(
                                `alliances/${alliance.id}/requests/${request.id}`,
                                {action: 'deny'},
                                'Request declined.',
                              )
                            }
                          >
                            Decline
                          </AsyncButton>
                        </div>
                      )}
                    </article>
                  ))}
                  <button className="text-button alliance-leave" onClick={() => setDialog('leave')}>
                    Leave this alliance
                  </button>
                </section>
                <section className="alliance-panel">
                  <h2>
                    <ScrollText size={23} />
                    Activity log
                  </h2>
                  <p>Membership decisions, bank movements, crafting, and war activity are visible to everyone.</p>
                  <AllianceActivityLog events={alliance.events.slice(0, 40)} />
                </section>
              </div>
              <BankPanel
                alliance={alliance}
                me={me}
                cards={cards}
                busy={busy}
                saving={pendingPath === `alliances/${alliance.id}/bank`}
                thresholds={data.settings.forge_tiers}
                run={run}
              />
              <Workshop
                alliance
                state={alliance.state}
                recipes={alliance.recipes}
                projects={alliance.projects}
                materials={alliance.materials}
                balance={alliance.bank_coins}
                slots={alliance.forge_slots}
                loadedAt={updatedAt}
                busy={busy}
                onCraft={(id) =>
                  run(`alliances/${alliance.id}/craft`, {recipe_id: id}, 'Project started in the shared forge.', true)
                }
              />
            </>
          )}
          <section className="alliance-panel">
            <div className="alliance-section-title">
              <h2>
                <Shield size={23} />
                Alliance directory
              </h2>
              <span className="alliance-muted">{data.alliances.filter((entry) => !entry.mine).length} alliances</span>
            </div>
            <div className="alliance-directory">
              {data.alliances
                .filter((a) => !a.mine)
                .map((entry) => (
                  <article className={`alliance-directory-card state-${entry.state}`} key={entry.id}>
                    <div className="alliance-directory-header">
                      <AllianceEmblem name={entry.name} src={entry.emblem_url} size={62} />
                      <span className={`alliance-badge state-${entry.state}`}>
                        {entry.state === 'war' ? <Swords size={12} /> : <Shield size={12} />}
                        {stateName[entry.state]}
                      </span>
                    </div>
                    <h3>{entry.name}</h3>
                    <p className="alliance-directory-description">
                      {entry.description || 'An alliance writing its own story.'}
                    </p>
                    {entry.member_count === 0 && (
                      <p className="alliance-muted">
                        {entry.can_rejoin
                          ? 'Empty alliance · you can rejoin as its last member.'
                          : 'Empty alliance · no members can approve requests. Its last member must rejoin to reopen it.'}
                      </p>
                    )}
                    <AllianceMemberPreview alliance={entry} />
                    <div className="alliance-directory-stats">
                      <span title="Shared bank balance">
                        <CoinIcon size={16} />
                        <strong>{entry.bank_coins.toLocaleString()}</strong> bank coins
                      </span>
                      <span title="Shared forge capacity">
                        <Hammer size={15} />
                        {entry.forge_slots} forge {entry.forge_slots === 1 ? 'slot' : 'slots'}
                      </span>
                      {entry.peace_at && <span>Peace in {timeRemaining(entry.peace_at, now)}</span>}
                    </div>
                    <div className="alliance-actions">
                      <AsyncButton className="button secondary slim" onClick={() => inspect(entry.id)}>
                        View alliance
                      </AsyncButton>
                      {!alliance && (
                        <AsyncButton
                          className="button primary slim"
                          disabled={
                            busy ||
                            entry.state === 'war' ||
                            (!entry.can_rejoin &&
                              (entry.member_count === 0 || data.invitations.some((r) => r.alliance_id === entry.id)))
                          }
                          onClick={() =>
                            run(
                              `alliances/${entry.id}/request`,
                              {},
                              entry.can_rejoin ? 'You rejoined the alliance.' : 'Your join request was sent.',
                            )
                          }
                        >
                          {entry.can_rejoin
                            ? 'Rejoin alliance'
                            : entry.member_count === 0
                              ? 'Awaiting reopening'
                              : data.invitations.some((r) => r.alliance_id === entry.id)
                                ? 'Pending'
                                : 'Request to join'}
                        </AsyncButton>
                      )}
                      {alliance?.state === 'ready' && entry.state === 'ready' && (
                        <button className="button gold slim" disabled={busy} onClick={() => setEnemy(entry)}>
                          <Swords size={15} />
                          Declare war
                        </button>
                      )}
                    </div>
                  </article>
                ))}
            </div>
            {data.alliances.filter((a) => !a.mine).length === 0 && (
              <p className="alliance-muted">No other alliances yet. Yours could be the first.</p>
            )}
          </section>
          {alliance?.recent_wars?.length ? (
            <section className="alliance-panel">
              <h2>Recent wars</h2>
              {alliance.recent_wars.map((w) => (
                <button className="button secondary" key={w.id} onClick={() => setWarId(w.id)}>
                  {w.status === 'active'
                    ? 'Current war'
                    : w.winner_alliance_id === alliance.id
                      ? 'Victory'
                      : w.winner_alliance_id
                        ? 'Defeat'
                        : 'Draw'}
                  {w.finished_at ? ` · ${new Date(w.finished_at).toLocaleDateString()}` : ''} · View war
                </button>
              ))}
            </section>
          ) : null}
        </>
      )}
      {dialog && alliance && (
        <ConfirmDialog
          title={
            dialog === 'ready'
              ? 'Put your alliance on the field?'
              : dialog === 'peace'
                ? 'Begin the peace countdown?'
                : 'Leave your alliance?'
          }
          confirm={
            dialog === 'ready' ? 'Become Ready for war' : dialog === 'peace' ? 'Begin countdown' : 'Leave alliance'
          }
          busy={busy}
          onClose={() => setDialog(null)}
          onConfirm={() =>
            void (async () => {
              const result = await run(
                `alliances/${alliance.id}/${dialog === 'leave' ? 'leave' : 'stance'}`,
                dialog === 'leave' ? {} : {state: dialog === 'ready' ? 'ready' : 'peaceful'},
                dialog === 'leave'
                  ? 'You left the alliance.'
                  : dialog === 'peace'
                    ? 'Peace countdown started.'
                    : 'Your alliance is Ready for war.',
              );
              if (result) setDialog(null);
            })()
          }
        >
          {dialog === 'ready' ? (
            <>
              <p>
                Any ready alliance can declare war on yours without your acceptance, even while members are offline.
                There are no team-size restrictions.
              </p>
              <p>
                A defeat costs your entire shared bank: coins, supplies, items, and unfinished projects. Personal
                collections stay yours. At least {alliance.minimum_bank} coins remain locked while ready.
              </p>
              <p>
                Everyone uses their current 24-card deck in every mode. Missing cards are replaced with starter
                characters before a battle. Returning to peace takes one hour; you remain attackable during that hour.
              </p>
            </>
          ) : dialog === 'peace' ? (
            <>
              <p>
                Your alliance stays Ready for war for one hour. Other alliances can still attack, and the minimum bank
                reserve stays locked.
              </p>
              <p>
                When peace begins, special crafting pauses with its progress saved. A declaration before then starts a
                war.
              </p>
            </>
          ) : (
            <>
              <p>Your contributions remain in the shared bank. There is no automatic refund.</p>
              {alliance.member_count === 1 && (
                <p>
                  You are the last member. The alliance and its bank remain after you leave. You can rejoin without
                  approval only while the alliance is empty and no war is active. New join requests must wait until you
                  reopen it.
                </p>
              )}
              {alliance.state === 'war' && (
                <p>
                  Leaving eliminates you from this war and forfeits your current war battle. Your war cooldown still
                  applies.
                </p>
              )}
            </>
          )}
        </ConfirmDialog>
      )}
      {enemy && alliance && (
        <ConfirmDialog
          title={`Declare war on ${enemy.name}?`}
          confirm="Declare war now"
          busy={busy}
          onClose={() => setEnemy(null)}
          onConfirm={() => void declare()}
        >
          <p>
            Your {alliance.member_count} members will face their {enemy.member_count}. This begins immediately; the
            other alliance does not have to accept.
          </p>
          <p>
            Both banks lock until the war ends. The loser’s coins, materials, items, and unfinished crafting projects go
            to the winner. Leaving counts as elimination.
          </p>
          <div className="war-bank-comparison">
            <div>
              <h3>Your bank</h3>
              <AssetList
                assets={{
                  coins: alliance.bank_coins,
                  materials: alliance.materials,
                  items: alliance.items,
                }}
              />
            </div>
            <div>
              <h3>Their bank</h3>
              <AssetList
                assets={{
                  coins: enemy.bank_coins,
                  materials: enemy.materials,
                  items: enemy.items,
                }}
              />
            </div>
          </div>
          <p>Your personal cards and items stay yours. War battles have no personal XP or coin rewards.</p>
        </ConfirmDialog>
      )}
      {viewed && (
        <ConfirmDialog
          title={viewed.name}
          confirm="Done"
          busy={false}
          onClose={() => setViewed(null)}
          onConfirm={() => setViewed(null)}
        >
          <div className="alliance-detail-emblem">
            <AllianceEmblem name={viewed.name} src={viewed.emblem_url} size={80} />
          </div>
          <p>{viewed.description}</p>
          <p>
            {stateName[viewed.state]} · {viewed.member_count} members
          </p>
          <AssetList
            assets={{
              coins: viewed.bank_coins,
              materials: viewed.materials,
              items: viewed.items,
            }}
          />
          <h3>Members</h3>
          <div className="alliance-viewed-members">
            {viewed.members.map((member) => (
              <span key={member.player_id}>
                <PlayerAvatar username={member.username} src={member.avatar_url} size={28} />
                {member.username}
              </span>
            ))}
            {viewed.members.length === 0 && <p>No members yet.</p>}
          </div>
          <h3>Recent activity</h3>
          <AllianceActivityLog events={viewed.events.slice(0, 8)} />
        </ConfirmDialog>
      )}
    </div>
  );
}
