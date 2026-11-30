import styled from 'styled-components';

import {easing, fadeUp, palette, shadows} from '../theme';

export * from '../Styles';

const CALLOUTS = {
  gold: {background: palette.goldWash, border: '#efdcae', color: palette.goldDeep},
  green: {background: '#eef5ea', border: '#d3e4cd', color: '#2a6248'},
  neutral: {background: palette.white, border: palette.line, color: palette.muted},
};

// How far along a building is: standing, on its way, or not there yet
type Stage = 'built' | 'none' | 'rising';

const STAGES: Record<Stage, {background: string; border: string; color: string}> = {
  built: {background: '#f2f8ef', border: '#cfe2cb', color: '#2a6248'},
  none: {background: '#faf7ee', border: palette.line, color: palette.faint},
  rising: {background: palette.goldWash, border: '#efdcae', color: palette.goldDeep},
};

// The steps of the opening: finished, being worked on, the one to do now, or one for later
type StepStage = 'done' | 'later' | 'now' | 'rising';

const STEPS: Record<StepStage, {background: string; border: string; color: string; mark: string}> = {
  done: {background: '#f2f8ef', border: '#cfe2cb', color: '#2a6248', mark: '#3f8a63'},
  later: {background: 'transparent', border: palette.line, color: palette.faint, mark: '#b9b3a2'},
  now: {background: palette.goldWash, border: palette.gold, color: palette.goldDeep, mark: palette.gold},
  rising: {background: palette.goldWash, border: '#efdcae', color: palette.goldDeep, mark: '#d2a857'},
};

// The column beside the forms. On a wide screen it follows the page; --pinned-top is set from its measured height.
export const Aside = styled.div`
  min-width: 0;

  @media (min-width: 1101px) {
    position: sticky;
    top: var(--pinned-top, 76px);
  }
`;

export const BuildNote = styled.p`
  color: ${palette.muted};
  font-size: 13px;
  line-height: 1.55;
  margin: 0 0 12px;
`;

// The order form of one building, opened under the facility or the plot it is for
export const BuildPanel = styled.div`
  animation: ${fadeUp} 0.28s ${easing.out} both;
  background: #faf7ee;
  border: 1px solid ${palette.line};
  border-radius: 14px;
  margin-top: 12px;
  padding: 16px;

  h3 {
    font-size: 15px;
    letter-spacing: -0.01em;
    margin: 0 0 4px;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// A fact about the recipe that changes what is worth doing: it is locked, already owned, or only needed once
export const Callout = styled.div<{$tone: keyof typeof CALLOUTS}>`
  align-items: flex-start;
  background: ${({$tone}) => CALLOUTS[$tone].background};
  border: 1px solid ${({$tone}) => CALLOUTS[$tone].border};
  border-radius: 12px;
  display: flex;
  gap: 12px;
  margin-top: 14px;
  padding: 12px 14px;

  > svg {
    color: ${({$tone}) => CALLOUTS[$tone].color};
    flex-shrink: 0;
    margin-top: 1px;
  }

  > div {
    flex: 1;
    min-width: 0;
  }

  strong {
    color: ${palette.text};
    display: block;
    font-size: 13.5px;
    line-height: 1.35;
  }

  p {
    color: ${palette.muted};
    font-size: 13px;
    line-height: 1.5;
    margin: 2px 0 0;
  }

  button {
    margin-top: 10px;
  }
`;

export const Detail = styled.div`
  background: #faf7ee;
  border: 1px solid ${palette.line};
  border-radius: 16px;
  margin-top: 16px;
  padding: 18px;
`;

export const DetailHead = styled.div`
  align-items: center;
  display: flex;
  gap: 14px;

  > span {
    align-items: center;
    background: ${palette.white};
    border: 1px solid ${palette.line};
    border-radius: 16px;
    display: inline-flex;
    flex-shrink: 0;
    height: 72px;
    justify-content: center;
    width: 72px;
  }

  h3 {
    font-size: 18px;
    letter-spacing: -0.02em;
    margin: 0 0 3px;
  }

  p {
    color: ${palette.muted};
    font-size: 13px;
    line-height: 1.5;
    margin: 0;
  }
`;

export const Estimate = styled.div<{$warning?: boolean}>`
  align-items: center;
  background: ${({$warning}) => ($warning ? palette.emberWash : '#eef5ea')};
  border: 1px solid ${({$warning}) => ($warning ? '#f0cabf' : '#d3e4cd')};
  border-radius: 12px;
  color: ${({$warning}) => ($warning ? palette.emberDeep : '#2a5a43')};
  display: flex;
  font-size: 13px;
  font-weight: 600;
  gap: 10px;
  line-height: 1.45;
  padding: 10px 12px;

  svg {
    flex-shrink: 0;
  }

  strong {
    font-weight: 750;
  }
`;

export const Facilities = styled.div`
  align-items: start;
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
`;

// One facility of the tribe. What it looks like says whether the tribe has it before a word is read.
export const Facility = styled.div<{$first?: boolean; $stage: Stage}>`
  align-items: flex-start;
  background: ${({$first, $stage}) => ($first ? palette.goldWash : STAGES[$stage].background)};
  border: 1px ${({$first, $stage}) => ($stage === 'built' || $first ? 'solid' : 'dashed')}
    ${({$first, $stage}) => ($first ? palette.gold : STAGES[$stage].border)};
  border-radius: 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px 14px;
  padding: 12px 14px;

  > button {
    flex-shrink: 0;
  }
`;

export const FacilityArt = styled.span<{$stage: Stage}>`
  align-items: center;
  background: ${palette.white};
  border: 1px solid ${({$stage}) => STAGES[$stage].border};
  border-radius: 14px;
  display: inline-flex;
  flex-shrink: 0;
  height: 60px;
  justify-content: center;
  width: 60px;

  svg {
    filter: ${({$stage}) => ($stage === 'none' ? 'grayscale(1)' : 'none')};
    opacity: ${({$stage}) => ($stage === 'built' ? 1 : 0.55)};
  }
`;

export const FacilityBody = styled.div`
  flex: 1 1 170px;
  min-width: 0;

  p {
    color: ${palette.muted};
    font-size: 13px;
    line-height: 1.45;
    margin: 3px 0 0;
  }

  small {
    color: ${palette.faint};
    display: block;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.45;
    margin-top: 2px;
  }
`;

// What a facility that is not built yet takes: its materials, the time, and whether the tribe has them
export const FacilityCost = styled.div`
  border-top: 1px solid rgba(28, 43, 37, 0.08);
  margin-top: 9px;
  padding-top: 8px;

  h4 {
    color: ${palette.muted};
    font-size: 11px;
    font-weight: 750;
    letter-spacing: 0.08em;
    margin: 0;
    text-transform: uppercase;
  }

  p {
    font-size: 12.5px;
    margin-top: 6px;
  }
`;

export const FacilityCostChips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
`;

export const FacilityCostChip = styled.span<{$short?: boolean}>`
  align-items: center;
  background: ${({$short}) => ($short ? palette.emberWash : palette.white)};
  border: 1px solid ${({$short}) => ($short ? '#f0cabf' : palette.line)};
  border-radius: 999px;
  color: ${({$short}) => ($short ? palette.emberDeep : palette.text)};
  display: inline-flex;
  font-size: 12.5px;
  font-weight: 650;
  gap: 5px;
  padding: 3px 10px 3px 5px;
  white-space: nowrap;

  svg {
    flex-shrink: 0;
  }
`;

export const FacilityName = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 6px 8px;

  strong {
    font-size: 15px;
    letter-spacing: -0.01em;
  }

  span {
    padding: 4px 8px;
  }
`;

// What the tribe gains from a facility, one gain a line
export const FacilityGains = styled.ul`
  display: grid;
  gap: 3px;
  list-style: none;
  margin: 6px 0 0;
  padding: 0;

  li {
    color: ${palette.text};
    display: flex;
    font-size: 13px;
    gap: 7px;
    line-height: 1.45;
  }

  svg {
    color: #3f8a63;
    flex-shrink: 0;
    margin-top: 3px;
  }
`;

export const Facts = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 14px 0 4px;
`;

export const Ingredient = styled.span<{$short: boolean}>`
  align-items: center;
  background: ${({$short}) => ($short ? palette.emberWash : palette.white)};
  border: 1px solid ${({$short}) => ($short ? '#f0cabf' : palette.line)};
  border-radius: 12px;
  display: inline-flex;
  font-size: 13px;
  font-weight: 650;
  gap: 8px;
  padding: 6px 12px 6px 8px;

  small {
    color: ${({$short}) => ($short ? palette.emberDeep : palette.faint)};
    display: block;
    font-size: 11px;
    font-weight: 500;
    margin-top: 1px;
  }
`;

export const Ingredients = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 8px 0 2px;
`;

export const Job = styled.div`
  border-bottom: 1px solid ${palette.lineSoft};
  padding: 14px 0;

  &:last-of-type {
    border-bottom: 0;
  }
`;

export const JobHead = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 10px 12px;
  justify-content: space-between;

  strong {
    font-size: 14px;
  }

  small {
    color: ${palette.faint};
    display: block;
    font-size: 12px;
    margin-top: 2px;
  }
`;

export const JobIcon = styled.span<{$working: boolean}>`
  align-items: center;
  background: ${({$working}) => ($working ? palette.goldWash : '#f4efe2')};
  border: 1px solid ${({$working}) => ($working ? '#efdcae' : palette.line)};
  border-radius: 12px;
  display: inline-flex;
  flex-shrink: 0;
  height: 44px;
  justify-content: center;
  width: 44px;
`;

export const Meter = styled.div`
  background: #faf7ee;
  border: 1px solid ${palette.line};
  border-radius: 12px;
  margin-bottom: 6px;
  padding: 10px 12px 8px;

  > div:first-child {
    align-items: baseline;
    color: ${palette.muted};
    display: flex;
    font-size: 12px;
    font-weight: 650;
    justify-content: space-between;
  }

  strong {
    color: ${palette.text};
  }
`;

// A choice that is off unless the player asks for it
export const Option = styled.label`
  align-items: flex-start;
  color: ${palette.text};
  cursor: pointer;
  display: flex;
  font-size: 13px;
  font-weight: 600;
  gap: 9px;
  line-height: 1.35;

  input {
    accent-color: ${palette.moss};
    cursor: pointer;
    flex-shrink: 0;
    height: 16px;
    margin: 1px 0 0;
    width: 16px;
  }

  small {
    color: ${palette.faint};
    display: block;
    font-size: 12px;
    font-weight: 500;
    line-height: 1.5;
    margin-top: 1px;
  }
`;

export const Recipe = styled.button<{$selected: boolean}>`
  align-items: center;
  background: ${({$selected}) => ($selected ? '#f2f8ef' : palette.white)};
  border: 1px solid ${({$selected}) => ($selected ? palette.moss : palette.line)};
  border-radius: 14px;
  box-shadow: ${({$selected}) => ($selected ? `0 0 0 1px ${palette.moss}` : 'none')};
  color: ${palette.text};
  cursor: pointer;
  display: flex;
  flex-direction: column;
  font: inherit;
  font-size: 12.5px;
  font-weight: 650;
  gap: 6px;
  line-height: 1.2;
  min-width: 0;
  padding: 12px 6px 10px;
  position: relative;
  text-align: center;
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease,
    transform 0.18s ${easing.out};

  small {
    color: ${palette.faint};
    font-size: 11px;
    font-weight: 600;
  }

  &:hover {
    border-color: ${({$selected}) => ($selected ? palette.moss : '#cfc6ae')};
    transform: translateY(-2px);
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// Marks a recipe whose facility the tribe has not built yet
export const RecipeLock = styled.span`
  align-items: center;
  background: ${palette.goldWash};
  border: 1px solid #efdcae;
  border-radius: 999px;
  color: ${palette.goldDeep};
  display: inline-flex;
  height: 20px;
  justify-content: center;
  position: absolute;
  right: 6px;
  top: 6px;
  width: 20px;
`;

export const Recipes = styled.div`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
  margin-top: 12px;
`;

// The store an order draws from is the one written in full strength
// The step to take now, said in full under the row of steps
export const NextStep = styled.div`
  align-items: center;
  background: ${palette.goldWash};
  border: 1px solid #efdcae;
  border-radius: 12px;
  color: ${palette.text};
  display: flex;
  flex-wrap: wrap;
  font-size: 13.5px;
  gap: 10px 14px;
  line-height: 1.55;
  margin-top: 10px;
  padding: 10px 14px;

  > div {
    flex: 1 1 280px;
    min-width: 0;
  }

  strong {
    font-weight: 750;
  }
`;

export const Step = styled.li<{$stage: StepStage}>`
  align-items: center;
  background: ${({$stage}) => STEPS[$stage].background};
  border: 1px ${({$stage}) => ($stage === 'later' ? 'dashed' : 'solid')} ${({$stage}) => STEPS[$stage].border};
  border-radius: 12px;
  box-shadow: ${({$stage}) => ($stage === 'now' ? '0 0 0 3px rgba(230, 170, 60, 0.18)' : 'none')};
  display: flex;
  gap: 8px;
  min-width: 0;
  padding: 8px 10px;

  > svg {
    filter: ${({$stage}) => ($stage === 'later' ? 'grayscale(1)' : 'none')};
    flex-shrink: 0;
    opacity: ${({$stage}) => ($stage === 'later' ? 0.6 : 1)};
  }

  > div {
    min-width: 0;
  }

  strong {
    color: ${({$stage}) => ($stage === 'later' ? palette.muted : palette.text)};
    display: block;
    font-size: 13px;
    letter-spacing: -0.01em;
    line-height: 1.25;
  }

  small {
    color: ${({$stage}) => STEPS[$stage].color};
    display: block;
    font-size: 11px;
    font-weight: 700;
    line-height: 1.3;
    margin-top: 1px;
  }
`;

export const StepMark = styled.span<{$stage: StepStage}>`
  align-items: center;
  background: ${({$stage}) => STEPS[$stage].mark};
  border-radius: 50%;
  color: ${palette.white};
  display: inline-flex;
  flex-shrink: 0;
  font-size: 11.5px;
  font-weight: 800;
  height: 22px;
  justify-content: center;
  width: 22px;
`;

export const Steps = styled.ol`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr));
  list-style: none;
  margin: 0;
  padding: 0;

  /* Two steps a row on a phone, so the order does not fill the screen before the facilities are reached */
  @media (max-width: 480px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

export const Stock = styled.span<{$used: boolean}>`
  color: ${({$used}) => ($used ? 'inherit' : palette.faint)};
  font-weight: ${({$used}) => ($used ? 700 : 500)};
`;

export const Tag = styled.em`
  background: #e8f2e6;
  border: 1px solid #cfe2cb;
  border-radius: 999px;
  color: #2a6248;
  font-size: 10px;
  font-style: normal;
  font-weight: 700;
  letter-spacing: 0.04em;
  margin-left: 6px;
  padding: 1px 6px;
  white-space: nowrap;
`;

// A link-like button for a small step that belongs to the sentence it sits in
export const TextButton = styled.button`
  background: none;
  border: 0;
  border-radius: 4px;
  color: ${palette.moss};
  cursor: pointer;
  font: inherit;
  font-weight: 700;
  padding: 0;
  text-decoration: underline;
  text-underline-offset: 2px;

  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;
