import {ArrowRight, BookOpen, ChevronDown, Clock, ListOrdered} from 'lucide-react';

import battleArt from 'assets/tribes-guide/battle.webp';
import cooperationArt from 'assets/tribes-guide/cooperation.webp';
import economyArt from 'assets/tribes-guide/economy.webp';
import landArt from 'assets/tribes-guide/land.webp';
import tribeArt from 'assets/tribes-guide/tribe.webp';
import workerArt from 'assets/tribes-guide/worker.webp';
import {TribesState} from 'types/tribes';
import {captureGameplayEvent} from 'utils/gameplayAnalytics';

import ItemIcon from '../art/ItemIcon';
import {duration, kindName, label} from '../common';

import * as S from './Styles';

const CHAPTERS: {art: string; category: string; summary: string; text: string[]; title: string}[] = [
  {
    art: tribeArt,
    category: 'Your people',
    summary: 'Start with a team. Build something together. Every member has an equal hand in your tribe’s economy.',
    text: [
      'The organizer enrolls players and assigns tribes before each tournament starts. You can join multiple tournaments, with one tribe in each. Every member has equal economic permissions within their tribe.',
    ],
    title: 'Meet your tribe.',
  },
  {
    art: workerArt,
    category: 'Gather & build',
    summary:
      'Queue up to 24 hours of work. Turn raw resources into the tools, buildings, and supplies your tribe needs.',
    text: [
      'You do one thing at a time and can queue up to 24 hours of gathering, crafting, construction, or settlement, which carries on while you are away. Gather from owned land, refine materials, and make tools to gather faster. A tribe has two facilities, a furnace and a workshop: one of each serves every member wherever it stands, so a tribe builds each only once. A tool in the warehouse works for every member too. Completed work is kept when you cancel a job. Everyone in your tribe can see your current job and full ordered queue, including quantities and estimated finish times.',
      'Build the furnace first, then the workshop. The furnace smelts iron ore and coal into iron ingots, and everything the workshop makes (the axe and pickaxe, soldiers and siege weapons) is made of ingots. Both are built from timber and stone: gather them on a forest and a quarry, or buy them on the marketplace. Production shows what each costs and what your tribe still lacks.',
    ],
    title: 'Your work carries on.',
  },
  {
    art: economyArt,
    category: 'Trade & treasury',
    summary:
      'Settle land and trade with app TNB. Your treasury is shared: every member can spend or withdraw its coins.',
    text: [
      "TNB is the app’s virtual play currency, taken from your thenewboston wallet. Deposit coins in your tribe's treasury to settle land, or trade from your wallet or the treasury. Every member can spend or withdraw what is in the treasury. Organizer grants and playtest payments, if offered, are separate from the game’s economy.",
      'Opening market stock is finite. Player sell orders reserve goods and buy orders reserve TNB. Cancel an unfilled order to return its escrow. Market purchases share one allowance per resource across your entire tribe, including personal wallets and the treasury. Allowances refill gradually and accumulate up to a cap. Buy orders use allowance when filled, not when posted. Check the market for your tribe’s current limits.',
    ],
    title: 'A shared economy.',
  },
  {
    art: landArt,
    category: 'Explore & expand',
    summary: 'Grow your territory, uncover resources, and upgrade the land that powers your next move.',
    text: [
      'Each tribe starts with a comparable set of shared plots covering essential resources. Every teammate can build or gather on any plot the tribe owns. Settle plots next to your owned territory, including diagonals: reserve TNB from the treasury and lumber, stone and bread from the warehouse, then complete a timed settlement job in your worker queue. Only one unfinished claim is allowed per tribe. Reserved land is not owned or usable and cannot support further expansion until settlement finishes. Cancel the job to release the plot and refund all reserved costs. Different plots supply timber, iron ore, coal, wheat, hides, or stone. Most plots can take one land upgrade (a lumber camp, mine, farm, or quarry building) that adds +10 an hour to gathering on that plot. Weapons must be placed on owned land; range uses the greatest horizontal or vertical tile distance.',
    ],
    title: 'Land creates opportunity.',
  },
  {
    art: cooperationArt,
    category: 'Better together',
    summary: 'Share supplies, organize work, and plan in private. A coordinated tribe can make every resource count.',
    text: [
      'Goods you gather and craft go into your pack, which only you can use, or into the warehouse, which every member can use. Move them between the two in Inventory, hand them to a teammate, or send them to another tribe.',
      'Say what the tribe needs and agree on who does what in the private tribe chat on the Overview. The activity record, also on the Overview, shows every move a member makes. Other tribes can exchange letters with your whole team. Type @ and a name to tag a teammate, or in a letter a member of either tribe: they get a notification that opens the message. Anyone in a conversation can react to a message, and its author can edit or delete it until the tournament ends: an edit is marked, and a deleted message leaves an empty entry behind. Alliances and promises are informal. Military production and placement are public; attack targets remain secret to your tribe.',
    ],
    title: 'Cooperation is your advantage.',
  },
  {
    art: battleArt,
    category: 'The final moment',
    summary:
      'Prepare your defenses. Choose your targets. At the cutoff, every ready unit with a valid target strikes at once.',
    text: [
      "Only a unit's controller can set its target. Choose an enemy with land in range; unassigned units do not attack. At the cutoff all economic actions stop and every completed unit with a valid target attacks simultaneously. Defenses absorb incoming damage proportionally. Net effective damage decides the winner, with shared ranks for ties.",
    ],
    title: 'One simultaneous battle.',
  },
];

// The order worth building in, for a player who has not seen a tournament yet
const OPENING: [string, string, string][] = [
  [
    'furnace',
    'The furnace',
    'It smelts iron ore and coal into iron ingots. Every tool, soldier and siege weapon is made of ingots. It costs stone and timber.',
  ],
  [
    'workshop',
    'The workshop',
    'It turns ingots into tools, soldiers and siege weapons. Until a furnace stands it has nothing to work with.',
  ],
  [
    'pickaxe',
    'An axe and a pickaxe',
    'One of each in the warehouse adds +5 an hour for every member who gathers with it.',
  ],
  [
    'lumber_camp',
    'Land upgrades',
    'A lumber camp, mine, farm or quarry adds +10 an hour on its plot. Start with the plots you gather on most.',
  ],
  [
    'infantry',
    'An army and defenses',
    'Only what stands at the cutoff counts in the final battle. Everything before this is how a tribe gets it faster.',
  ],
];

const Guide = ({catalog}: {catalog?: TribesState['catalog']}) => (
  <S.Stack>
    <S.Card $dark>
      <S.Intro>
        <S.Eyebrow $light>
          <BookOpen size={14} /> How to play
        </S.Eyebrow>
        <h2>Your tribe. Your world. One battle.</h2>
        <S.Muted $dark style={{marginBottom: 0}}>
          Build an economy with your assigned tribe using app TNB, and decide in secret who your weapons will strike
          when the tournament ends.
        </S.Muted>
      </S.Intro>
    </S.Card>
    <S.Card>
      <S.Eyebrow>
        <ListOrdered size={14} /> Where to start
      </S.Eyebrow>
      <h2>What to build first</h2>
      <S.Muted>
        A new tribe shares a balanced set of starting plots, with the resources needed to get going. This order gets it
        to an army fastest, and Production marks how far your own tribe has come.
      </S.Muted>
      <S.Opening>
        {OPENING.map(([icon, title, text], index) => (
          <li key={title}>
            <span>{index + 1}</span>
            <ItemIcon item={icon} size={34} />
            <div>
              <strong>{title}</strong>
              {text}
            </div>
          </li>
        ))}
      </S.Opening>
    </S.Card>
    <S.ChapterGrid aria-label="The six foundations of Tribes">
      {CHAPTERS.map((chapter, index) => (
        <S.Chapter aria-labelledby={`tribes-chapter-${index}`} key={chapter.title}>
          <S.ChapterArt>
            <img
              alt=""
              decoding="async"
              height={640}
              loading={index < 3 ? 'eager' : 'lazy'}
              src={chapter.art}
              width={960}
            />
            <S.ChapterNumber aria-hidden="true">{String(index + 1).padStart(2, '0')}</S.ChapterNumber>
          </S.ChapterArt>
          <S.ChapterBody>
            <S.ChapterCategory>{chapter.category}</S.ChapterCategory>
            <h3 id={`tribes-chapter-${index}`}>{chapter.title}</h3>
            <S.ChapterSummary>{chapter.summary}</S.ChapterSummary>
            <S.ChapterRules
              onToggle={(event) =>
                captureGameplayEvent(event.currentTarget.open ? 'game_help_opened' : 'game_help_closed', 'tribes', {
                  help_topic: 'rules',
                })
              }
            >
              <summary>
                <span>
                  Read the rules<span className="sr-only">: {chapter.title}</span>
                </span>
                <ChevronDown aria-hidden="true" size={16} />
              </summary>
              <div>
                {chapter.text.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </S.ChapterRules>
          </S.ChapterBody>
        </S.Chapter>
      ))}
    </S.ChapterGrid>
    <S.Banner $tone="gold">
      <ItemIcon item="tnb" size={36} />
      <div>
        <strong style={{display: 'block', fontSize: 15, marginBottom: 2}}>
          Resources reset. Reputation does not. The next story awaits.
        </strong>
        Each tournament has its own land, goods, buildings, and military units. You may play in several at once. App TNB
        balances persist. Unspent treasury is divided equally among the locked roster, with leftover whole coins
        assigned by member ID. Unfilled buy orders return their escrow. Spent coins are not refunded. Rankings, battle
        reports, and your contributions remain in history.
      </div>
    </S.Banner>
    {catalog?.balance && (
      <S.Card>
        <S.Eyebrow>This tournament’s balance</S.Eyebrow>
        <h2>Starting land and expansion</h2>
        <S.Muted>
          Each tribe starts with {catalog.balance.starting_territory.map(label).join(', ')}. These plots are shared by
          everyone in the tribe.
        </S.Muted>
        <S.Muted>
          Each additional plot takes {duration(catalog.balance.settlement_seconds)} of worker time and costs{' '}
          {Object.entries(catalog.balance.land_costs)
            .map(([item, amount]) => `${amount} ${item === 'tnb' ? 'TNB' : label(item).toLowerCase()}`)
            .join(', ')}
          . Only one unfinished claim is allowed per tribe.
        </S.Muted>
      </S.Card>
    )}
    {catalog && (
      <>
        <S.Card>
          <S.Eyebrow>The codex</S.Eyebrow>
          <h2>Land and what it yields</h2>
          <S.Muted>
            You gather about {catalog.gather_rate} an hour, more with experience, the right tool and an upgrade on the
            plot. Up to {catalog.gather_capacity} players can gather on a plot at once.
          </S.Muted>
          <S.Cards $min={210}>
            {Object.entries(catalog.land).map(([terrain, land]) => (
              <S.Land key={terrain}>
                <ItemIcon item={terrain} size={40} />
                <div>
                  <strong>{label(terrain)}</strong>
                  <small>
                    Yields {label(land.resource).toLowerCase()} · {catalog.balance?.land_costs.tnb ?? land.price} TNB +
                    materials to settle
                  </small>
                </div>
                <ItemIcon item={land.resource} size={30} />
              </S.Land>
            ))}
          </S.Cards>
        </S.Card>
        <S.Card>
          <S.Eyebrow>The codex</S.Eyebrow>
          <h2>Everything you can make</h2>
          <S.TableScroll>
            <S.Table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Recipe</th>
                  <th>Time</th>
                  <th>Needs</th>
                  <th>In battle</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(catalog.recipes).map(([item, recipe]) => (
                  <tr key={item}>
                    <td>
                      <S.RowMain>
                        <ItemIcon item={item} size={32} />
                        <div>
                          <strong style={{whiteSpace: 'nowrap'}}>{label(item)}</strong>
                          <small style={{color: '#8d978f', fontSize: 11.5}}>{kindName(catalog, item)}</small>
                        </div>
                      </S.RowMain>
                    </td>
                    <td>
                      <S.Chain>
                        {Object.entries(recipe.inputs).map(([input, quantity]) => (
                          <S.Chip key={input}>
                            <ItemIcon item={input} size={20} />
                            {quantity} {label(input)}
                          </S.Chip>
                        ))}
                        <ArrowRight size={14} />
                      </S.Chain>
                    </td>
                    <td style={{whiteSpace: 'nowrap'}}>
                      <Clock size={12} style={{verticalAlign: '-1px'}} /> {duration(recipe.seconds)}
                    </td>
                    <td>{recipe.facility ? label(recipe.facility) : '—'}</td>
                    <td style={{whiteSpace: 'nowrap'}}>
                      {catalog.units[item] &&
                        `${catalog.units[item].damage} damage · range ${catalog.units[item].range}`}
                      {catalog.defenses[item] && `Absorbs ${catalog.defenses[item]}`}
                      {!catalog.units[item] && !catalog.defenses[item] && '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </S.Table>
          </S.TableScroll>
        </S.Card>
      </>
    )}
  </S.Stack>
);

export default Guide;
