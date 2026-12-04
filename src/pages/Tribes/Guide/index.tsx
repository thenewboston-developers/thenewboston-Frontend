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

import battleArt from 'assets/tribes-guide/battle-preparation-v1.webp';
import harvestArt from 'assets/tribes-guide/harvest-and-store-v1.webp';
import countryCover from 'assets/tribes-tournaments/countries-playground-v1.webp';
import {TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, duration, label} from '../common';
import {footprintSize, footprintText} from '../PlotMap/model';

import {FieldGuide} from './Styles';

const CHAPTERS = [
  ['work', 'Work & food'],
  ['space', 'Land & storage'],
  ['citizens', 'Citizens'],
  ['battle', 'Final battle'],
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
  const immigration = catalog?.immigration_per_member ?? 20;
  const mealRecipe = catalog?.recipes.bread ?? {inputs: {wheat: 4}, seconds: 180, facility: null};
  const meals = citizens * dailyFood;
  const recipeSeconds = mealRecipe.seconds;
  const storageCapacity = storage === 'personal' ? 100 : 1000;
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
            Gather, feed, build and trade. Elect a leader. Bring everything you have learned to one final battle.
          </p>
          <a className="hero-link" href="#guide-start">
            Start with four simple moves <ArrowDown aria-hidden size={16} />
          </a>
        </div>
        <div className="hero-art">
          <img alt="Illustrated island country with houses, trees, a watchtower and wheat fields" src={countryCover} />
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
            <p>Open Production. Choose an owned plot, a resource and a few hours of work.</p>
          </li>
          <li>
            <span className="step-number">03</span>
            <ItemIcon item="bread" size={30} />
            <h3>Keep meals coming</h3>
            <p>Craft wheat into bread or fish into smoked fish. Deliver meals to country stores.</p>
          </li>
          <li>
            <span className="step-number">04</span>
            <ItemIcon item="farm" size={32} />
            <h3>Build, then collect</h3>
            <p>Place a production building on the map. Return to collect what it makes.</p>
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
              alt="A farm and grain silo with wheat and bread"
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
            <Detail title="Tools, queues and production">
              <ul>
                <li>
                  An axe doubles timber gathering. A pickaxe doubles stone, iron ore and coal gathering. Keep the tool
                  in your pack; stored or listed tools do not help.
                </li>
                <li>
                  Reorder work that has not started. Cancel your own work to return unused ingredients to their source.
                  The work behind it moves up, as it does when a building is finished early for TNB.
                </li>
                <li>
                  Finishing a building at once costs 1 TNB for each minute until it would be done on its own, so a
                  building that still waits in your queue pays for that wait too. Moved ahead of the waiting work it
                  costs less. The price is broken down, and you choose the wallet or treasury that pays, before anything
                  is charged.
                </li>
                <li>
                  Buildings fill a local store and pause when full. Collecting moves only what fits into country
                  storage; the rest stays in the building.
                </li>
                <li>
                  Upgrades increase production and storage where applicable. Only building construction and upgrades can
                  be sped up with TNB.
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
              Or {fishRecipe.inputs.fish ?? 4} fish → 1 smoked fish in {duration(fishRecipe.seconds)}. No workshop
              needed.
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
              <p>{dailyFood} meals per citizen each day, consumed hourly from country stores.</p>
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
            <Detail title="Placement, deposits and expansion">
              <ul>
                <li>
                  Every plot has 16 × 16 tiles. Footprints must fit and cannot overlap buildings, weapons or
                  reservations.
                </li>
                <li>
                  Production uses a matching deposit under or immediately beside the footprint. Richness stays hidden
                  until construction finishes.
                </li>
                <li>
                  Iron, coal, stone and oil are finite. Upgrading mines extracts faster; it does not add resources.
                  Timber, wheat, hide and fish regrow.
                </li>
                <li>
                  Docks and war galleys need sea. Houses need land and cannot cover mineral veins. Finished houses are
                  permanent; other buildings cannot move and leader demolition gives no refund.
                </li>
                <li>
                  Claim adjacent land or sea when you need resources, space or weapon range. Claims cost country TNB,
                  materials and time. Land is never captured.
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
                Country stores
              </button>
            </div>
            <div aria-live="polite" className="storage-example">
              <div className="storage-title">
                <ItemIcon item={storage === 'personal' ? 'inventory' : 'warehouse'} size={40} />
                <div>
                  <strong>{storage === 'personal' ? 'Your pack' : 'Country warehouse'}</strong>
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
            <div className="silo-note">
              <ItemIcon item="silo" size={40} />
              <p>
                <strong>Food has its own space.</strong> Wheat, fish and prepared meals share the country silo. Only
                bread and smoked fish feed citizens.
              </p>
            </div>
            <Detail title="Capacity, overflow and shared trust">
              <ul>
                <li>
                  Your pack holds 100 items. Countries begin with 1,000 material spaces and at least 500 food spaces;
                  you can start without building storage.
                </li>
                <li>
                  Each finished warehouse or silo level adds 500 spaces. Before demolishing storage, free enough room
                  for all available and committed goods.
                </li>
                <li>
                  Hand gathering and crafting never wait for room. What a full warehouse or silo cannot take goes to the
                  worker’s own pack, and only what fits in neither is lost. The forms warn before you queue, and the
                  activity log says what was moved or lost. Transfers and purchases require space first.
                </li>
                <li>
                  Personal trades use your pack and wallet. Country trades use shared stores and treasury. Any citizen
                  can trade country goods or withdraw country goods and TNB; every action is recorded.
                </li>
                <li>
                  Only you cancel your personal listings. Any citizen can cancel country goods listings. The leader
                  manages country weapon listings.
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
                Every country starts with a house for each citizen. A new citizen is accepted only while a house stands
                free, so build one first. More citizens also need more meals.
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
                A country of 5 costs <strong>{5 * immigration} TNB</strong> to join. Choose the joining player,
                consenting inviter or treasury to pay.
              </p>
            </article>
          </div>
        </div>
        <div className="two-column compact-details">
          <Detail title="Leader powers and election rules">
            <ul>
              <li>
                The organizer assigns starting citizens to real countries for free. Starting countries have a house and
                three days of meals for each of those citizens.
              </li>
              <li>
                Later elections follow the tournament schedule. Only current citizens’ votes for current citizens count
                at close.
              </li>
              <li>
                Ties choose randomly among tied candidates. With no votes, a current citizen is selected at random.
              </li>
              <li>
                Leaders invite and remove citizens, demolish buildings, and deploy, aim and trade weapons. No removals
                during voting; a leader waits for a successor before moving.
              </li>
            </ul>
          </Detail>
          <Detail title="Joining, moving and leaving">
            <ul>
              <li>
                Apply to another country while staying in yours, or accept an invitation. Only one membership request
                can be pending.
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
                Your wallet, pack and personal listings stay yours. Buildings, weapons, stored production and country
                listings stay with the old country.
              </li>
            </ul>
          </Detail>
        </div>
      </section>
      <section className="guide-chapter" id="guide-battle">
        <ChapterHeading number="04" title="One battle. Every decision counts.">
          Make weapons together. Let the leader decide where they stand and whom they target.
        </ChapterHeading>
        <div className="battle-board">
          <div className="battle-intro">
            <span className="eyebrow light">
              <Swords aria-hidden size={14} /> The final reckoning
            </span>
            <h3>
              Build. Deploy.
              <br />
              <em>Choose your target.</em>
            </h3>
            <p>
              All attacks resolve together when the tournament ends. Prepared attacks resolve automatically; you do not
              need to be online.
            </p>
            <img
              alt="A catapult and defensive stone walls prepared for battle"
              className="battle-art"
              loading="lazy"
              src={battleArt}
            />
            <div className="battle-path">
              <span>
                <ItemIcon item="scorpion" size={38} />
                Citizens craft
              </span>
              <ArrowRight aria-hidden size={17} />
              <span>
                <Crown aria-hidden size={27} />
                Leader deploys & aims
              </span>
            </div>
          </div>
          <div className="battle-example">
            <span className="eyebrow">An illustrative battle</span>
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
                <strong>+30</strong>final score
              </span>
            </div>
            <p>Higher net damage earns a higher rank. Equal scores share a rank.</p>
          </div>
        </div>
        <div className="battle-checklist">
          <span>
            <Check aria-hidden size={17} />
            Weapon finished
          </span>
          <span>
            <Check aria-hidden size={17} />
            Deployed on free tiles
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
        <Detail title="Weapons, range and settlement">
          <ul>
            <li>
              Weapons wait in the armory after crafting. Only the leader places and aims them. Unplaced or listed
              weapons do not fight.
            </li>
            <li>
              Range counts whole plots across land and sea, including diagonals. Only war galleys stand on sea. Targets
              remain private until the battle.
            </li>
            <li>
              Battering rams and scorpions need no workshop. Advanced weapons need one; fire throwers, bombards and war
              galleys also use oil.
            </li>
            <li>
              Defense reduces incoming damage proportionally across attackers. Rank measures effective damage dealt
              minus effective damage received.
            </li>
            <li>
              Remaining treasury is split among current citizens regardless of rank. Unfilled buy orders are refunded to
              their source before that split.
            </li>
            <li>
              Land, opening-market purchases, immigration and speed-ups fund shared computer-game win rewards.
              Tournament goods expire at the end.
            </li>
          </ul>
        </Detail>
      </section>
      <section className="guide-chapter reference-shelf" id="guide-reference">
        <ChapterHeading number="05" title="The reference shelf.">
          Look up a recipe or compare weapons when you need the details.
        </ChapterHeading>
        <Detail title={`Recipes${catalog ? ` · ${Object.keys(catalog.recipes).length} things to make` : ''}`}>
          {catalog ? (
            <div aria-label="Recipe reference" className="table-scroll" role="region" tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    <th>Make</th>
                    <th>Ingredients</th>
                    <th>Time</th>
                    <th>Facility</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(catalog.recipes).map(([item, recipe]) => (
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
                      <td>{recipe.facility ? label(recipe.facility) : 'None'}</td>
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
                        </td>
                        <td>{unit.damage}</td>
                        <td>{unit.range} plots</td>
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
                    <span>{defense} defense</span>
                    <span>{footprintText(footprintSize(catalog, item))}</span>
                  </div>
                ))}
              </div>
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
