import {useId, useState} from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Hammer,
  LockKeyhole,
  Pause,
  ShoppingBag,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';

import {
  craftingBlock,
  craftingDuration,
  type CraftingOverview,
  type CraftProject,
  projectProgress,
  quantity,
  type Recipe,
  recipeBookPages,
  recipeCraftTarget,
  timeRemaining,
} from './alliances';
import {assetName, SupplyArt, useAllianceAction, useClock, useLiveData} from './AllianceUi';
import {CharacterArt} from './Art';
import AsyncButton from './AsyncButton';
import {cardSkill} from './cardText';
import {CoinEarningPrompt} from './CoinEarningPanel';
import {CoinIcon} from './CoinIcon';
import WorldSceneArt from './WorldSceneArt';

import './alliances.css';
import './recipe-book.css';

type Notify = (message: string, severity: 'success' | 'error') => void;
const effectText: Record<string, string> = {
  'healing-potion': 'Restore health to one of your deployed characters.',
  'rage-brew': 'Increase a deployed character’s attack for the round.',
  ward: 'Shield a deployed character from damage this round.',
};

export function RecipeBookPage({
  data,
  page,
  busy,
  onCraft,
}: {
  data: CraftingOverview;
  page: number;
  busy: boolean;
  onCraft: (recipe: Recipe) => void;
}) {
  const id = useId();
  const leaf = recipeBookPages(data)[page];
  const shared = page > 0;
  const {alliance} = data;
  const unlocked = !shared || !!(alliance && alliance.state === 'ready' && alliance.bank_coins >= leaf.requiredBalance);
  const materials = shared ? (alliance?.materials ?? {}) : data.materials;
  const projects = shared ? (alliance?.projects ?? []) : data.projects;
  const balance = shared ? (alliance?.bank_coins ?? 0) : data.account.balance;
  const condition = !alliance
    ? 'Join an alliance to use its shared forge.'
    : alliance.state === 'war'
      ? 'The shared forge pauses during war. Your recipes will be here when it ends.'
      : alliance.state !== 'ready'
        ? 'Your alliance must become Ready for war to use these recipes.'
        : `Add ${Math.max(0, leaf.requiredBalance - alliance.bank_coins).toLocaleString()} more coins to your alliance bank to unlock this page.`;
  return (
    <section className={`recipe-book-leaf${unlocked ? ' is-unlocked' : ' is-locked'}`} aria-labelledby={`${id}-title`}>
      <header className="book-leaf-heading">
        <div>
          <p className="eyebrow">{shared ? 'FROM THE ALLIANCE ARCHIVES' : 'THE EVERYDAY ESSENTIALS'}</p>
          <h3 id={`${id}-title`}>{leaf.title}</h3>
          <p>
            {shared
              ? 'Craft with your alliance’s supplies. Finished items go to its bank.'
              : 'Craft with your own supplies. Finished items arrive in your collection.'}
          </p>
        </div>
        <span className="book-page-number" aria-label={`Page ${page + 1}`}>
          0{page + 1}
        </span>
      </header>
      {shared ? (
        <div className={`book-unlock-note${unlocked ? ' is-ready' : ''}`}>
          <span className="book-unlock-icon">
            {unlocked ? <Check size={17} aria-hidden="true" /> : <LockKeyhole size={17} aria-hidden="true" />}
          </span>
          <div>
            <strong>
              Ready for war + <CoinIcon size={14} aria-hidden="true" /> {leaf.requiredBalance.toLocaleString()} bank
              coins
            </strong>
            <p>
              {unlocked
                ? 'This page is unlocked. Bank coins stay in reserve; they are not spent on crafting.'
                : condition}
            </p>
            {alliance && (
              <small>
                Your alliance:{' '}
                {alliance.state === 'ready' ? 'Ready for war' : alliance.state === 'war' ? 'At war' : 'Peaceful'} ·{' '}
                {alliance.bank_coins.toLocaleString()} coins in the bank
              </small>
            )}
          </div>
          {!unlocked && (
            <div className="book-unlock-links">
              <a href="#alliance">
                Find an alliance <ArrowRight size={13} aria-hidden="true" />
              </a>
              {alliance && <a href="#alliance">Manage your alliance</a>}
            </div>
          )}
        </div>
      ) : (
        <p className="book-starter-note">
          <Check size={14} aria-hidden="true" /> All starter recipes are available from the beginning. One personal
          project at a time.
        </p>
      )}
      <div className={`book-recipes${leaf.recipes.length === 1 ? ' has-one-recipe' : ''}`}>
        {leaf.recipes.map((recipe, index) => {
          const name = recipe.output?.name ?? assetName(recipe.output_definition_id);
          const blocked =
            shared && !alliance
              ? 'Join an alliance to craft'
              : craftingBlock(
                  recipe,
                  projects,
                  materials,
                  balance,
                  shared ? alliance?.state : undefined,
                  shared ? (alliance?.forge_slots ?? 0) : 1,
                );
          const reasonId = `${id}-recipe-${index}-reason`;
          const effect =
            (recipe.output && cardSkill(recipe.output)) ||
            effectText[recipe.output_definition_id] ||
            'A playable item for your collection.';
          return (
            <article className="book-recipe" key={recipe.id}>
              <div className="book-recipe-heading">
                <div className="book-recipe-art">
                  <CharacterArt name={name} item sizes="64px" />
                </div>
                <div>
                  <span className="book-recipe-category">
                    {shared ? 'Shared recipe' : 'Personal recipe'}
                    {!unlocked && <LockKeyhole size={12} aria-label="Locked recipe" />}
                  </span>
                  <h4>{name}</h4>
                  <span className="book-recipe-energy">
                    <Zap size={12} aria-hidden="true" />{' '}
                    {recipe.output ? `${recipe.output.play_cost} energy to play` : 'Energy shown on item'}
                  </span>
                </div>
              </div>
              <p className="book-recipe-effect">{effect}</p>
              <div className="book-recipe-ingredients">
                <div className="book-ingredient-label">
                  <span>Ingredients</span>
                  <span>{shared ? 'In bank / needed' : 'Owned / needed'}</span>
                </div>
                <ul aria-label={`${name} ingredients`}>
                  {Object.entries(recipe.ingredients).map(([material, needed]) => {
                    const owned = materials[material] ?? 0;
                    const missing = Math.max(0, needed - owned);
                    return (
                      <li key={material} className={missing ? 'is-missing' : 'is-stocked'}>
                        <SupplyArt id={material} sizes="25px" />
                        <span className="book-ingredient-name">{assetName(material)}</span>
                        <span className="book-ingredient-count" aria-label={`${owned} owned, ${needed} required`}>
                          {owned} <span>/ {needed}</span>
                        </span>
                        <small>
                          {missing ? (
                            `Need ${missing} more`
                          ) : (
                            <>
                              <Check size={11} aria-hidden="true" /> Enough
                            </>
                          )}
                        </small>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div className="book-recipe-action">
                <span>
                  <Clock3 size={14} aria-hidden="true" /> {craftingDuration(recipe.duration_seconds)}
                </span>
                <AsyncButton
                  className="button primary slim"
                  type="button"
                  disabled={busy || !!blocked}
                  aria-label={`Craft ${name}`}
                  aria-describedby={blocked ? reasonId : undefined}
                  onClick={() => onCraft(recipe)}
                >
                  <Hammer size={14} aria-hidden="true" /> Craft
                </AsyncButton>
              </div>
              <p id={reasonId} className={`book-recipe-status${blocked ? ' is-blocked' : ''}`}>
                {blocked ?? (busy ? 'Starting your project…' : 'Ready when you are.')}
              </p>
            </article>
          );
        })}
      </div>
      {!leaf.recipes.length && (
        <p className="book-empty-page">The recipes for this page are being prepared. Check back shortly.</p>
      )}
      {shared && (
        <p className="book-reserve-note">
          <CoinIcon size={14} aria-hidden="true" /> Keep the required coins in your bank. Projects pause during peace,
          war, or when their bank reserve or forge slot is unavailable.
        </p>
      )}
    </section>
  );
}

function BookProjects({data, loadedAt}: {data: CraftingOverview; loadedAt: number}) {
  const now = useClock();
  const names = new Map(
    [...data.recipes, ...(data.alliance_recipes ?? [])].map((recipe) => [
      recipe.output_definition_id,
      recipe.output?.name ?? assetName(recipe.output_definition_id),
    ]),
  );
  const projects = [
    ...data.projects.map((project) => ({project, shared: false})),
    ...(data.alliance?.projects ?? []).map((project) => ({
      project,
      shared: true,
    })),
  ];
  const active = projects.filter(({project}) => project.status !== 'completed');
  const complete = projects
    .filter(({project}) => project.status === 'completed')
    .sort((a, b) => Date.parse(b.project.created_at) - Date.parse(a.project.created_at))
    .slice(0, 4);
  return (
    <section className="book-projects" aria-label="Crafting projects">
      <div className="book-projects-heading">
        <h3>
          <Hammer size={17} aria-hidden="true" /> At the workbench
        </h3>
        <span>
          {active.length} in progress
          {data.alliance
            ? ` · ${data.alliance.forge_slots} shared ${data.alliance.forge_slots === 1 ? 'slot' : 'slots'}`
            : ''}
        </span>
      </div>
      {!active.length && (
        <p className="book-projects-empty">Your workbench is clear. Choose a recipe on any page to begin.</p>
      )}
      <div className="book-project-list">
        {active.map(({project, shared}) => {
          const progress = projectProgress(project, loadedAt, now);
          const name = names.get(project.output_definition_id) ?? assetName(project.output_definition_id);
          return (
            <article key={project.id} className={`book-project${project.paused_reason ? ' is-paused' : ''}`}>
              <div>
                <strong>{name}</strong>
                <span>{shared ? 'Alliance forge' : 'Personal project'}</span>
              </div>
              <p>
                {project.paused_reason ? (
                  <>
                    <Pause size={13} aria-hidden="true" /> {project.paused_reason}
                  </>
                ) : (
                  <>
                    <Clock3 size={13} aria-hidden="true" />{' '}
                    {progress.remaining
                      ? `${timeRemaining(new Date(now + progress.remaining * 1000).toISOString(), now)} remaining`
                      : 'Finishing…'}
                  </>
                )}
              </p>
              <progress value={progress.percent} max={100} aria-label={`${name} crafting progress`} />
            </article>
          );
        })}
      </div>
      {!!complete.length && (
        <div className="book-completed">
          <span>Recently delivered</span>
          {complete.map(({project, shared}) => (
            <p key={project.id}>
              <Check size={13} aria-hidden="true" />
              <strong>{names.get(project.output_definition_id) ?? assetName(project.output_definition_id)}</strong>
              <span>to {shared ? 'the alliance bank' : 'your collection'}</span>
            </p>
          ))}
        </div>
      )}
      <p className="book-projects-footnote">
        Ingredients are spent when you start. Projects cannot be cancelled. Finished items arrive automatically.
      </p>
    </section>
  );
}

export function RecipeBook({
  data,
  loadedAt,
  busy,
  onCraft,
}: {
  data: CraftingOverview;
  loadedAt: number;
  busy: boolean;
  onCraft: (recipe: Recipe) => void;
}) {
  const [page, setPage] = useState(0);
  const pages = recipeBookPages(data);
  return (
    <section className="recipe-book" aria-label="Your recipe book">
      <header className="recipe-book-title">
        <div>
          <p className="eyebrow">
            <BookOpen size={14} aria-hidden="true" /> THE KEEPER’S HANDBOOK
          </p>
          <h2>Your recipe book.</h2>
        </div>
        <span>
          {pages.reduce((count, leaf) => count + leaf.recipes.length, 0)} recipes · {pages.length} pages
        </span>
      </header>
      <nav className="recipe-book-tabs" aria-label="Recipe book pages">
        {pages.map((leaf, index) => {
          const locked =
            index > 0 &&
            (!data.alliance || data.alliance.state !== 'ready' || data.alliance.bank_coins < leaf.requiredBalance);
          return (
            <button
              type="button"
              key={leaf.title}
              aria-current={index === page ? 'page' : undefined}
              aria-label={`Page ${index + 1}: ${leaf.title}${locked ? ', locked, view requirements' : ''}`}
              onClick={() => setPage(index)}
            >
              <span className="book-tab-number">0{index + 1}</span>
              <span>
                <strong>
                  {leaf.title}
                  {locked && <LockKeyhole size={12} aria-hidden="true" />}
                </strong>
                <small>{leaf.subtitle}</small>
              </span>
            </button>
          );
        })}
      </nav>
      <div className="recipe-book-paper">
        <RecipeBookPage data={data} page={page} busy={busy} onCraft={onCraft} />
        <div className="book-page-controls">
          <button
            type="button"
            disabled={page === 0}
            onClick={() => setPage((current) => Math.max(0, current - 1))}
            aria-label="Previous recipe page"
          >
            <ChevronLeft size={15} aria-hidden="true" /> Previous
          </button>
          <span aria-live="polite">
            Page {page + 1} of {pages.length} · {pages[page].recipes.length}{' '}
            {pages[page].recipes.length === 1 ? 'recipe' : 'recipes'}
          </span>
          <button
            type="button"
            disabled={page >= pages.length - 1}
            onClick={() => setPage((current) => Math.min(pages.length - 1, current + 1))}
            aria-label="Next recipe page"
          >
            Next <ChevronRight size={15} aria-hidden="true" />
          </button>
        </div>
        <BookProjects data={data} loadedAt={loadedAt} />
      </div>
    </section>
  );
}

export function Workshop({
  recipes,
  projects,
  materials,
  balance,
  slots,
  loadedAt,
  busy,
  onCraft,
  alliance = false,
  state,
}: {
  recipes: Recipe[];
  projects: CraftProject[];
  materials: Record<string, number>;
  balance: number;
  slots?: number;
  loadedAt: number;
  busy: boolean;
  onCraft: (id: string) => void;
  alliance?: boolean;
  state?: string;
}) {
  const now = useClock();
  const active = projects.filter((p) => p.status !== 'completed');
  const finished = projects
    .filter((p) => p.status === 'completed')
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .slice(0, 6);
  return (
    <section className={`alliance-panel workshop${alliance ? ' alliance-forge' : ' personal-forge'}`}>
      <div className="alliance-section-title">
        <div>
          <p className="eyebrow">{alliance ? 'THE SHARED FORGE' : 'YOUR CRAFTING STATION'}</p>
          <h2>
            <Hammer size={23} />
            {alliance ? 'Alliance crafting' : 'Make your next advantage'}
          </h2>
        </div>
        {slots !== undefined && (
          <span className="alliance-badge">
            {slots} active forge {slots === 1 ? 'slot' : 'slots'}
          </span>
        )}
      </div>
      <p>
        {alliance
          ? 'Special projects progress while Ready for war. Peace, war, insufficient coins, or a missing forge slot pause them without losing progress. Finished items go to the bank.'
          : 'Spend supplies to make useful items for your deck. Completed items arrive in your collection automatically.'}{' '}
        Ingredients are spent when you start. Projects cannot be cancelled.
      </p>
      <div className={`recipe-grid${recipes.length === 1 ? ' recipe-grid-single' : ''}`}>
        {recipes.map((recipe) => {
          const blocked = craftingBlock(recipe, projects, materials, balance, state, slots ?? 1);
          const name = recipe.output?.name ?? assetName(recipe.output_definition_id);
          return (
            <article className="recipe-card" key={recipe.id}>
              <div className="recipe-art">
                <CharacterArt
                  name={name}
                  item
                  sizes="auto, (max-width: 760px) calc(100vw - 84px), (min-width: 1440px) 640px, calc((100vw - 140px) / 2)"
                />
              </div>
              <div className="recipe-copy">
                <p className="eyebrow">{alliance ? 'ALLIANCE RECIPE' : 'PERSONAL RECIPE'}</p>
                <h3>{name}</h3>
                {recipe.output?.description && <p className="recipe-lore">{recipe.output.description}</p>}
                <p className="recipe-skill">
                  {recipe.output
                    ? cardSkill(recipe.output)
                    : (effectText[recipe.output_definition_id] ?? 'A playable item for your collection.')}
                  {recipe.output && <small>{recipe.output.play_cost} energy to play</small>}
                </p>
                <div className="recipe-cost" aria-label="Ingredients">
                  {Object.entries(recipe.ingredients).map(([id, amount]) => (
                    <span className={(materials[id] ?? 0) < amount ? 'is-missing' : ''} key={id}>
                      <SupplyArt id={id} sizes="27px" />
                      {amount} {assetName(id)} <small>({materials[id] ?? 0} owned)</small>
                    </span>
                  ))}
                </div>
                <span className="recipe-time">
                  <Clock3 size={14} />
                  {craftingDuration(recipe.duration_seconds)}
                </span>
                {alliance && (
                  <span className="recipe-time">
                    <CoinIcon size={15} />
                    Keep {recipe.required_balance.toLocaleString()} in the bank to progress
                  </span>
                )}
                <AsyncButton className="button primary" disabled={busy || !!blocked} onClick={() => onCraft(recipe.id)}>
                  {blocked ?? 'Start crafting'}
                </AsyncButton>
              </div>
            </article>
          );
        })}
      </div>
      <h3 className="workshop-project-heading">
        In progress <span>{active.length}</span>
      </h3>
      {!active.length && <p className="alliance-muted">Your forge is quiet. Choose a recipe to begin.</p>}
      <div className="craft-projects">
        {active.map((project) => {
          const progress = projectProgress(project, loadedAt, now);
          const paused = project.paused_reason;
          return (
            <article className={`craft-project${paused ? ' is-paused' : ''}`} key={project.id}>
              <div>
                <h4>{assetName(project.output_definition_id)}</h4>
                <span>
                  {paused ? (
                    <>
                      <Pause size={13} />
                      {paused}
                    </>
                  ) : (
                    <>
                      <Clock3 size={13} />
                      {progress.remaining
                        ? `${timeRemaining(new Date(now + progress.remaining * 1000).toISOString(), now)} remaining`
                        : 'Finishing…'}
                    </>
                  )}
                </span>
              </div>
              <progress
                value={progress.percent}
                max={100}
                aria-label={`${assetName(project.output_definition_id)} crafting progress`}
              />
            </article>
          );
        })}
      </div>
      {finished.length > 0 && (
        <details className="alliance-details">
          <summary>Recently completed · {finished.length}</summary>
          {finished.map((p) => (
            <p key={p.id}>
              <Check size={14} /> {assetName(p.output_definition_id)} · delivered to{' '}
              {alliance ? 'the bank' : 'your collection'}
            </p>
          ))}
        </details>
      )}
    </section>
  );
}

export default function CraftingPage({
  onRefresh,
  notify,
  winReward,
  onEarnCoins,
}: {
  onRefresh: () => Promise<unknown>;
  notify: Notify;
  winReward?: number;
  onEarnCoins?: () => void;
}) {
  const {data, error, load, updatedAt} = useLiveData<CraftingOverview>('crafting');
  const {busy, run} = useAllianceAction(load, onRefresh, notify);
  const [amount, setAmount] = useState('1');
  const count = quantity(amount);
  return (
    <div className="alliance-page">
      <header className="alliance-hero workshop-hero">
        <WorldSceneArt filename="workshop-forge-v1.webp" className="alliance-hero-art" />
        <div className="alliance-hero-copy">
          <p className="eyebrow">
            <Hammer size={15} /> THE WORKSHOP
          </p>
          <h1>
            A small edge.
            <br />
            Made by you.
          </h1>
          <p>Gather a little magic. Make something useful. Turn your hard-won supplies into your next advantage.</p>
          <span className="alliance-hero-caption">
            <Sparkles size={16} /> Gather. Craft. Take it into battle.
          </span>
        </div>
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
        <p role="status">Opening the workshop…</p>
      ) : (
        <>
          <section className="alliance-panel workshop-supplies">
            <div className="alliance-section-title">
              <h2>
                <ShoppingBag size={23} />
                Supplies
              </h2>
              <span className="alliance-balance">
                <CoinIcon size={22} />
                {data.account.balance.toLocaleString()}
                <small>your coins</small>
              </span>
            </div>
            {onEarnCoins && <CoinEarningPrompt winReward={winReward ?? 10} onEarnCoins={onEarnCoins} />}
            <div className="supply-discovery">
              <span className="supply-discovery-icon">
                <Swords size={24} />
              </span>
              <div>
                <h3>Bring something back from battle.</h3>
                <p>
                  Win a match against the AI for a {Math.round((data.drop_rules?.chance ?? 0.5) * 100)}% chance to find
                  a crafting supply. Herbs are the most common; Essence is the rarest. Your spoils go straight into your
                  inventory.
                </p>
              </div>
            </div>
            <div className="supply-purchase">
              <label>
                Quantity per purchase
                <input
                  type="number"
                  min="1"
                  max="100"
                  step="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </label>
              <p>Supplies can also be deposited into your alliance’s bank.</p>
            </div>
            <div className="supply-grid">
              {data.supplies.map((supply) => (
                <article className={`supply-card supply-${supply.id}`} key={supply.id}>
                  <SupplyArt id={supply.id} sizes="auto, (max-width: 500px) 83px, (max-width: 1100px) 76px, 90px" />
                  <div>
                    <p className="eyebrow">
                      {{
                        herbs: 'BOTANICAL',
                        ore: 'MINERAL',
                        essence: 'ARCANE',
                        linen: 'TEXTILE',
                        resin: 'BOTANICAL',
                        moonstone: 'ARCANE',
                      }[supply.id] ?? 'MATERIAL'}
                    </p>
                    <h3>{supply.name}</h3>
                    <p>{data.materials[supply.id] ?? 0} in your inventory</p>
                    <span>
                      <CoinIcon size={14} />
                      {supply.price} each
                    </span>
                  </div>
                  <AsyncButton
                    className="button secondary"
                    disabled={busy || !count || count > 100 || count * supply.price > data.account.balance}
                    onClick={() =>
                      run(
                        'crafting/supplies',
                        {material_id: supply.id, amount: count},
                        'Supplies added to your inventory.',
                        true,
                      )
                    }
                  >
                    Buy {count ?? '—'} · <CoinIcon size={15} />
                    {count ? (count * supply.price).toLocaleString() : '—'}
                  </AsyncButton>
                </article>
              ))}
            </div>
          </section>
          <RecipeBook
            data={data}
            loadedAt={updatedAt}
            busy={busy}
            onCraft={(recipe) => {
              const path = recipeCraftTarget(recipe, data.alliance?.id);
              if (!path) return;
              return run(
                path,
                {recipe_id: recipe.id},
                recipe.scope === 'alliance'
                  ? 'Project started in the shared forge. Your item will arrive in the alliance bank.'
                  : 'Crafting started. Your item will arrive in your collection.',
                true,
              );
            }}
          />
        </>
      )}
    </div>
  );
}
