import {Tribe, TribesState} from 'types/tribes';

import {isFacility, label, ownedPlots} from '../common';

import {facilityGoods, facilityOrder, facilityStatus, hasTool, underway, upgradeStatus} from './rules';
import {a, list} from './words';

// How far a step of the opening is: finished, being worked on, the one to do now, or one for later
export type StepStage = 'done' | 'later' | 'now' | 'rising';

export interface Step {
  // What the button of the step says, and what it opens: a facility's form or a recipe in Production (`item`), or
  // another section
  action: {item?: string; section?: string; text: string};
  // What to do, said as an instruction
  headline: string;
  icon: string;
  id: string;
  stage: StepStage;
  // What the step is called in the row of steps
  title: string;
  why: string;
}

// What the two facilities of the game give a tribe, in words written for them. The words hold for the goods named
// beside them: a tournament whose rules give a facility other recipes describes it by what it makes instead.
const FACILITIES: Record<string, {gains: string[]; goods: string[]; reason: string}> = {
  furnace: {
    gains: ['Smelts iron ore and coal into iron ingots.', 'Every tool, soldier and siege weapon is made of ingots.'],
    goods: ['iron_ingot'],
    reason:
      'It smelts iron ore and coal into iron ingots. Every tool, soldier and siege weapon is made of ingots, so little else can be made without it.',
  },
  workshop: {
    gains: [
      'Makes the axe and pickaxe: +5 an hour for every member who gathers.',
      'Makes infantry, catapults and trebuchets, the weapons of the final battle.',
    ],
    goods: ['pickaxe', 'axe', 'infantry', 'catapult', 'trebuchet'],
    reason:
      'It turns ingots into the axe and pickaxe that speed up gathering, and into every soldier and siege weapon.',
  },
};

const TOOLS = ['axe', 'pickaxe'];

// Where a step stands before the steps are told apart into the one to do now and the ones for later
type Progress = 'done' | 'open' | 'rising';

const progressOf = (done: boolean, coming: boolean): Progress => {
  if (done) return 'done';
  return coming ? 'rising' : 'open';
};

const lower = (item: string) => label(item).toLowerCase();

// What a facility costs, in words: "30 stone and 15 timber"
export const costOf = (catalog: TribesState['catalog'], item: string) =>
  list(
    Object.entries(catalog.recipes[item]?.inputs ?? {}).map(([input, amount]) => `${amount} ${lower(input)}`),
    'and',
  );

const described = (catalog: TribesState['catalog'], item: string) => {
  const goods = facilityGoods(catalog, item);
  const known = FACILITIES[item];
  const matches = !!known && known.goods.length === goods.length && known.goods.every((good) => goods.includes(good));
  return {goods, known: matches ? known : undefined};
};

// What a tribe gains from a facility, one gain a line
export const facilityGains = (catalog: TribesState['catalog'], item: string) => {
  const {goods, known} = described(catalog, item);
  if (known) return known.gains;
  return goods.length ? [`Lets every member make ${list(goods.map(lower), 'and')}.`] : [];
};

// Why a facility is worth its materials, in a sentence or two
export const facilityReason = (catalog: TribesState['catalog'], item: string) => {
  const {goods, known} = described(catalog, item);
  if (known) return known.reason;
  return goods.length ? `It lets every member make ${list(goods.map(lower), 'and')}.` : '';
};

// The opening of a tournament, as the steps a tribe does well to take in order. A new tribe has land, hands and
// nothing else, and the game does not say which of the many things it can make comes first. Each step is read from
// the state, so the list keeps up with whatever the tribe has done, in any order.
export const buildOrder = (state: TribesState, tribe: Tribe | undefined): Step[] => {
  if (!tribe) return [];
  const {catalog} = state;
  const owned = ownedPlots(state, tribe);
  const steps: (Omit<Step, 'stage'> & {progress: Progress})[] = [];

  facilityOrder(catalog)
    .filter((item) => catalog.recipes[item])
    .forEach((item, index) => {
      const {state: stage} = facilityStatus(state, tribe, item);
      steps.push({
        action: {item, text: `Build the ${lower(item)}`},
        headline: index ? `Next, build the ${lower(item)}.` : `Build the ${lower(item)} first.`,
        icon: item,
        id: item,
        progress: progressOf(stage === 'built', stage === 'rising'),
        title: label(item),
        why: `${facilityReason(catalog, item)} It costs ${costOf(catalog, item)}.`.trim(),
      });
    });

  const tools = TOOLS.filter((tool) => catalog.recipes[tool]);
  const missing = tools.filter((tool) => !hasTool(state, tribe, tool));
  if (tools.length) {
    const coming = missing.every((tool) => underway(state, tribe, tool));
    steps.push({
      action: {item: missing[0] ?? tools[0], text: 'See the recipe'},
      headline: `Make ${list(
        (missing.length ? missing : tools).map((tool) => a(lower(tool))),
        'and',
      )} for the warehouse.`,
      icon: missing[0] ?? tools[0],
      id: 'tools',
      progress: progressOf(!missing.length, coming),
      title: list(tools.map(label), 'and').replace(/ and (\w)/, (_, char: string) => ` and ${char.toLowerCase()}`),
      why: 'One of each in the warehouse adds +5 an hour for every member who gathers with it.',
    });
  }

  const upgrades = Object.keys(catalog.buildings).filter((item) => !isFacility(catalog, item) && catalog.recipes[item]);
  if (upgrades.length) {
    const stages = owned.map((plot) => upgradeStatus(state, tribe, plot)?.state);
    steps.push({
      action: {section: 'world', text: 'Open the map'},
      headline: 'Upgrade the land you gather on most.',
      icon: upgrades[0],
      id: 'upgrade',
      progress: progressOf(stages.includes('built'), stages.includes('rising')),
      title: 'A land upgrade',
      why: `${a(list(upgrades.map(lower), 'or')).replace(/^a/, 'A')} adds +10 an hour on its plot for every member. Choose one of your plots on the map to add it.`,
    });
  }

  const forces = [...Object.keys(catalog.units), ...Object.keys(catalog.defenses)].filter(
    (item) => catalog.recipes[item],
  );
  if (forces.length) {
    const standing = state.units.some((unit) => unit.tribe_id === tribe.id);
    const coming = forces.some((item) => underway(state, tribe, item));
    steps.push({
      action: {item: forces[0], text: 'See the recipes'},
      headline: 'Raise an army and defenses for the final battle.',
      icon: forces[0],
      id: 'army',
      progress: progressOf(standing, coming),
      title: 'An army',
      why: 'Only the soldiers, siege weapons and defenses standing at the cutoff count. Everything before this step is how a tribe gets them faster.',
    });
  }

  const current = steps.findIndex((step) => step.progress === 'open');
  return steps.map(({progress, ...step}, index) => {
    let stage: StepStage = progress === 'open' ? 'later' : progress;
    if (index === current) stage = 'now';
    return {...step, stage};
  });
};
