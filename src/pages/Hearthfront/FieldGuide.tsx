import {useEffect, useId, useRef} from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Castle,
  Check,
  Clock3,
  Crown,
  Droplets,
  Flag,
  Flame,
  FlaskConical,
  Footprints,
  Heart,
  Layers3,
  Leaf,
  Shield,
  ShieldCheck,
  Sparkles,
  Swords,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react';

import type {Me} from './api';
import {CharacterArt} from './Art';
import ClaimFortCTA from './ClaimFortCTA';
import {CoinIcon as Coins} from './CoinIcon';
import {MAX_LEVEL} from './levelProgress';

import './field-guide.css';

const chapters = [
  {
    id: 'start',
    label: 'Quick start',
    detail: 'Your first defense',
    icon: Castle,
  },
  {
    id: 'round',
    label: 'Plan a round',
    detail: 'Energy, cards & orders',
    icon: Clock3,
  },
  {
    id: 'combat',
    label: 'Combat & items',
    detail: 'How damage resolves',
    icon: Swords,
  },
  {
    id: 'survival',
    label: 'Your collection',
    detail: 'Characters stay yours',
    icon: ShieldCheck,
  },
  {
    id: 'leveling',
    label: 'Leveling',
    detail: 'XP, thresholds & bonuses',
    icon: TrendingUp,
  },
  {
    id: 'editions',
    label: 'Chapters & crests',
    detail: 'Earn access to editions',
    icon: Crown,
  },
  {
    id: 'economy',
    label: 'Coins & cards',
    detail: 'Packs, trading & ownership',
    icon: Coins,
  },
] as const;
const levels = [
  {
    level: 1,
    xp: 0,
    next: 'Starting point',
    bonus: 'Base card stats',
    health: '+0',
    attack: '+0',
  },
  {
    level: 2,
    xp: 3,
    next: '+3 XP from level 1',
    bonus: '+1 maximum health',
    health: '+1',
    attack: '+0',
  },
  {
    level: 3,
    xp: 8,
    next: '+5 XP from level 2',
    bonus: 'No additional stat bonus',
    health: '+1',
    attack: '+0',
  },
  {
    level: 4,
    xp: 15,
    next: '+7 XP from level 3',
    bonus: '+1 more maximum health',
    health: '+2',
    attack: '+0',
  },
  {
    level: 5,
    xp: 24,
    next: '+9 XP from level 4',
    bonus: '+1 Attack',
    health: '+2',
    attack: '+1',
  },
  {
    level: 6,
    xp: 35,
    next: '+11 XP from level 5',
    bonus: '+1 more maximum health',
    health: '+3',
    attack: '+1',
  },
  {
    level: 7,
    xp: 48,
    next: '+13 XP from level 6',
    bonus: '+1 more Attack',
    health: '+3',
    attack: '+2',
  },
  {
    level: 8,
    xp: 63,
    next: '+15 XP from level 7',
    bonus: '+1 more maximum health',
    health: '+4',
    attack: '+2',
  },
  {
    level: 9,
    xp: 80,
    next: '+17 XP from level 8',
    bonus: '+1 more maximum health',
    health: '+5',
    attack: '+2',
  },
  {
    level: 10,
    xp: 99,
    next: '+19 XP from level 9',
    bonus: '+1 more Attack · maximum level',
    health: '+5',
    attack: '+3',
  },
];

export default function FieldGuide({
  onClose,
  settings,
  onClaimFort,
  onPractice,
  chapterId = 'start',
  onChapterChange,
}: {
  onClose: () => void;
  settings: Me['settings'];
  onClaimFort?: () => void;
  onPractice?: () => void;
  chapterId?: string;
  onChapterChange: (id: string) => void;
}) {
  const chapter = Math.max(
    0,
    chapters.findIndex((entry) => entry.id === chapterId),
  );
  const content = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();
  const planSeconds = settings.plan_seconds ?? 180;
  const planDuration = planSeconds % 60 === 0 ? `${planSeconds / 60} min` : `${planSeconds} sec`;
  const current = chapters[chapter];

  useEffect(() => {
    heading.current?.focus({preventScroll: true});
  }, []);

  function showChapter(index: number, focus = false) {
    onChapterChange(chapters[index].id);
    window.scrollTo({top: 0});
    const button = buttons.current[index];
    if (focus) button?.focus({preventScroll: true});
    button?.scrollIntoView({block: 'nearest', inline: 'nearest'});
  }

  return (
    <article className="field-guide-page" aria-labelledby={`${id}-title`}>
      <header className="field-guide-header">
        <span className="field-guide-book">
          <BookOpen size={23} />
        </span>
        <div>
          <span className="field-guide-eyebrow">THE COMMANDER’S FIELD GUIDE</span>
          <h1 id={`${id}-title`} ref={heading} tabIndex={-1}>
            How to play Hearthfront
          </h1>
        </div>
        <button className="field-guide-close" type="button" onClick={onClose} aria-label="Back to game">
          <ArrowLeft size={18} /> <span>Back to game</span>
        </button>
      </header>
      <div className="field-guide-layout">
        <aside className="field-guide-sidebar">
          <div className="field-guide-contents-label">
            YOUR PLAYBOOK <span>{String(chapters.length).padStart(2, '0')} CHAPTERS</span>
          </div>
          <div className="field-guide-tabs" role="tablist" aria-label="Field guide chapters">
            {chapters.map((entry, index) => (
              <button
                key={entry.id}
                ref={(element) => {
                  buttons.current[index] = element;
                }}
                id={`${id}-tab-${entry.id}`}
                role="tab"
                type="button"
                aria-selected={chapter === index}
                aria-controls={`${id}-panel`}
                tabIndex={chapter === index ? 0 : -1}
                onClick={() => showChapter(index)}
                onKeyDown={(event) => {
                  let next: number | undefined;
                  if (['ArrowRight', 'ArrowDown'].includes(event.key)) next = (index + 1) % chapters.length;
                  if (['ArrowLeft', 'ArrowUp'].includes(event.key))
                    next = (index - 1 + chapters.length) % chapters.length;
                  if (event.key === 'Home') next = 0;
                  if (event.key === 'End') next = chapters.length - 1;
                  if (next !== undefined) {
                    event.preventDefault();
                    showChapter(next, true);
                  }
                }}
              >
                <entry.icon size={19} />
                <span>
                  <b>{entry.label}</b>
                  <small>{entry.detail}</small>
                </span>
                <i>{String(index + 1).padStart(2, '0')}</i>
              </button>
            ))}
          </div>
          <div className="field-guide-sidebar-note">
            <ShieldCheck size={22} />
            <strong>Your heroes have your back.</strong>
            <p>Every character stays yours and starts each battle at full health.</p>
          </div>
        </aside>
        <section
          ref={content}
          id={`${id}-panel`}
          className="field-guide-panel"
          role="tabpanel"
          aria-labelledby={`${id}-tab-${current.id}`}
          tabIndex={0}
        >
          <div className="field-guide-chapter-heading">
            <span className="field-guide-eyebrow">
              CHAPTER {String(chapter + 1).padStart(2, '0')} / {String(chapters.length).padStart(2, '0')}
            </span>
            <current.icon size={26} />
          </div>
          {current.id === 'start' && (
            <>
              <h3>Your first battle in four steps.</h3>
              <p className="field-guide-lead">
                Place characters in four lanes, choose their orders, and reduce the enemy fort from 25 health to zero.
              </p>
              <div className="field-guide-start-grid">
                <ol className="field-guide-steps">
                  <li>
                    <span>1</span>
                    <div>
                      <h4>Place a character</h4>
                      <p>
                        Select an affordable card in your hand, then any empty slot on your side. Its play cost comes
                        from this round’s energy.
                      </p>
                    </div>
                  </li>
                  <li>
                    <span>2</span>
                    <div>
                      <h4>Choose an order</h4>
                      <p>
                        Attack costs the energy shown on the card. Guard costs 1 and halves incoming damage, rounded up.
                        Rest is free and heals 1 before combat.
                      </p>
                    </div>
                  </li>
                  <li>
                    <span>3</span>
                    <div>
                      <h4>Engage to reveal both plans</h4>
                      <p>
                        Both sides choose in secret. You can change your plan before Engage. Cards with no order Rest;
                        unused energy does not carry over.
                      </p>
                    </div>
                  </li>
                  <li>
                    <span>4</span>
                    <div>
                      <h4>Break through a lane</h4>
                      <p>
                        Attacks hit the opposing character in the same lane, or the enemy fort if that lane is empty
                        after both plans reveal. Bring their fort to zero to win.
                      </p>
                    </div>
                  </li>
                </ol>
                <div
                  className="field-guide-mini-field"
                  aria-label="Four lanes connect two opposing forts. Each side can place one character per lane."
                >
                  <div className="field-guide-mini-fort">
                    <Castle size={27} />
                    <span>
                      Enemy fort<b>25 health</b>
                    </span>
                  </div>
                  <div className="field-guide-mini-lanes" aria-hidden="true">
                    {[0, 1, 2, 3].map((lane) => (
                      <div key={lane}>
                        <span>{lane === 1 ? <Shield size={18} /> : <span className="field-guide-empty-mark" />}</span>
                        <ArrowDown size={14} />
                        <span>
                          {lane === 0 || lane === 1 ? (
                            <Swords size={18} />
                          ) : (
                            <span className="field-guide-empty-mark" />
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="field-guide-mini-fort">
                    <Castle size={27} />
                    <span>
                      Your fort<b>25 health</b>
                    </span>
                  </div>
                  <p>One character per side, per lane.</p>
                </div>
              </div>
              <div className="field-guide-quick-actions">
                {onPractice && (
                  <button className="button primary" onClick={onPractice}>
                    <Swords size={17} /> Try guided practice
                  </button>
                )}
                {onClaimFort && (
                  <button className="button primary" onClick={onClaimFort}>
                    <Castle size={17} /> Claim your free starter deck
                  </button>
                )}
                <p>24 cards in one deck for every mode. Characters stay yours and start each battle at full health.</p>
              </div>
            </>
          )}
          {current.id === 'round' && (
            <>
              <h3>One hidden plan. A shared energy budget.</h3>
              <p className="field-guide-lead">
                Plan for up to {planDuration} each round. You can adjust your choices until you lock them in or the
                timer runs out.
              </p>
              <div className="field-guide-energy">
                <span>
                  <Zap size={21} />
                  <b>Energy = round number</b>
                </span>
                <strong>1 → 2 → 3 → … → 8</strong>
                <p>
                  The cap is 8. All placements, items, and paid orders use the same pool. Unspent energy does not carry
                  over.
                </p>
              </div>
              <ol className="field-guide-steps field-guide-wide-steps">
                <li>
                  <span>1</span>
                  <div>
                    <h4>Draw, then choose your lanes</h4>
                    <p>
                      Start with 4 cards in hand. Draw 1 more at the start of round 2 and every round after it. Unplayed
                      cards stay in hand; an empty deck simply stops drawing.
                    </p>
                  </div>
                </li>
                <li>
                  <span>2</span>
                  <div>
                    <h4>Place characters and attach items</h4>
                    <p>
                      Drag a character into an empty friendly lane, or select it and choose a lane. Pay its play cost.
                      Attach items to your characters by dragging or selecting them.
                    </p>
                  </div>
                </li>
                <li>
                  <span>3</span>
                  <div>
                    <h4>Give each character one order</h4>
                    <p>
                      Newly placed characters can act immediately. Attacking still costs extra energy. A character
                      without an order will Rest.
                    </p>
                  </div>
                </li>
              </ol>
              <div className="field-guide-order-grid">
                <article>
                  <Swords />
                  <h4>
                    Attack <span>Card’s attack cost</span>
                  </h4>
                  <p>Hit the character across your lane, or the fort if that lane is empty.</p>
                </article>
                <article>
                  <Shield />
                  <h4>
                    Guard <span>1 energy</span>
                  </h4>
                  <p>Do not attack. Halve incoming damage, rounding the damage up.</p>
                </article>
                <article>
                  <Heart />
                  <h4>
                    Rest <span>Free</span>
                  </h4>
                  <p>Do not attack. Recover 1 health before combat. Dale recovers 2.</p>
                </article>
                <article>
                  <Footprints />
                  <h4>
                    Retreat <span>Free</span>
                  </h4>
                  <p>Leave for the bench before attacks. The lane opens and this character cannot return this match.</p>
                </article>
              </div>
              <div className="field-guide-callout">
                <Clock3 size={20} />
                <p>
                  <strong>When time expires:</strong> your saved plan resolves. Any character with no assigned order
                  Rests. Closing the page does not pause a match.
                </p>
              </div>
            </>
          )}
          {current.id === 'combat' && (
            <>
              <h3>Watch the reveal. Understand the trade.</h3>
              <p className="field-guide-lead">
                Both plans reveal together. The replay shows attacks in sequence, but combat damage resolves
                simultaneously—even a lethally hit attacker still strikes.
              </p>
              <div className="field-guide-resolution">
                <span>
                  <BookOpen />
                  Reveal & retreat
                </span>
                <ArrowRight />
                <span>
                  <FlaskConical />
                  Items & Rest
                </span>
                <ArrowRight />
                <span>
                  <Swords />
                  All attacks
                </span>
                <ArrowRight />
                <span>
                  <Sparkles />
                  Cleanup
                </span>
              </div>
              <h4 className="field-guide-section-title">Three items. Three separate slots.</h4>
              <p>
                Each character can receive one healing item, one shield, and one boost per round. Every item costs 1
                energy and is consumed when used. Healing applies first, then shields, then boosts, then Rest, then
                simultaneous attacks.
              </p>
              <div className="field-guide-item-grid">
                <article>
                  <Heart />
                  <span>01 · HEAL</span>
                  <h4>Healing Potion</h4>
                  <b>Restore 3 health</b>
                  <p>
                    Restore health during this battle, up to the character’s maximum. The potion is consumed when
                    played.
                  </p>
                </article>
                <article>
                  <Shield />
                  <span>02 · SHIELD</span>
                  <h4>Ward</h4>
                  <b>Absorb 3 damage</b>
                  <p>Protection lasts this round. Guard reduces the hit before Ward absorbs it.</p>
                </article>
                <article>
                  <Flame />
                  <span>03 · BOOST</span>
                  <h4>Rage Brew</h4>
                  <b>+2 Attack</b>
                  <p>The extra Attack lasts this round only. It does not change your attack cost.</p>
                </article>
              </div>
              <div className="field-guide-example">
                <b>Guard + Ward, worked out</b>
                <span>
                  <strong>7</strong> incoming <ArrowRight size={15} />
                  <strong>4</strong> after Guard <ArrowRight size={15} />
                  <strong>1</strong> health lost
                </span>
                <p>Guard rounds 7 ÷ 2 up to 4. Ward then absorbs 3.</p>
              </div>
              <h4 className="field-guide-section-title">Element advantage adds 1 damage</h4>
              <div className="field-guide-elements">
                <span className="guide-water">
                  <Droplets />
                  Water
                </span>
                <ArrowRight />
                <span className="guide-fire">
                  <Flame />
                  Fire
                </span>
                <ArrowRight />
                <span className="guide-nature">
                  <Leaf />
                  Nature
                </span>
                <ArrowRight />
                <span className="guide-lightning">
                  <Zap />
                  Lightning
                </span>
                <ArrowRight />
                <span className="guide-water">
                  <Droplets />
                  Water
                </span>
              </div>
              <p className="field-guide-small">
                Each element beats the next. Add the +1 before Guard and Ward reduce the hit; the bonus can be fully
                blocked. It applies only when attacking a character of the weaker element. Forts have no element.
              </p>
              <div className="field-guide-callout">
                <Shield size={20} />
                <p>
                  <strong>A blocker takes the whole hit.</strong> Excess damage never spills into the fort, even when
                  that blocker falls. Characters cannot move between lanes.
                </p>
              </div>
              <p className="field-guide-small">
                Used items leave your collection and saved deck; refill your deck to 24 cards before the next match.
                Characters stay in your collection, even if they fall in battle.
              </p>
              <div className="field-guide-callout">
                <Flame size={20} />
                <p>
                  <strong>Siege damages both forts, even with every lane defended.</strong> To keep battles moving, both
                  forts take damage at the end of round 10: 1 damage, then 2 in round 11, then 3, and so on. Defenders,
                  Guard, and Ward cannot block siege damage. Watch for the countdown from round 8. If both forts reach
                  zero together, the match is a draw.
                </p>
              </div>
            </>
          )}
          {current.id === 'survival' && (
            <>
              <h3>Your characters are yours to keep.</h3>
              <p className="field-guide-lead">
                Try new strategies without risking your collection. Every character starts every battle at full health,
                win or lose.
              </p>
              <div className="field-guide-survival-grid">
                <article className="guide-protected">
                  <ShieldCheck />
                  <span>ALL CHARACTERS</span>
                  <h4>Always come back</h4>
                  <p>
                    At zero health, a character falls and is unavailable for the rest of that battle. It stays in your
                    collection and saved deck, ready at full health for the next battle.
                  </p>
                  <p>
                    Fallen characters keep their existing XP and level. Starter characters follow the same battle rules,
                    but cannot be traded.
                  </p>
                </article>
                <article className="guide-consumable">
                  <FlaskConical />
                  <span>SINGLE-USE ITEMS</span>
                  <h4>Use them when it counts</h4>
                  <p>A played item is consumed and leaves your collection and saved deck. Unused items stay yours.</p>
                  <p>
                    Empty deck slots are automatically refilled with protected starter characters. You can edit your
                    shared deck whenever you want a different lineup.
                  </p>
                </article>
              </div>
              <h4 className="field-guide-section-title">Staying alive still matters in battle</h4>
              <ol className="field-guide-steps">
                <li>
                  <Heart size={20} />
                  <div>
                    <h4>Recover before the next hit</h4>
                    <p>
                      Rest and Healing Potions restore health during battle. Keep a character standing to hold its lane
                      and act in later rounds.
                    </p>
                  </div>
                </li>
                <li>
                  <Footprints size={20} />
                  <div>
                    <h4>Retreat to protect earned experience</h4>
                    <p>
                      A retreated character survives on the bench and can still earn survival XP at match end. Its empty
                      lane will no longer protect the fort.
                    </p>
                  </div>
                </li>
                <li>
                  <Flag size={20} />
                  <div>
                    <h4>Concede when you are ready to move on</h4>
                    <p>
                      Conceding ends the match as a loss. Every character remains yours; items already played stay
                      consumed. A round whose timer has already expired resolves first.
                    </p>
                  </div>
                </li>
              </ol>
              <div className="field-guide-callout">
                <Heart size={20} />
                <p>
                  <strong>A fresh start every battle.</strong> Damage only lasts for the current battle. Your next
                  battle always begins at full health, with no healing fees.
                </p>
              </div>
            </>
          )}
          {current.id === 'leveling' && (
            <>
              <h3>Experience belongs to the survivor.</h3>
              <p className="field-guide-lead">
                Each physical character card has its own XP and level. Progress is awarded when the match ends, with
                small permanent bonuses up to level {MAX_LEVEL}.
              </p>
              <p>
                The segmented XP strip on a character card shows progress through its current level. Lit segments are
                earned XP; empty segments are the XP still needed. At level {MAX_LEVEL}, it reads MAX.
              </p>
              <div className="field-guide-xp-awards">
                <article>
                  <ShieldCheck />
                  <strong>
                    +1 <small>XP</small>
                  </strong>
                  <b>Deploy & survive</b>
                  <p>Stay alive on the board or retreat safely to the bench.</p>
                </article>
                <span>+</span>
                <article>
                  <Crown />
                  <strong>
                    +1 <small>XP</small>
                  </strong>
                  <b>Win the match</b>
                  <p>A surviving deployed character gets 2 XP total for a win.</p>
                </article>
              </div>
              <div className="field-guide-callout">
                <Check size={20} />
                <p>
                  <strong>Loss, draw, or concession:</strong> a previously deployed survivor earns 1 XP. A card left
                  unused in your hand or draw pile earns none. Kills, individual rounds, and being drawn do not grant
                  XP.
                </p>
              </div>
              <h4 className="field-guide-section-title">The complete level path</h4>
              <p>Thresholds use total lifetime XP. You do not spend or reset XP when a card levels up.</p>
              <div className="field-guide-level-table-wrap">
                <table className="field-guide-level-table">
                  <caption>Character levels and cumulative permanent bonuses</caption>
                  <thead>
                    <tr>
                      <th scope="col">Level</th>
                      <th scope="col">Total XP</th>
                      <th scope="col">Unlock</th>
                      <th scope="col">Total bonuses</th>
                    </tr>
                  </thead>
                  <tbody>
                    {levels.map((level) => (
                      <tr key={level.level} className={level.level === MAX_LEVEL ? 'guide-level-cap' : ''}>
                        <th scope="row">
                          <span>
                            {level.level === MAX_LEVEL ? <Crown size={14} /> : null}
                            {level.level}
                          </span>
                        </th>
                        <td>
                          <b>{level.xp} XP</b>
                          <small>{level.next}</small>
                        </td>
                        <td>{level.bonus}</td>
                        <td>
                          <span className="guide-health-bonus">
                            <Heart size={12} />
                            {level.health} HP
                          </span>
                          <span className="guide-attack-bonus">
                            <Swords size={12} />
                            {level.attack} ATK
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="field-guide-level-example">
                <div className="field-guide-example-portrait">
                  <CharacterArt name="Gary the Gnome" element="nature" />
                </div>
                <div>
                  <span className="field-guide-eyebrow">GARY, A LITTLE MORE EXPERIENCED</span>
                  <h4>Two survived wins unlock level 2.</h4>
                  <p>
                    Start at 0 XP. Win and survive: 2 XP. Do it again: 4 XP, passing the 3 XP threshold. Gary’s maximum
                    health becomes 4, while his Attack stays 2.
                  </p>
                </div>
              </div>
              <h4 className="field-guide-section-title">What a level-up does—and does not—change</h4>
              <ul className="field-guide-checklist">
                <li>
                  <Heart size={17} />
                  <p>
                    <strong>More maximum health for future battles.</strong> When a character gains +1 maximum health,
                    it starts its next battle with that extra health. A character that levels from 3 to 4 maximum health
                    begins the next match at 4 / 4.
                  </p>
                </li>
                <li>
                  <Zap size={17} />
                  <p>
                    <strong>Energy costs do not change.</strong> At level 10, the total bonus is +5 maximum health and
                    +3 Attack. Level 3 is a progress milestone with no new stat bonus; every level after 5 adds one.
                  </p>
                </li>
                <li>
                  <ShieldCheck size={17} />
                  <p>
                    <strong>A fallen character keeps its old progress, but earns no new XP.</strong> Surviving deployed
                    characters level normally. Items never gain XP.
                  </p>
                </li>
                <li>
                  <TrendingUp size={17} />
                  <p>
                    <strong>Level {MAX_LEVEL} is the cap.</strong> XP can keep accumulating, but there are no further
                    level bonuses. Rarity does not speed up leveling.
                  </p>
                </li>
                <li>
                  <Layers3 size={17} />
                  <p>
                    <strong>Progress stays with that exact card.</strong> Copies of the same character level separately.
                    XP, level, and battle record stay with a card when it is sold.
                  </p>
                </li>
              </ul>
            </>
          )}
          {current.id === 'editions' && (
            <>
              <h3>A new world, five victories away.</h3>
              <p className="field-guide-lead">
                An edition is a set of 32 cards. A chapter is its five-stage challenge. A crest unlocks your right to
                own that edition’s cards, wherever you acquire them.
              </p>
              <div className="field-guide-callout">
                <ShieldCheck size={22} />
                <p>
                  <strong>Old Boston is home.</strong> Every player begins with the Old Boston Crest and access to the
                  original edition. This crest is separate from the non-tradeable starter label on individual cards.
                </p>
              </div>
              <ul className="field-guide-checklist">
                <li>
                  <Swords size={19} />
                  <p>
                    <strong>Face five stages in order.</strong> Each opponent uses cards from its chapter’s edition.
                    Decks grow more challenging as you reach the final boss.
                  </p>
                </li>
                <li>
                  <Check size={19} />
                  <p>
                    <strong>Every victory is saved.</strong> Retry a loss without losing your earlier stage victories.
                    Completed stages can be replayed, and earned crests stay yours.
                  </p>
                </li>
                <li>
                  <Flame size={19} />
                  <p>
                    <strong>Defeat the boss.</strong> Each chapter’s stage-five boss has one special ability, explained
                    before the battle and shown on its stronghold: Oddwick’s Grand Finale, Starfall’s Orbital Barrier,
                    and the Nexus’s Neural Surge.
                  </p>
                </li>
                <li>
                  <Crown size={19} />
                  <p>
                    <strong>Win the crest.</strong> Beat stage five to unlock edition ownership and the next chapter.
                    Like every victory, chapter wins earn {settings.win_reward ?? 10} coins, never packs.
                  </p>
                </li>
                <li>
                  <Layers3 size={19} />
                  <p>
                    <strong>Browse before you earn.</strong> Explore all edition catalogs and marketplace cards. A
                    locked card explains which crest you need before you can buy it.
                  </p>
                </li>
                <li>
                  <Shield size={19} />
                  <p>
                    <strong>Prepare your deck.</strong> Normal battle rules apply in chapters: every character starts at
                    full health and stays yours after battle. Played items are consumed.
                  </p>
                </li>
              </ul>
              <h4 className="field-guide-section-title">Different worlds. More ways to play.</h4>
              <p>
                The Oddwick Parade, Visitors from Starfall, and The Neon Awakening introduce new companions without
                replacing your earlier collection. Mix cards from every edition you have unlocked in the same 24-card
                deck.
              </p>
            </>
          )}
          {current.id === 'economy' && (
            <>
              <h3>A collection you can make your own.</h3>
              <p className="field-guide-lead">
                Use coins to open packs and buy particular cards. Characters stay in your collection and start every
                battle at full health.
              </p>
              <div className="field-guide-economy-grid">
                <article>
                  <Layers3 />
                  <span>OPEN A PACK</span>
                  <h4>{settings.pack_size} random cards</h4>
                  <b>
                    <Coins size={16} />
                    {settings.pack_cost} coins
                  </b>
                  <p>
                    Choose an edition whose crest you own. All cards come from that edition’s 32-card set. Duplicates
                    can appear, and no rarity is guaranteed.
                  </p>
                </article>
                <article>
                  <Coins />
                  <span>THE MARKETPLACE</span>
                  <h4>Choose your next card</h4>
                  <b>{settings.marketplace_fee_percent}% sale fee</b>
                  <p>
                    Buy or list an individual card at a fixed price. Buyers must own its edition’s crest. The fee is
                    deducted from the seller’s proceeds and burned, rounded up to a whole coin.
                  </p>
                </article>
              </div>
              <div className="field-guide-callout">
                <Coins size={20} />
                <p>
                  <strong>Every victory earns {settings.win_reward ?? 10} coins.</strong> Losses, draws, and concessions
                  earn none. Coins also arrive through transfers or manual admin grants.
                </p>
              </div>
              <h4 className="field-guide-section-title">Know what you are buying</h4>
              <ul className="field-guide-checklist">
                <li>
                  <ShieldCheck size={17} />
                  <p>
                    <strong>Rarity and starter status are separate.</strong> All characters stay yours after battle,
                    whatever their rarity. Starter cards cannot be sold or traded.
                  </p>
                </li>
                <li>
                  <Heart size={17} />
                  <p>
                    <strong>Check stats, level, and battle record.</strong> You are buying that specific card and its
                    earned progress. Every character begins battle at full health.
                  </p>
                </li>
                <li>
                  <Swords size={17} />
                  <p>
                    <strong>Build around a plan.</strong> Mix affordable characters, reliable blockers, useful items,
                    and a few bigger threats. A high-rarity card still needs energy and a safe lane. Keith the
                    Inconvenient is an affordable blocker; Colin the Unlicensed hits hard but is fragile; Agnes the
                    Passive-Aggressive trades raw damage for staying power.
                  </p>
                </li>
                <li>
                  <BookOpen size={17} />
                  <p>
                    <strong>Read the stats, enjoy the nonsense.</strong> Funny names and flavor text describe a
                    character’s personality. They do not add hidden effects: Debbie cannot take your coins, and Nancy
                    cannot revive fallen cards. Special rules, such as Dale’s improved Rest, are stated on the card.
                  </p>
                </li>
              </ul>
            </>
          )}
          {current.id === 'economy' && onClaimFort && <ClaimFortCTA compact onClaimFort={onClaimFort} />}
        </section>
      </div>
      <footer className="field-guide-footer">
        <button
          type="button"
          className="field-guide-previous"
          disabled={chapter === 0}
          onClick={() => showChapter(chapter - 1, true)}
        >
          <ArrowLeft size={16} />
          Previous
        </button>
        <span>
          {chapter + 1} of {chapters.length}
        </span>
        {chapter < chapters.length - 1 ? (
          <button type="button" className="field-guide-next" onClick={() => showChapter(chapter + 1, true)}>
            {chapters[chapter + 1].label}
            <ArrowRight size={16} />
          </button>
        ) : (
          <button type="button" className="field-guide-next" onClick={onClaimFort || onClose}>
            {onClaimFort ? 'Claim your fort' : 'Back to the game'}
            <Castle size={16} />
          </button>
        )}
      </footer>
    </article>
  );
}
