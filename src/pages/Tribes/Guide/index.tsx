// The player handbook: how a country works and eats, where its goods are kept, who its citizens are and how the
// country is defended. It is shown inside a tournament and on the public guide page.

import {Fragment, memo, ReactNode, useMemo, useState} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  Check,
  ChevronDown,
  Clock3,
  Crown,
  Eye,
  Hand,
  House,
  LockKeyhole,
  MapPin,
  Shield,
  Sprout,
  Swords,
  Users,
  Vote,
  Warehouse,
} from 'lucide-react';

import battleArt from 'assets/tribes-guide/battle-preparation.webp';
import countryCover from 'assets/tribes-guide/country-settlement.webp';
import harvestArt from 'assets/tribes-guide/harvest-and-store.webp';
import {TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import Category from '../Combat/Category';
import {count, duration, isTown, label} from '../common';
import {PlotTiebreak, tiebreakRule} from '../History/standings';
import {haulReach, workArea} from '../PlotMap/layout';
import {footprintSize, footprintText} from '../PlotMap/model';
import {researchLevel, researchSeconds} from '../Research/model';

import {guideItems, madeWhere, recipeInputs} from './crafting';
import {ItemFinder, itemLink, ItemPage} from './Items';
import {FieldGuide} from './Styles';

const CHAPTERS = [
  ['work', 'Work, food & research'],
  ['space', 'Land, storage & trade'],
  ['citizens', 'Citizens'],
  ['battle', 'Attacks and defense'],
  ['reference', 'Reference'],
];

const ChapterHeading = ({children, number, title}: {children: ReactNode; number: string; title: string}) => (
  <header className="chapter-heading">
    <span className="chapter-number">{number}</span>
    <div>
      <h2>{title}</h2>
      <p>{children}</p>
    </div>
  </header>
);

const Detail = ({children, title}: {children: ReactNode; title: string}) => (
  <details className="guide-detail">
    <summary>
      {title}
      <ChevronDown aria-hidden size={18} />
    </summary>
    <div className="detail-content">{children}</div>
  </details>
);

const PlotDiagram = () => (
  <div className="plot-canvas">
    <span className="plot-size">16 × 16 tiles</span>
    <svg
      aria-label="Example 16 by 16 plot: a two by two house, a three by three farm, and a mine entirely on mineral tiles."
      className="plot-diagram"
      role="img"
      viewBox="0 0 224 224"
    >
      <rect fill="#f1eddf" height="224" rx="16" width="224" />
      {Array.from({length: 256}, (_, index) => {
        const x = index % 16;
        const y = Math.floor(index / 16);
        const mineral = x >= 10 && x <= 13 && y >= 2 && y <= 6;
        const woodland = x < 5 && y > 10;
        let fill = '#d5ddbc';
        if (mineral) fill = '#a3aaa2';
        if (woodland) fill = '#719477';
        return <rect fill={fill} height="10" key={index} rx="1.5" width="10" x={17 + x * 12} y={17 + y * 12} />;
      })}
      <g fill="#e1b354" stroke="#8b6527" strokeWidth="1.5">
        <rect height="22" rx="3" width="22" x="41" y="65" />
        <path d="m45 75 7-6 7 6v8H45Z" fill="#fff8df" stroke="none" />
      </g>
      <g fill="#5d8869" stroke="#2d5b42" strokeWidth="1.5">
        <rect height="34" rx="3" width="34" x="89" y="113" />
        <path d="M97 119v22m8-22v22m8-22v22" stroke="#c8dea7" strokeWidth="3" />
      </g>
      <g fill="#687a80" stroke="#314b54" strokeWidth="1.5">
        <rect height="22" rx="3" width="22" x="149" y="53" />
        <path d="m155 70 5-10 5 10" fill="none" stroke="#eef0df" strokeWidth="2" />
      </g>
      <rect
        fill="none"
        height="22"
        rx="3"
        stroke="#a7772d"
        strokeDasharray="3 2"
        strokeWidth="1.5"
        width="22"
        x="65"
        y="161"
      />
    </svg>
  </div>
);

const Guide = ({catalog, plots = 'new_plots'}: {catalog?: TribesState['catalog']; plots?: PlotTiebreak}) => {
  const [citizens, setCitizens] = useState(8);
  const [query, setQuery] = useState<string | null>(null);
  const [search] = useSearchParams();
  const [storage, setStorage] = useState<'personal' | 'country'>('personal');
  const dailyFood = catalog?.food_per_member_day ?? 3;
  const fishRecipe = catalog?.recipes.smoked_fish ?? {inputs: {fish: 4}, seconds: 180, facility: null};
  const foodRoom = catalog?.store_room?.food_store ?? 5000;
  const items = useMemo(() => (catalog ? guideItems(catalog) : []), [catalog]);
  const legacyMap = catalog?.work_reach === null;
  const levels = catalog?.max_building_level ?? 5;
  const mealRecipe = catalog?.recipes.bread ?? {inputs: {wheat: 4}, seconds: 180, facility: null};
  const meals = citizens * dailyFood;
  const packLevelRoom = catalog?.pack_level_room ?? 50;
  // A game whose rules have no pack levels says nothing about them
  const packLevels = catalog ? (catalog.max_pack_level ?? 1) : 5;
  const packPrice = Object.entries(catalog?.pack_upgrade ?? {leather: 10})
    .map(([item, amount]) => `${count(amount)} ${label(item).toLowerCase()}`)
    .join(' and ');
  const packRoom = catalog?.pack_capacity ?? 100;
  const recipes = catalog ? Object.entries(catalog.recipes).filter(([item]) => !isTown(catalog, item)) : [];
  const researchTimes = [1, 2, 3, 4, 5, 6].map((level) => {
    const seconds = researchSeconds(level, catalog);
    return seconds % 3600 === 0 ? `${seconds / 3600}h` : duration(seconds, seconds % 60 !== 0);
  });
  const recipeSeconds = mealRecipe.seconds;
  const selectedItem = search.get('item');
  const warehouseRoom = catalog?.store_room?.warehouse ?? 10000;
  const storageCapacity = storage === 'personal' ? packRoom : warehouseRoom;
  const wheat = mealRecipe.inputs.wheat ?? 4;
  const workReach = catalog?.work_reach ?? 1;

  if (catalog && selectedItem && items.includes(selectedItem)) {
    return (
      <FieldGuide>
        <ItemPage catalog={catalog} item={selectedItem} key={selectedItem} />
      </FieldGuide>
    );
  }

  return (
    <FieldGuide>
      <section aria-labelledby="guide-intro" className="guide-hero">
        <div className="hero-copy">
          <span className="eyebrow light">
            <Sprout aria-hidden size={14} /> A field guide to Tribes
          </span>
          <h2 id="guide-intro">
            Build a country
            <br /> <em>together.</em>
          </h2>
          <p>One citizen. A shared country. A world worth building.</p>
          <p className="hero-description">
            The highest score at the deadline wins. Your score is damage dealt minus damage received.{' '}
            {tiebreakRule(plots)}
          </p>
          <a className="hero-link" href="#guide-start">
            Start with four simple moves <ArrowDown aria-hidden size={16} />
          </a>
        </div>
        <div className="hero-art">
          <img
            alt="A timber settlement with cottages, a watchtower and golden wheat fields in a pine-covered mountain valley"
            src={countryCover}
          />
          <span className="art-caption">
            <MapPin aria-hidden size={13} /> Different lands. Shared possibilities.
          </span>
        </div>
      </section>
      <nav aria-label="Guide chapters" className="chapter-nav">
        <span>Inside the guide</span>
        {CHAPTERS.map(([id, title], index) => (
          <a href={`#guide-${id}`} key={id}>
            <small>0{index + 1}</small>
            {title}
          </a>
        ))}
      </nav>
      {catalog && <ItemFinder items={items} missing={!!selectedItem} onQuery={setQuery} query={query} />}
      <section aria-labelledby="guide-start-title" className="quick-start" id="guide-start">
        <div className="section-label">
          <span className="eyebrow">Start here</span>
          <h2 id="guide-start-title">Your first four moves</h2>
          <p>Choose any country for free before kickoff or while the tournament is running.</p>
        </div>
        <ol className="first-steps">
          <li>
            <span className="step-number">01</span>
            <Vote aria-hidden size={25} />
            <h3>Meet your country</h3>
            <p>
              Vote in an open election on the Countries page or at the town hall. Check Overview for your country’s food
              supply.
            </p>
          </li>
          <li>
            <span className="step-number">02</span>
            <ItemIcon item="timber" size={30} />
            <h3>Gather something</h3>
            <p>
              In Work, pick a plot your country owns, a resource and a duration. Check the estimate and the room left in
              your pack before you queue the job.
            </p>
          </li>
          <li>
            <span className="step-number">03</span>
            <ItemIcon item="bread" size={30} />
            <h3>Keep meals coming</h3>
            <p>
              Craft bread from wheat or smoke fish in Work. If you used your pack, open Inventory and move the meals to
              the food store. That’s where citizens eat.
            </p>
          </li>
          <li>
            <span className="step-number">04</span>
            <ItemIcon item="farm" size={32} />
            <h3>Build, then collect</h3>
            <p>
              Open World and place a farm on wheat or a dock at sea. Use Collect to bring the harvest into storage, or
              build a wagon yard nearby to do it for you.
            </p>
          </li>
        </ol>
      </section>
      <section className="guide-chapter" id="guide-work">
        <ChapterHeading number="01" title="Make things. Keep everyone fed.">
          Gather and craft in Work. Open Country research there to unlock recipes for everyone.
        </ChapterHeading>
        <div className="two-column">
          <article className="diagram-card harvest-card">
            <span className="eyebrow">Three ways to grow</span>
            <h3>
              From a helping hand
              <br />
              to a working landscape.
            </h3>
            <div aria-label="Hand gathering, carried tools, and autonomous buildings" className="harvest-flow">
              <div>
                <span className="icon-disc">
                  <Hand aria-hidden size={30} />
                </span>
                <strong>Gather by hand</strong>
                <small>Your time, your queue</small>
              </div>
              <ArrowRight aria-hidden className="flow-arrow" size={18} />
              <div>
                <span className="icon-disc">
                  <ItemIcon item="axe" size={44} />
                </span>
                <strong>Carry a tool</strong>
                <small>Double the matching gathering rate</small>
              </div>
              <ArrowRight aria-hidden className="flow-arrow" size={18} />
              <div>
                <span className="icon-disc">
                  <ItemIcon item="lumber_camp" size={48} />
                </span>
                <strong>Build production</strong>
                <small>Runs on its own</small>
              </div>
            </div>
            <img
              alt="A wheat field, a farm building and a food store with sacks of grain, a barrel of fish and loaves of bread"
              className="harvest-art"
              loading="lazy"
              src={harvestArt}
            />
            <div className="diagram-note">
              <Clock3 aria-hidden size={17} />
              <p>
                Queue up to {(catalog?.queue_seconds ?? 86400) / 3600} hours of work. Each job must fit before the
                tournament ends. You work on one job at a time while buildings run independently.
              </p>
            </div>
            <Detail title="Gathering and crafting">
              <ul>
                <li>
                  Carry an axe to gather timber twice as fast, or a pickaxe to double your rate for stone, iron ore and
                  coal. Tools in storage or listed for sale give no bonus.
                </li>
                <li>
                  Everything you gather goes into your own pack. A gather stops when your pack is full. You keep what
                  you gathered and the next job moves up. Make room by moving goods to a country store in Inventory.
                </li>
                <li>
                  You can make lumber, leather, stone blocks and meals by hand. Iron ingots need a furnace. Axes and
                  pickaxes need a workshop or factory. Each country can have one of each crafting facility, and several
                  citizens can use it at once.
                </li>
                <li>
                  A level 2 crafting facility halves the base time for work that needs it. At level 5 the same work
                  takes a fifth of the time. Upgrades speed up jobs queued after the upgrade finishes.
                </li>
                <li>
                  Choose materials from your pack or the country’s stores. The finished goods go back to the same owner.
                  For example, bread made from the country’s wheat goes straight to the food store.
                </li>
              </ul>
            </Detail>
            <Detail title="Country research and school upgrades">
              <ul>
                <li>
                  In Work, open Country research and choose Build school. Your country can build one permanent school.
                  Upgrade it through School 3, then University 1 to University 3. Each level opens more recipes to
                  study.
                </li>
                <li>
                  Pick a research era and a recipe. Check its school level and learn any missing ingredient recipes
                  first. Upgrading the school can also require research. Buying a finished ingredient does not teach
                  your country how to make it.
                </li>
                <li>
                  Citizens with shared access can start a project using their pack or the country’s stores. Research
                  consumes one prototype’s ingredients and unlocks the recipe for everyone. Make the item separately
                  once you know it.
                </li>
                <li>
                  Only one research project can be queued or running per country. It uses your personal queue and cannot
                  be sped up with TNB. Completed research is public and stays with the country for the tournament.
                </li>
                <li>
                  {catalog?.balance?.research_seconds ? 'This tournament’s' : 'Default'} research times per recipe are{' '}
                  {researchTimes.slice(0, 3).join(', ')} for School 1–3 and {researchTimes.slice(3).join(', ')} for
                  University 1–3. Check the recipe card in your tournament for its exact time.
                </li>
                <li>
                  Research the factory, then upgrade your existing workshop. It becomes a level 1 factory and can still
                  make workshop goods. Other recipes name the finished facility they need.
                </li>
              </ul>
            </Detail>
            <Detail title="Resource deposits and uranium">
              <ul>
                <li>
                  Look for deposits in World. In new tournaments, scarce resources occur in specific regions, even when
                  those countries have no players. Claim an adjacent plot or trade for what you lack. Older tournaments
                  keep their original terrain and previously available recipes.
                </li>
                <li>
                  New maps have eight uranium deposits, two in Canada and one each in Australia, Germany, Kazakhstan,
                  Niger, Russia and Ukraine. Check your tournament’s map for available deposits.
                </li>
                <li>
                  Each hour of searching gives you a chance to find one ore. The base chance is 5% by hand and 10% with
                  a level 1 mine. Each mine upgrade adds 5 percentage points, up to 30% at level 5.
                </li>
                <li>
                  Each unsuccessful hour adds one percentage point until a find resets the bonus. Progress stays with
                  you on that plot, or with the mine. Full storage, an exhausted deposit or a disabled mine pauses the
                  search. Check the current odds in Work or on the mine.
                </li>
              </ul>
            </Detail>
            <Detail title="Queues and production buildings">
              <ul>
                <li>
                  Reorder work that has not started. Cancel your own work to keep what is already made and get the
                  unused materials back where they came from. Cancel shows exactly what comes back before you confirm.
                  The work behind it moves up, as it does when construction is finished early for TNB.
                </li>
                <li>
                  Under construction lists what every citizen is building, who queued it and when it will be done. Find
                  it on Work and between the two maps on World.
                </li>
                <li>
                  Citizens with shared access can pay TNB to finish construction, upgrades, repairs and re-arming early.
                  Choose Finish now on the plot map or in the work queue.
                </li>
                <li>
                  Finish now costs 1 TNB per remaining minute, rounded up. Time waiting in the queue counts. Check the
                  price and choose your wallet or the treasury before you confirm.
                </li>
                <li>Gathering, crafting, research and land claims cannot be finished early.</li>
                <li>
                  A production building holds 100 goods per level and pauses when full. Upgrading increases both speed
                  and capacity. Goods wait there until a citizen or a wagon collects them.
                </li>
                <li>
                  Open Collect and enter a quantity for one resource across all buildings. Max fills in as much as fits.
                  Use Collect everything to take all kinds of goods at once.
                </li>
                <li>
                  The fullest buildings empty first. Wheat and fish go to the food store. Other goods go to the
                  warehouse. Anything that does not fit stays in the building.
                </li>
                {legacyMap ? (
                  <li>
                    This tournament uses the older map. Output on matching ground is the same at every spot on the plot.
                  </li>
                ) : (
                  <li>
                    A building works matching ground under it and up to {workReach} {workReach === 1 ? 'tile' : 'tiles'}{' '}
                    beyond its walls. A 2 × 2 mine can work up to {workArea(2, workReach)} tiles and a 3 × 3 farm up to{' '}
                    {workArea(3, workReach)}. Buildings cannot share a tile’s output. Compare the highlighted work areas
                    before you build.
                  </li>
                )}
                <li>
                  A level 1 wagon yard collects from production buildings within {catalog ? haulReach(catalog) : 3}{' '}
                  tiles of its walls, even across the border of another plot your country owns. Each upgrade adds one
                  tile of reach.
                </li>
                <li>
                  Set a standing order at a crafting facility to keep a chosen quantity in stock. It uses country stores
                  and no personal queue. Production pauses when supplies run out or the target is met.
                </li>
              </ul>
            </Detail>
          </article>
          <article className="diagram-card food-card">
            <span className="eyebrow">The everyday essential</span>
            <h3>
              Raw food is the beginning.
              <br />
              Meals keep everyone going.
            </h3>
            <div className="meal-recipe">
              <div>
                <ItemIcon item="wheat" size={52} />
                <strong>{wheat} wheat</strong>
              </div>
              <div className="recipe-arrow">
                <span>{duration(recipeSeconds)}</span>
                <ArrowRight aria-hidden size={27} />
              </div>
              <div>
                <ItemIcon item="bread" size={52} />
                <strong>1 bread</strong>
              </div>
            </div>
            <p className="small-copy">
              Or {fishRecipe.inputs.fish ?? 4} fish → 1 smoked fish in {duration(fishRecipe.seconds)}. Both are made by
              hand.
            </p>
            <div className="food-calculator">
              <div className="calculator-label">
                <label htmlFor="guide-food-citizens">Citizens to feed</label>
                <strong>
                  {citizens}
                  <Users aria-hidden size={16} />
                </strong>
              </div>
              <input
                id="guide-food-citizens"
                max={24}
                min={1}
                onChange={(event) => setCitizens(Number(event.target.value))}
                type="range"
                value={citizens}
              />
              <div aria-live="polite" className="calculator-result">
                <span>
                  <strong>{count(meals)}</strong> meals / day
                </span>
                <small>{count(meals * wheat)} wheat to make them</small>
              </div>
              <p>
                {dailyFood} meals per citizen each day, eaten hourly from the food store. Meals in a pack feed no one.
              </p>
              <p className="calculator-time">
                One worker needs {duration(meals * recipeSeconds)} to craft that much bread. This is an example, not
                your country’s current food supply.
              </p>
            </div>
            <div className="warning-note">
              <Sprout aria-hidden size={18} />
              <p>
                Hunger halves ordinary non-food harvesting. Wheat and fish stay at full speed. Make meals and move them
                into the food store to recover.
              </p>
            </div>
          </article>
        </div>
      </section>
      <section className="guide-chapter" id="guide-space">
        <ChapterHeading number="02" title="Give everything a place.">
          Tile space holds your buildings. Storage space holds what you make.
        </ChapterHeading>
        <div className="two-column">
          <article className="diagram-card land-card">
            <span className="eyebrow">The world, one plot closer</span>
            <h3>One plot. 256 possibilities.</h3>
            <div className="plot-composition">
              <PlotDiagram />
              <ul className="plot-legend">
                <li>
                  <i className="legend-house" />
                  <strong>House</strong>
                  <small>2 × 2 · permanent home</small>
                </li>
                <li>
                  <i className="legend-farm" />
                  <strong>Farm</strong>
                  <small>3 × 3 · harvests wheat</small>
                </li>
                <li>
                  <i className="legend-mine" />
                  <strong>Mine</strong>
                  <small>Cover matching mineral tiles</small>
                </li>
                <li>
                  <i className="legend-free" />
                  <strong>Open space</strong>
                  <small>Room for your next idea</small>
                </li>
              </ul>
            </div>
            <p className="small-copy">
              {legacyMap
                ? 'On this map, choose matching ground. The location on that ground does not change the yield.'
                : 'Compare the map’s output estimates before building. The mine here sits entirely on mineral tiles.'}
            </p>
            <div className="town-note">
              <ItemIcon item="treasury" size={40} />
              <p>
                <strong>Look for your town on the capital.</strong> At kickoff you get a warehouse, food store,
                treasury, shipping depot, marketplace and town hall. If space is tight, look on other home plots too.
                Open a building on the map to use it. Store goods in the warehouse or food store and TNB in the
                treasury. Send goods abroad from the shipping depot, trade at the marketplace and vote at the town hall.
              </p>
            </div>
            <Detail title="Placement, resources and expansion">
              <ul>
                <li>
                  Choose a resource or a kind of building above the world map to light up the plots that have it. A
                  darker plot holds more of the resource.
                </li>
                <li>
                  Every plot has 16 × 16 tiles. Leave enough room for the entire footprint. Buildings, weapons and
                  defenses cannot overlap, even during construction.
                </li>
                <li>
                  Everyone gathering a resource on a plot shares its supply with the buildings harvesting it. Timber,
                  wheat, hides, fish and latex grow back. Other deposits are finite. Upgrades extract them faster
                  without adding to the supply.
                </li>
                <li>
                  The whole building must fit on the right ground. Place a lumber camp on forest, a farm on wheat and a
                  mine on its matching deposit. Houses need land clear of mineral veins.
                </li>
                <li>
                  Docks, ships and sea mines need sea. A shipyard needs land next to the sea. Buildings and defenses
                  stay where you place them. Leaders can demolish most without a refund. Houses, the school or
                  university and all six town buildings are permanent.
                </li>
                <li>
                  To build several of the same thing, pick it from the build menu and choose Several. Choose spots one
                  by one or drag across the plot, then build them all. They join your work queue in that order.
                </li>
                <li>
                  To select several things on your plot, choose Select several or hold Shift while you click or drag.
                  You can cancel construction you started. Leaders can also demolish what is selected or move several
                  weapons together.
                </li>
                <li>
                  Claim unowned land or sea touching your country, even diagonally. A claim reserves country materials
                  and treasury TNB. The plot becomes usable when your work finishes. You cannot capture another
                  country’s land or move your capital.
                </li>
              </ul>
            </Detail>
          </article>
          <article className="diagram-card storage-card">
            <span className="eyebrow">Available is not the same as empty</span>
            <h3>
              A place for every item.
              <br />
              Even the ones you promised.
            </h3>
            <div aria-label="Storage example" className="storage-tabs" role="group">
              <button aria-pressed={storage === 'personal'} onClick={() => setStorage('personal')} type="button">
                Personal pack
              </button>
              <button aria-pressed={storage === 'country'} onClick={() => setStorage('country')} type="button">
                Warehouse
              </button>
            </div>
            <div aria-live="polite" className="storage-example">
              <div className="storage-title">
                <ItemIcon item={storage === 'personal' ? 'pack' : 'warehouse'} size={40} />
                <div>
                  <strong>{storage === 'personal' ? 'Your pack' : 'Warehouse'}</strong>
                  <span>Illustrative capacity</span>
                </div>
                <b>
                  {count(Math.round(storageCapacity * 0.92))} <small>/ {count(storageCapacity)}</small>
                </b>
              </div>
              <div
                aria-label="56 percent available items, 24 percent reserved for work, 12 percent listed for sale, 8 percent free"
                className="storage-meter"
                role="img"
              >
                <span className="meter-available" />
                <span className="meter-reserved" />
                <span className="meter-listed" />
                <span className="meter-free" />
              </div>
              <div className="storage-key">
                <span>
                  <i className="meter-available" />
                  Available {count(Math.round(storageCapacity * 0.56))}
                </span>
                <span>
                  <i className="meter-reserved" />
                  In queued work {count(Math.round(storageCapacity * 0.24))}
                </span>
                <span>
                  <i className="meter-listed" />
                  Listed for sale {count(Math.round(storageCapacity * 0.12))}
                </span>
                <span>
                  <i className="meter-free" />
                  Free {count(Math.round(storageCapacity * 0.08))}
                </span>
              </div>
            </div>
            <div className="diagram-note">
              <LockKeyhole aria-hidden size={17} />
              <p>Reserved ingredients and sell listings still occupy their original storage. TNB never takes space.</p>
            </div>
            <div className="food-store-note">
              <ItemIcon item="food_store" size={40} />
              <p>
                <strong>Food has its own building.</strong> Wheat, fish, bread and smoked fish are kept in the food
                store. Citizens eat only bread and smoked fish, and only from there.
              </p>
            </div>
            <Detail title="Capacity, ownership and shared trust">
              <ul>
                <li>
                  Your pack holds {count(packRoom)} items{packLevels > 1 && ' at level 1'} and is yours. The warehouse
                  and the food store are the country’s. Goods move between a pack and a store only when a citizen moves
                  them, and every move is recorded.
                </li>
                {packLevels > 1 && (
                  <li>
                    Upgrade your pack in Inventory up to level {packLevels}. Each upgrade adds room for{' '}
                    {count(packLevelRoom)} items and costs {packPrice} times your current pack level. Pay from your pack
                    or the warehouse. You keep your upgrades if you move countries.
                  </li>
                )}
                <li>
                  The warehouse and the food store grow by upgrading, up to level {levels}, and keep working while they
                  are upgraded.
                </li>
                <li>
                  The warehouse holds {count(warehouseRoom)} items for each level, including raw materials, refined
                  goods and tools. The food store holds {count(foodRoom)} for each level. At level 1 it holds at least{' '}
                  {catalog?.food_room_per_founder ?? 15} for each citizen the country started with. Uncollected goods
                  stay at the buildings that produced them.
                </li>
                <li>
                  A gather stops when your pack fills. A full production building waits for collection. Crafted goods
                  take the place of their materials. Collecting takes only what fits. Buying, sending and moving goods
                  are refused when the receiving pack or store has no room.
                </li>
                <li>
                  Bread or smoked fish made from food in your pack comes back to your pack. Move it to the food store
                  before it can feed anyone.
                </li>
                <li>
                  Use Inventory to see your pack and both country stores together. Citizens with shared access can
                  withdraw country goods or treasury TNB. The country records each transfer.
                </li>
              </ul>
            </Detail>
            <Detail title="Trading at the marketplace">
              <ul>
                <li>
                  Open the marketplace on the map. Browse For sale to buy goods or Wanted to fill another player’s buy
                  order. Check Prices for price history and Trades for completed deals.
                </li>
                <li>
                  A personal trade uses your pack and wallet. A country trade uses shared stores and the treasury. Check
                  the account and available space before confirming. A multi-item order goes through together or leaves
                  everything unchanged.
                </li>
                <li>
                  Buy orders set aside TNB. Sell listings reserve goods in their original storage. Use My listings to
                  cancel your own orders. Citizens with shared access can cancel country goods listings. Only the leader
                  manages country weapon listings.
                </li>
              </ul>
            </Detail>
            <Detail title="The job board">
              <ul>
                <li>
                  Open Job board to request goods from anyone in the tournament. Post a personal job from your wallet or
                  a country job from the treasury. The full reward is set aside immediately.
                </li>
                <li>
                  You can deliver part of a request if the recipient has room. For example, delivering the first 120 of
                  500 lumber for a 250 TNB reward earns 60 TNB. The board pays in whole TNB and rejects deliveries worth
                  less than 1 TNB.
                </li>
                <li>
                  Deliver from your pack to earn TNB for yourself, or from country stores to earn it for the treasury.
                  You cannot fill your own personal job. You can fill your country’s job from your pack, but not from
                  its stores.
                </li>
                <li>
                  Only you can take down your personal job. Citizens with shared access can take down a job for their
                  country. Unpaid rewards return to the original wallet or treasury at cancellation or when the
                  tournament ends.
                </li>
              </ul>
            </Detail>
          </article>
        </div>
      </section>
      <section className="guide-chapter" id="guide-citizens">
        <ChapterHeading number="03" title="A country is its citizens.">
          Choose a country, elect a leader and work together to keep everyone fed.
        </ChapterHeading>
        <div className="citizen-board">
          <div className="election-story">
            <span className="eyebrow">Your voice, your leader</span>
            <h3>
              Private while voting.
              <br />
              Public when it counts.
            </h3>
            <ol className="election-timeline">
              <li>
                <span>
                  <Vote aria-hidden size={21} />
                </span>
                <div>
                  <strong>Cast a private vote</strong>
                  <p>Choose a current citizen. The first election closes at kickoff.</p>
                </div>
              </li>
              <li>
                <span>
                  <LockKeyhole aria-hidden size={20} />
                </span>
                <div>
                  <strong>Change your mind</strong>
                  <p>Update your vote until close. Nobody sees the running totals.</p>
                </div>
              </li>
              <li>
                <span>
                  <Eye aria-hidden size={21} />
                </span>
                <div>
                  <strong>Reveal & elect</strong>
                  <p>Ballots become public. The elected leader takes the reins.</p>
                </div>
              </li>
            </ol>
          </div>
          <div className="citizen-facts">
            <article>
              <span className="fact-icon">
                <House aria-hidden size={24} />
              </span>
              <span className="eyebrow">Getting started</span>
              <h3>Join for free</h3>
              <p>
                Every country is open, with no limit on citizens. You need neither a spare house nor an invitation.
                Citizens with shared access eat from the food store and share the final payout.
              </p>
            </article>
            <article>
              <span className="fact-icon">
                <Crown aria-hidden size={24} />
              </span>
              <span className="eyebrow">Citizenship</span>
              <h3>Vote as soon as you join</h3>
              <p>
                When a ballot is open, any citizen can vote, including someone who just joined. You can belong to one
                country per tournament and play in several tournaments at once.
              </p>
            </article>
          </div>
        </div>
        <div className="two-column compact-details">
          <Detail title="Leader powers and election rules">
            <ul>
              <li>
                Select a country before kickoff to vote in the first election. If you join during play, look for an open
                ballot at the town hall or on the Countries page.
              </li>
              <li>
                Check the schedule for later votes. Joining a country without a leader during play opens a ballot if
                needed. Only current citizens’ votes for current citizens count at close.
              </li>
              <li>
                A random draw breaks ties. If nobody votes, a random citizen wins, except in an extra enrollment
                election where a sitting leader keeps the role.
              </li>
              <li>
                The leader invites and removes citizens, manages demolition and directs attacks. Leaders cannot remove
                citizens during an election or move countries until a successor takes over.
              </li>
              <li>
                Any citizen can propose a replacement at the town hall. More than half of all citizens must vote in
                favor before time runs out. If half or more vote against, the proposal fails. A replaced leader stays a
                citizen.
              </li>
            </ul>
          </Detail>
          <Detail title="Joining, moving and leaving">
            <ul>
              <li>
                Select Choose a country on the tournament card, then Join on the country you want. You become a citizen
                immediately. Leaders can also send free invitations.
              </li>
              <li>
                Joining before kickoff, accepting an invitation or becoming leader gives you access to shared assets.
                Otherwise, ask the leader to select Grant access beside your name at the town hall. Until then you can
                vote, chat, gather, craft from your pack and trade with your own goods and wallet.
              </li>
              <li>During play the last citizen must wait for someone else to join before moving away.</li>
              <li>
                To switch countries, select Move to on another country’s card and confirm. Your vote in the old
                country’s open election is withdrawn. You can vote in your new country’s open election.
              </li>
              <li>
                A move or removal ends your unfinished work. Unused country materials and land funds go back to the
                country, but unused personal reservations are lost. Finish work funded from your pack before moving.
              </li>
              <li>
                You keep your wallet, pack and personal listings. Country property stays behind. If removed, you stay
                enrolled and can join a country again for free.
              </li>
            </ul>
          </Detail>
        </div>
      </section>
      <section className="guide-chapter" id="guide-battle">
        <ChapterHeading number="04" title="Choose when to strike.">
          Citizens with shared access can build, repair and re-arm. The leader chooses a rival capital, weapon or
          production building and launches an attack.
        </ChapterHeading>
        <div className="battle-board">
          <div className="battle-intro">
            <span className="eyebrow light">
              <Swords aria-hidden size={14} /> During the tournament
            </span>
            <h3>
              Build it where it stands.
              <br />
              <em>Choose your target.</em>
            </h3>
            <p>
              Attacks take two hours per plot to arrive. The forecast shows what would happen right now. Repairs and new
              defenses can change the outcome. All countries can see attacks in flight in Military.
            </p>
            <img
              alt="A timber catapult and a fortified stone wall stand ready in a forest clearing"
              className="battle-art"
              decoding="async"
              height={400}
              loading="lazy"
              src={battleArt}
              width={1040}
            />
            <div className="battle-path">
              <span>
                <ItemIcon item="scorpion" size={38} />
                Citizens build on the map
              </span>
              <ArrowRight aria-hidden size={17} />
              <span>
                <Crown aria-hidden size={27} />
                Leader launches
              </span>
            </div>
          </div>
          <div className="battle-example">
            <span className="eyebrow">An illustrative attack</span>
            <div className="damage-equation">
              <span>
                <strong>80</strong>raw attack
              </span>
              <b>−</b>
              <span>
                <Shield aria-hidden size={18} />
                <strong>30</strong>enemy defense
              </span>
              <b>=</b>
              <span className="effective-damage">
                <strong>50</strong>damage dealt
              </span>
            </div>
            <div className="score-equation">
              <span>
                <strong>50</strong>dealt
              </span>
              <b>−</b>
              <span>
                <strong>20</strong>received
              </span>
              <b>=</b>
              <span>
                <strong>+30</strong>running score
              </span>
            </div>
            <p>
              Defenses protect only their own plot. In this example a matching defense absorbs 30 points. Only health
              lost by the target changes the score. Damage beyond its remaining health is wasted. {tiebreakRule(plots)}
            </p>
          </div>
        </div>
        <div className="battle-checklist">
          <span>
            <Check aria-hidden size={17} />
            Weapon finished
          </span>
          <span>
            <Check aria-hidden size={17} />
            Armed and above zero health
          </span>
          <span>
            <Check aria-hidden size={17} />
            Target in range
          </span>
          <span>
            <Check aria-hidden size={17} />
            Not listed for sale
          </span>
        </div>
        <div className="two-column compact-details">
          <Detail title="Building, launching and selling">
            <ul>
              <li>
                Weapons and defenses are built where they stand. Open the build menu on the World tab, pick one from
                Weapons or Defense and place it on a tile. While you place a weapon, the map shows its range and the
                countries it would reach.
              </li>
              <li>
                Citizens with shared access can build one, with materials from their pack or the warehouse. It belongs
                to the country. Cancelling returns the materials. Like a building, it can be finished at once with TNB
                while it is being built.
              </li>
              <li>
                Check the recipe’s research level and required facility first. A workshop is enough for some recipes.
                Others require a factory, a coastal shipyard or a different facility. The build menu lists what’s
                missing.
              </li>
              <li>
                Only the leader launches an attack. Choose a rival capital, weapon or production building on the map,
                select armed weapons in range, and check the forecast. Weapons from different plots arrive together when
                the furthest arrives. An attack cannot be recalled or sped up, and must arrive by the tournament’s end.
              </li>
              <li>
                A weapon listed for sale cannot fire. The target of an incoming attack cannot move, be demolished or be
                listed for sale until every attack aimed at it has landed. Unarmed weapons can still move and be
                attacked.
              </li>
              <li>
                A defense never moves and cannot be sold. Check the Stops label to see which categories it covers.
                Matching defenses absorb damage first, starting with the weakest. Fire bypasses defenses marked Burns.
              </li>
            </ul>
          </Detail>
          <Detail title="Capitals">
            <ul>
              <li>
                Every country has a capital to defend from kickoff: its town hall, with{' '}
                {count(catalog?.capital?.health ?? 1000)} health. A country that builds nothing else can still be
                attacked there, so no country is out of reach.
              </li>
              <li>
                A rival leader attacks a capital like any other target. Open its town hall on the map, or find it under
                Capitals on Military. The defenses on its plot stop what they can first, so defend your capital’s plot
                before anything else.
              </li>
              <li>
                The health a capital loses counts in the score and never comes back: a capital cannot be repaired. At
                zero it has fallen and cannot be hit again. Nothing else changes for its country, which keeps its town
                hall, its land and everything it owns.
              </li>
            </ul>
          </Detail>
          <Detail title="Nuclear attacks">
            <p>
              Military shows nuclear projects to every country. The atomic bomber belongs to Air and the nuclear missile
              to Missile. Only defenses stopping that category intercept it. The fallout shelter then absorbs remaining
              nuclear damage. Anything left hits every weapon and production building on the target plot, and the
              capital if it stands there. Neighboring plots are unaffected. The forecast lists each affected target.
            </p>
          </Detail>
          <Detail title="Health, recovery and standings">
            <ul>
              <li>
                Standings change as attacks land. Damage to defenses earns no points. The standings freeze at the
                deadline with no extra battle. The war log records each attack.
              </li>
              {plots && (
                <li>
                  {plots === 'new_plots'
                    ? 'If scores tie, the country that claimed more land and sea plots since kickoff ranks higher. Only finished claims count. A country that started with one plot and claimed two beats one that started with 43 and claimed none.'
                    : 'If scores tie, the country holding more land and sea plots ranks higher. This tournament counted starting plots.'}{' '}
                  If the plot counts also tie, the country that produced more goods since kickoff ranks higher. Count
                  every unit gathered by hand, made by a production building or crafted. Countries tied on all three
                  share a rank.
                </li>
              )}
              <li>
                Range counts whole plots to the target’s actual plot, including diagonals. A weapon has health equal to
                its damage. Production buildings have 50 per level. Unfinished things have no health and cannot be
                targeted. A capital has its own health. Houses, the other town buildings, the furnace and workshop
                cannot be attacked, even on a capital.
              </li>
              <li>
                Damaged equipment works at full strength until its health reaches zero. Then weapons cannot fire,
                defenses stop nothing and production buildings stop producing, but stored goods can still be collected.
                Nothing is destroyed and knocked-out targets cannot be attacked again until repaired. Citizens with
                shared access can queue a repair. From zero it costs half the ingredients and time, using the latest
                upgrade for a building above level one. Partial damage costs that share, rounded up. Re-arming costs
                half a weapon’s ingredients and build time. Both jobs can be finished early with TNB. Repairs never
                happen on their own.
              </li>
              <li>
                You must belong to a country at the end to qualify for awards. The results name the top gatherer,
                crafter, builder, trader, settler, armorer and defender across all countries. Ties share an award.
              </li>
              <li>
                Unfilled buy orders and unpaid job rewards are refunded first. Each country splits its remaining
                treasury among current citizens with shared access, regardless of rank.
              </li>
              <li>
                Land, opening-market purchases and speed-ups fund shared computer-game win rewards. Tournament goods
                expire at the end.
              </li>
            </ul>
          </Detail>
          <Detail title="Your career after the tournament">
            <ul>
              <li>
                What you do in a tournament stays with you. When it ends, your work there becomes XP for your career:
                one XP for each minute of crafting, building and arming at its normal length, with set amounts for each
                resource gathered by hand and each plot settled. Research and speed-ups change how fast you earn, never
                how much.
              </li>
              <li>
                The end adds bonuses for finishing as a citizen, for your country placing in the top three ahead of
                another country, and for each award. A placing or an award adds a share of the XP your own work earned,
                so it is worth more the more you did. Bonuses never add more than that work earned in the tournament, so
                every citizen has to pitch in.
              </li>
              <li>
                XP raises your level and your title, from Newcomer to Founder. It is never spent or lost, and it gives
                no advantage inside a tournament. <Link to="/tribes/career">Your career</Link> shows the exact amounts
                and your totals across every tournament, and the <Link to="/tribes/leaderboard">leaderboard</Link> ranks
                all players.
              </li>
            </ul>
          </Detail>
        </div>
      </section>
      <section className="guide-chapter reference-shelf" id="guide-reference">
        <ChapterHeading number="05" title="The reference shelf.">
          Times are per item before facility bonuses. Check Work for research progress and your actual queue time.
        </ChapterHeading>
        <Detail title={`Recipes${catalog ? ` · ${recipes.length} things to make` : ''}`}>
          {catalog ? (
            <div aria-label="Recipe reference" className="table-scroll" role="region" tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    <th>Make</th>
                    <th>Ingredients</th>
                    <th>Time</th>
                    <th>Where</th>
                  </tr>
                </thead>
                <tbody>
                  {recipes.map(([item, recipe]) => (
                    <tr key={item}>
                      <td>
                        <Link className="table-item" to={itemLink(item)}>
                          <ItemIcon item={item} size={28} />
                          {label(item)}
                        </Link>
                      </td>
                      <td>
                        {Object.entries(recipeInputs(catalog, item)).map(([good, amount], index) => (
                          <Fragment key={good}>
                            {index > 0 && ' + '}
                            <Link to={itemLink(good)}>
                              {count(amount)} {label(good).toLowerCase()}
                            </Link>
                          </Fragment>
                        ))}
                      </td>
                      <td>{duration(recipe.seconds)}</td>
                      <td>
                        {madeWhere(catalog, item)}
                        {recipe.research_level ? (
                          <small> · Research at {researchLevel(recipe.research_level, catalog)}</small>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>The live recipe catalog appears here when it finishes loading.</p>
          )}
        </Detail>
        <Detail title="Weapons & defenses">
          {catalog ? (
            <>
              <div aria-label="Weapon reference" className="table-scroll" role="region" tabIndex={0}>
                <table>
                  <thead>
                    <tr>
                      <th>Weapon</th>
                      <th>Damage</th>
                      <th>Range</th>
                      <th>Footprint</th>
                      <th>Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(catalog.units).map(([item, unit]) => (
                      <tr key={item}>
                        <td>
                          <Link className="table-item" to={itemLink(item)}>
                            <ItemIcon item={item} size={30} />
                            {label(item)}
                          </Link>
                          <Category catalog={catalog} item={item} />
                        </td>
                        <td>{unit.damage}</td>
                        <td>{unit.unlimited_range ? 'Anywhere' : `${unit.range} plots`}</td>
                        <td>
                          {unit.size} × {unit.size}
                          {unit.sea ? ' · sea' : ''}
                        </td>
                        <td>{duration(catalog.recipes[item]?.seconds ?? 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="defense-list">
                {Object.entries(catalog.defenses).map(([item, defense]) => (
                  <div key={item}>
                    <ItemIcon item={item} size={36} />
                    <strong>
                      <Link to={itemLink(item)}>{label(item)}</Link>
                    </strong>
                    <span>{defense} health</span>
                    <Category catalog={catalog} item={item} />
                    <span>{footprintText(footprintSize(catalog, item))}</span>
                  </div>
                ))}
              </div>
              <p className="defense-rule">Defenses protect only the plot they stand on.</p>
            </>
          ) : (
            <p>The live weapon catalog appears here when it finishes loading.</p>
          )}
        </Detail>
        <footer className="guide-footer">
          <Warehouse aria-hidden size={18} />
          <p>Start small. Keep your country fed. Make one useful thing, then make the next.</p>
        </footer>
      </section>
    </FieldGuide>
  );
};

export default memo(Guide);
