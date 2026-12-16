// The player handbook: how a country works and eats, where its goods are kept, who its citizens are and how the
// country is defended. It is shown inside a tournament and on the public guide page.

import {ReactNode, useState} from 'react';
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
  UserRound,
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
import {count, duration, isPlaced, isTown, label} from '../common';
import {footprintSize, footprintText} from '../PlotMap/model';
import {researchLevel} from '../Research/model';

import {FieldGuide} from './Styles';

const CHAPTERS = [
  ['work', 'Work & food'],
  ['space', 'Land & storage'],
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

// Where a recipe is carried out: goods are made by hand or at the furnace or workshop, and whatever stands on a tile
// is built on that tile
const madeWhere = (catalog: TribesState['catalog'], item: string) => {
  const {facility} = catalog.recipes[item];
  const building = facility ? label(facility).toLowerCase() : '';
  if (!isPlaced(catalog, item)) return facility ? `At the ${building}` : 'By hand';
  return facility ? `On its own tiles, needs a finished ${building}` : 'On its own tiles';
};

const PlotDiagram = () => (
  <div className="plot-canvas">
    <span className="plot-size">16 × 16 tiles</span>
    <svg
      aria-label="Example 16 by 16 plot: a two by two house, a three by three farm, and a mine beside mineral tiles. Empty tiles remain available."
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
        <rect height="22" rx="3" width="22" x="125" y="53" />
        <path d="m131 70 5-10 5 10" fill="none" stroke="#eef0df" strokeWidth="2" />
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

const Guide = ({catalog}: {catalog?: TribesState['catalog']}) => {
  const [citizens, setCitizens] = useState(8);
  const [storage, setStorage] = useState<'personal' | 'country'>('personal');
  const dailyFood = catalog?.food_per_member_day ?? 3;
  const fishRecipe = catalog?.recipes.smoked_fish ?? {inputs: {fish: 4}, seconds: 180, facility: null};
  const foodRoom = catalog?.store_room?.food_store ?? 5000;
  const immigration = catalog?.immigration_per_member ?? 20;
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
  const recipeSeconds = mealRecipe.seconds;
  const warehouseRoom = catalog?.store_room?.warehouse ?? 10000;
  const storageCapacity = storage === 'personal' ? packRoom : warehouseRoom;
  const wheat = mealRecipe.inputs.wheat ?? 4;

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
            Gather, feed, build and trade. Elect a leader. Protect your country and choose when to strike.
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
      <section aria-labelledby="guide-start-title" className="quick-start" id="guide-start">
        <div className="section-label">
          <span className="eyebrow">Start here</span>
          <h2 id="guide-start-title">Your first four moves</h2>
          <p>You do not need an army to be useful.</p>
        </div>
        <ol className="first-steps">
          <li>
            <span className="step-number">01</span>
            <Vote aria-hidden size={25} />
            <h3>Meet your country</h3>
            <p>Check your citizens, food and houses. Vote for a leader before kickoff.</p>
          </li>
          <li>
            <span className="step-number">02</span>
            <ItemIcon item="timber" size={30} />
            <h3>Gather something</h3>
            <p>
              Open the Work tab. Choose one of your country’s plots, a resource and a few hours. It all goes into your
              pack.
            </p>
          </li>
          <li>
            <span className="step-number">03</span>
            <ItemIcon item="bread" size={30} />
            <h3>Keep meals coming</h3>
            <p>Craft wheat into bread or fish into smoked fish. Meals feed your country only from its food store.</p>
          </li>
          <li>
            <span className="step-number">04</span>
            <ItemIcon item="farm" size={32} />
            <h3>Build, then collect</h3>
            <p>
              Place a production building where the most of its ground lies around it. A wagon yard nearby collects what
              it makes. Without one, come back to collect it into the warehouse or the food store.
            </p>
          </li>
        </ol>
      </section>
      <section className="guide-chapter" id="guide-work">
        <ChapterHeading number="01" title="Make things. Keep everyone fed.">
          Your work queue and your country’s buildings work alongside each other.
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
                Queue up to {(catalog?.queue_seconds ?? 86400) / 3600} hours. One personal job at a time; many buildings
                can produce together.
              </p>
            </div>
            <Detail title="Gathering and crafting">
              <ul>
                <li>
                  An axe doubles timber gathering. A pickaxe doubles stone, iron ore and coal gathering. Keep the tool
                  in your pack; stored or listed tools do not help.
                </li>
                <li>
                  Everything you gather goes into your own pack as it is gathered. The gather form shows how many hours
                  fit in the room your pack has left.
                </li>
                <li>
                  A gather stops when your pack is full. It keeps what it gathered, your next job moves up, and a
                  notification tells you how much came in. Nothing spills into the warehouse or the food store and
                  nothing is lost.
                </li>
                <li>
                  Lumber, leather, stone blocks, bread and smoked fish are made by hand, with no building. Iron ingots
                  are made at the furnace, and axes and pickaxes at the workshop. A country has at most one furnace and
                  one workshop, and any number of citizens can work there at once.
                </li>
                <li>
                  Each level of the furnace and of the workshop makes the work that needs it faster: half the time at
                  level 2 and a fifth at level 5. The furnace smelts ingots faster, and the workshop makes tools and
                  lets its weapons and the fortress be built faster. Work keeps the pace it was queued at, so an upgrade
                  speeds up what is queued after it is done.
                </li>
                <li>
                  You choose where the materials come from: your pack or the warehouse, or the food store for wheat and
                  fish. The finished goods always go back to that same place, so an axe made from the country’s
                  materials is the country’s.
                </li>
              </ul>
            </Detail>
            <Detail title="Research and new resources">
              <ul>
                <li>
                  Build one permanent school for your country. It has three levels, then becomes a university with three
                  more. Any citizen can queue research from Work or the school.
                </li>
                <li>
                  One research can be queued or running for the country at a time. Learn the recipe’s crafted
                  ingredients first and reach the school level shown on its card. Research uses one prototype’s
                  ingredients and your work queue; it cannot be finished early with TNB.
                </li>
                <li>
                  Base research times are 1, 2 and 4 hours at School 1–3, then 6, 8 and 12 hours at University 1–3.
                  Tournament settings may change the pace. Completed research is public and the whole country keeps that
                  recipe for the tournament.
                </li>
                <li>
                  Upgrade the workshop into a factory for modern goods and vehicles. Aircraft need an airfield, later
                  ships a coastal shipyard, and missiles the missile works. Recipe cards name the facility they need.
                </li>
                <li>
                  Flint and clay are widespread. Scarce minerals occur only in their listed geographic regions,
                  including the unclaimed land of countries omitted from the tournament. Trade or claim deposits to
                  complete a supply chain.
                </li>
                <li>
                  Eight uranium patches exist: two in Canada and one each in Germany, Russia, Ukraine, Niger, Kazakhstan
                  and Australia. Hand gathering rolls once an hour with a 5% base chance of 1 ore, about one every 20
                  hours before the bonus. A mine starts at 10%, adding 5 percentage points per level up to 30%.
                </li>
                <li>
                  Each empty hour adds 1 percentage point to the next uranium roll. A find resets that bonus, plays a
                  discovery sound when sounds are on, and appears in the record. The current odds are shown before
                  gathering and on the mine.
                </li>
                <li>
                  Nuclear recipes need resources originating in at least four country regions. Nuclear construction is
                  public in Military, so every country can see it coming.
                </li>
              </ul>
            </Detail>
            <Detail title="Queues and production buildings">
              <ul>
                <li>
                  Reorder work that has not started. Cancel your own work to keep what is already made and get the
                  unused materials back where they came from. The work behind it moves up, as it does when construction
                  is finished early for TNB.
                </li>
                <li>
                  Anything built on the map can be finished at once with TNB: a building, an upgrade, a defense or a
                  weapon, including repairs and re-arming. Finish now is on its card on the plot map and on its job in
                  the work queue, and any citizen of the country can pay.
                </li>
                <li>
                  Finishing at once costs 1 TNB for each minute until the work would be done on its own, so work that
                  still waits in its builder’s queue pays for that wait too. Moved ahead of the waiting work it costs
                  less. The price is broken down, and you choose the wallet or treasury that pays, before anything is
                  charged.
                </li>
                <li>Gathering, crafting, research and land claims cannot be finished early.</li>
                <li>
                  A production building keeps what it makes, up to 100 for each of its levels, and stops when it is
                  full. Its goods stay there until a citizen collects them.
                </li>
                <li>
                  Collecting moves what fits into the warehouse, or into the food store from a farm or a dock. The rest
                  stays in the building. Open Collect at the top of any page to enter a quantity for one resource across
                  all buildings. Max fills in as much as fits. Use Collect everything to take all kinds of goods at
                  once. The fullest buildings empty first. The warehouse and the food store also collect from the
                  buildings that feed them.
                </li>
                <li>Upgrading a production building makes it work faster and hold more.</li>
                <li>
                  A production building works the tiles of its own ground within a tile of its walls: up to 16 for a
                  camp or a mine, and 25 for a farm or a dock. A tile gives nothing while something else stands on it or
                  another building works it, so where a building stands decides how much it makes. The plot map shows
                  what a spot is worth before you build. A tournament that began before this rule makes the same from
                  any spot.
                </li>
                <li>
                  A wagon yard’s wagons collect from every production building within 3 tiles of its walls, and one tile
                  further for each of its levels. They cross onto your country’s neighbouring plots, and they move what
                  fits, the fullest building first.
                </li>
                <li>
                  A furnace, a workshop or a plant can keep making one of its goods by itself. Choose what it makes and
                  how many the country should keep. It works out of the country’s stores in nobody’s queue, rests at
                  that number, and waits while a material is missing.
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
              <p>Hungry? Non-food harvesting drops to half. Wheat and fish stay at full speed so you can recover.</p>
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
                  <small>2 × 2 · home for one citizen</small>
                </li>
                <li>
                  <i className="legend-farm" />
                  <strong>Farm</strong>
                  <small>3 × 3 · harvests wheat</small>
                </li>
                <li>
                  <i className="legend-mine" />
                  <strong>Mine</strong>
                  <small>Build near mineral tiles</small>
                </li>
                <li>
                  <i className="legend-free" />
                  <strong>Open space</strong>
                  <small>Room for your next idea</small>
                </li>
              </ul>
            </div>
            <p className="small-copy">
              Illustrative layout. Choose visible terrain; discover a location’s yield after the building finishes.
            </p>
            <div className="town-note">
              <ItemIcon item="treasury" size={40} />
              <p>
                <strong>Your town stands on the capital.</strong> A house for each starting citizen, the warehouse, the
                food store, the treasury, the shipping depot, the marketplace and the town hall are there from kickoff.
                Click any of the six on the map to open it. Goods are stored at the warehouse and the food store, TNB is
                kept at the treasury, and goods leave for another country from the shipping depot. Everyone trades at
                the marketplace, and the country votes and decides who joins at the town hall.
              </p>
            </div>
            <Detail title="Placement, resources and expansion">
              <ul>
                <li>
                  Every plot has 16 × 16 tiles. Footprints must fit and cannot overlap anything that is built or being
                  built: buildings, weapons and defenses alike.
                </li>
                <li>
                  A plot holds one amount of each resource in its ground. Everyone gathering a resource on the plot and
                  every building making it there take from that same amount.
                </li>
                <li>
                  A production building stands wholly on the ground that holds its resource: an oil well on an oil
                  field, a quarry on rock, a lumber camp in forest. Each kind of ground lies in one stretch of a plot,
                  so there is room to plan where everything goes.
                </li>
                <li>
                  Stone, iron ore, coal and oil are a fixed amount: what is taken does not come back. Upgrading a mine
                  takes it out faster; it does not add any. Timber, wheat, hides and fish grow back.
                </li>
                <li>
                  Docks and war galleys need sea. Houses need land and cannot cover mineral veins. Buildings and
                  defenses never move. The leader can demolish most of them, with no refund, but never a house, the
                  warehouse, the food store, the treasury or the shipping depot.
                </li>
                <li>
                  Claim adjacent land or sea when you need resources, space or weapon range. Claims cost country TNB,
                  materials and time. Land is never captured, and the capital never changes.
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
                    You can make your pack bigger, up to level {packLevels}. Each level adds {count(packLevelRoom)}{' '}
                    items and is paid for at once, from your pack or from the warehouse: {packPrice} for each level the
                    pack already has. Upgrade it on the pack itself, under Inventory or wherever the warehouse or the
                    food store is open on the map. A bigger pack stays yours if you change countries.
                  </li>
                )}
                <li>
                  A country has one warehouse, one food store, one treasury and one shipping depot. None can be built
                  again or demolished. The warehouse and the food store grow by upgrading, up to level {levels}, and
                  keep working while they are upgraded.
                </li>
                <li>
                  The warehouse holds {count(warehouseRoom)} items for each level: raw materials, refined goods and
                  tools. The food store holds {count(foodRoom)} for each level. At level 1 it holds at least{' '}
                  {catalog?.food_room_per_founder ?? 15} for each citizen the country started with. A country keeps its
                  goods nowhere else.
                </li>
                <li>
                  Nothing is ever lost or passed on for lack of room. A gather into a full pack stops. A full building
                  stops. Crafted goods take the place of their materials. Collecting takes only what fits. Buying,
                  sending and moving goods are refused when the receiving pack or store has no room.
                </li>
                <li>
                  Bread or smoked fish made from food in your pack comes back to your pack. Move it to the food store
                  before it can feed anyone.
                </li>
                <li>
                  Personal trades use your pack and wallet. Country trades use the warehouse, the food store and the
                  treasury. Any citizen can trade country goods or withdraw country goods and TNB; every action is
                  recorded.
                </li>
                <li>
                  Only you cancel your personal listings. Any citizen can cancel country goods listings. The leader
                  manages country weapon listings.
                </li>
              </ul>
            </Detail>
            <Detail title="The job board">
              <ul>
                <li>
                  A job asks for goods and names the TNB it pays for them: 250 TNB for 500 lumber. Any citizen can post
                  one for themselves, paid from their wallet, or for their country, paid from the treasury. Every
                  country sees it on the job board.
                </li>
                <li>
                  The whole reward is set aside when the job is posted. Each delivery is paid its share the moment it
                  arrives: 120 of 500 lumber earns 120/500 of the reward. A delivery too small to earn 1 TNB is refused.
                </li>
                <li>
                  Deliver from your pack and the TNB goes to your wallet, or from your country’s warehouse or food store
                  and it goes to the treasury. The goods go to the pack of the player who posted the job, or to the
                  warehouse or food store of the country that did.
                </li>
                <li>
                  You cannot fill your own job, and a country’s stores cannot fill its own job. Its citizens can, from
                  their packs, and the treasury pays them.
                </li>
                <li>
                  Only you take down your own job. Any citizen can take down their country’s. What a job has not paid
                  out goes back to the wallet or treasury it came from, and the same happens to every job still open
                  when the tournament ends.
                </li>
              </ul>
            </Detail>
          </article>
        </div>
      </section>
      <section className="guide-chapter" id="guide-citizens">
        <ChapterHeading number="03" title="A country is its citizens.">
          More hands help you grow. Houses, food and trust keep everyone together.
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
              <span className="eyebrow">Make room first</span>
              <h3>
                One house.
                <br /> One citizen.
              </h3>
              <div aria-label="One house holds one citizen" className="house-citizen" role="img">
                <House aria-hidden size={22} />
                <span aria-hidden>=</span>
                <UserRound aria-hidden size={22} />
              </div>
              <p>
                Every country starts with a house for each citizen, in the town on its capital. A new citizen is
                accepted only while a house stands free, so build one first. More citizens also need more meals.
              </p>
            </article>
            <article>
              <span className="fact-icon">
                <Crown aria-hidden size={24} />
              </span>
              <span className="eyebrow">The joining fee</span>
              <div className="immigration-formula">
                <strong>{immigration}</strong>
                <span>
                  × population
                  <br />
                  of the receiving country
                </span>
              </div>
              <p>
                A country of 5 costs <strong>{5 * immigration} TNB</strong> to join. An applicant pays it or asks the
                treasury to. An invited player never pays: the treasury or the inviting leader does.
              </p>
            </article>
          </div>
        </div>
        <div className="two-column compact-details">
          <Detail title="Leader powers and election rules">
            <ul>
              <li>
                The organizer assigns starting citizens to real countries for free. Starting countries have a house for
                each of those citizens and three days of meals for them in the food store.
              </li>
              <li>
                Later elections follow the tournament schedule. Only current citizens’ votes for current citizens count
                at close.
              </li>
              <li>
                Ties choose randomly among tied candidates. With no votes, a current citizen is selected at random.
              </li>
              <li>
                Leaders invite and remove citizens, demolish buildings and defenses, move and sell weapons, and launch
                attacks. Any citizen can build. No removals during voting; a leader waits for a successor before moving.
              </li>
              <li>
                Between elections, any citizen can call a vote at the town hall to replace the leader with another
                citizen, so a leader who stopped playing does not hold the country back. It passes as soon as more than
                half of the citizens are for it. The former leader stays a citizen.
              </li>
            </ul>
          </Detail>
          <Detail title="Joining, moving and leaving">
            <ul>
              <li>
                Apply to another country while staying in yours, or accept an invitation. Only one request to join can
                be pending.
              </li>
              <li>
                A free house and the payment are checked together at acceptance. If either fails, you stay where you are
                and your work remains untouched.
              </li>
              <li>
                A successful move or removal settles work so far, then cancels the remainder. Unused country
                reservations return; unused personal reservations are lost.
              </li>
              <li>
                Your wallet, pack and personal listings stay yours. Buildings, weapons, defenses, stored production and
                country listings stay with the old country.
              </li>
            </ul>
          </Detail>
        </div>
      </section>
      <section className="guide-chapter" id="guide-battle">
        <ChapterHeading number="04" title="Choose when to strike.">
          Any citizen can build, repair and re-arm. The leader chooses a rival weapon or production building and
          launches an attack.
        </ChapterHeading>
        <div className="battle-board">
          <div className="battle-intro">
            <span className="eyebrow light">
              <Swords aria-hidden size={14} /> Attacks at any time
            </span>
            <h3>
              Build it where it stands.
              <br />
              <em>Choose your target.</em>
            </h3>
            <p>
              Attacks take two hours per plot to arrive. See the exact forecast before launching; defenses and repairs
              can change the result before it lands. Every country can see attacks in flight.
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
              Defenses protect only their own plot, weakest first. Only health lost by the target changes the score.
              Damage beyond its remaining health is wasted. Equal scores share a rank.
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
                Any citizen can build one, with materials from their pack or the warehouse. It belongs to the country.
                Cancelling returns the materials. Like a building, it can be finished at once with TNB while it is being
                built.
              </li>
              <li>
                Battering rams and scorpions need no workshop. Advanced weapons need the country’s finished workshop but
                are still built on their own tiles; fire throwers, bombards and war galleys also use oil.
              </li>
              <li>
                Only the leader launches an attack. Choose a rival weapon or production building on the map, select
                armed weapons in range, and check the forecast. Weapons from different plots arrive together when the
                furthest arrives. An attack cannot be recalled or sped up, and must arrive by the tournament’s end.
              </li>
              <li>
                A weapon listed for sale cannot fire. The target of an incoming attack cannot move, be demolished or be
                listed for sale until every attack aimed at it has landed. Unarmed weapons can still move and be
                attacked.
              </li>
              <li>
                A defense never moves and cannot be sold. It absorbs only its listed weapon categories on its plot,
                weakest defense first. Ground is stopped by walls, Artillery by forts and bunkers, Sea by coastal
                defenses, Air by anti-aircraft, and Missile by missile defenses. Fire bypasses wooden defenses marked
                Burns. A barricade has 30 health and takes 40 minutes to build, a stone wall 100 health and two hours,
                and a fortress 400 health and eight hours, before any workshop speed bonus.
              </li>
            </ul>
          </Detail>
          <Detail title="Nuclear attacks">
            <p>
              An atomic bomber is Air; a nuclear missile is Missile and can reach anywhere. Only defenses stopping that
              category intercept it. The fallout shelter then absorbs remaining nuclear damage. Anything left hits every
              weapon and production building on the target plot. Neighboring plots are unaffected. The forecast lists
              each affected target.
            </p>
          </Detail>
          <Detail title="Health, recovery and standings">
            <ul>
              <li>
                The score is target health taken from rivals minus target health lost. Defenses never count toward
                score. There is no final battle: the clock ends the tournament with the running standings. Every attack
                is in the war log.
              </li>
              <li>
                Range counts whole plots to the target’s actual plot, including diagonals. A weapon has health equal to
                its damage; production buildings have 50 per level. Unfinished things have no health and cannot be
                targeted. Houses, town buildings, the furnace and workshop cannot be attacked, even on a capital.
              </li>
              <li>
                A damaged thing works in full until zero health. Then weapons cannot fire, defenses stop nothing and
                production buildings stop producing, but stored goods can still be collected. Nothing is destroyed and
                knocked-out targets cannot be attacked again until repaired. Any citizen can queue a repair: from zero
                it costs half the ingredients and time, using the latest upgrade for a building above level one. Partial
                damage costs that share, rounded up. Re-arming costs half a weapon’s ingredients and build time. Both
                jobs can be finished early with TNB; repair never happens on its own.
              </li>
              <li>
                The results also name the tournament’s top citizens across all countries: top gatherer, crafter,
                builder, trader, settler, armorer and defender. Their figures stay private until the end, and equal
                figures share an award.
              </li>
              <li>
                Remaining treasury is split among current citizens regardless of rank. Unfilled buy orders are refunded
                to their source before that split.
              </li>
              <li>
                Land, opening-market purchases, immigration and speed-ups fund shared computer-game win rewards.
                Tournament goods expire at the end.
              </li>
            </ul>
          </Detail>
        </div>
      </section>
      <section className="guide-chapter reference-shelf" id="guide-reference">
        <ChapterHeading number="05" title="The reference shelf.">
          Look up a recipe or compare weapons when you need the details.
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
                        <span className="table-item">
                          <ItemIcon item={item} size={28} />
                          {label(item)}
                        </span>
                      </td>
                      <td>
                        {Object.entries(recipe.inputs)
                          .map(([good, amount]) => `${count(amount)} ${label(good).toLowerCase()}`)
                          .join(' + ')}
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
                          <span className="table-item">
                            <ItemIcon item={item} size={30} />
                            {label(item)}
                          </span>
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
                    <strong>{label(item)}</strong>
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

export default Guide;
