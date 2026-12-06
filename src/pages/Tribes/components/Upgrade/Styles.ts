import styled, {css} from 'styled-components';

import {breakpoints} from 'styles';

import {easing, fadeIn, fonts, palette} from '../../theme';

// The warning tone the pack's own notes take on its leather
const ALERT_ON_DARK = '#ffd9cd';

export type BarState = 'done' | 'later' | 'next' | 'now';
export type OfferTone = 'coming' | 'offer' | 'plain' | 'top';

const OFFER_TONES: Record<OfferTone, {background: string; border: string; eyebrow: string; shadow: string}> = {
  coming: {
    background: `linear-gradient(135deg, #f7fbfd 0%, ${palette.skyWash} 100%)`,
    border: '#c7e0ee',
    eyebrow: '#24678c',
    shadow: 'rgba(36, 103, 140, 0.35)',
  },
  offer: {
    background: `linear-gradient(135deg, #fffaf0 0%, ${palette.goldWash} 100%)`,
    border: '#efdcae',
    eyebrow: palette.goldDeep,
    shadow: 'rgba(154, 106, 23, 0.45)',
  },
  plain: {
    background: palette.paper,
    border: palette.line,
    eyebrow: palette.muted,
    shadow: 'rgba(28, 43, 37, 0.18)',
  },
  top: {
    background: 'linear-gradient(135deg, #f6fbf5 0%, #e8f2e6 100%)',
    border: '#cfe2cb',
    eyebrow: '#2a6248',
    shadow: 'rgba(42, 98, 72, 0.3)',
  },
};

const BAR_FILLS: Record<'dark' | 'light', Record<BarState, ReturnType<typeof css>>> = {
  dark: {
    done: css`
      background: rgba(255, 244, 222, 0.42);
    `,
    later: css`
      background: transparent;
      border: 1px dashed rgba(255, 244, 222, 0.38);
    `,
    next: css`
      background: linear-gradient(180deg, ${palette.goldBright} 0%, ${palette.gold} 100%);
      box-shadow:
        0 0 0 1px rgba(246, 200, 101, 0.5),
        0 0 14px rgba(246, 200, 101, 0.55);
    `,
    now: css`
      background: #fff4de;
    `,
  },
  light: {
    done: css`
      background: ${palette.mint};
    `,
    later: css`
      background: transparent;
      border: 1px dashed #cfc5ad;
    `,
    next: css`
      background: linear-gradient(180deg, ${palette.goldBright} 0%, ${palette.gold} 100%);
      box-shadow:
        0 0 0 1px rgba(230, 170, 60, 0.45),
        0 6px 14px -4px rgba(230, 170, 60, 0.7);
    `,
    now: css`
      background: ${palette.moss};
    `,
  },
};

// One level of the ladder. The level being offered, or being built, glows; the levels after it are outlined.
export const Bar = styled.span<{$dark?: boolean; $state: BarState}>`
  border-radius: 4px 4px 2px 2px;
  box-sizing: border-box;
  display: block;
  min-height: 6px;
  transition: height 0.4s ${easing.out};
  width: 100%;
  ${({$dark, $state}) => BAR_FILLS[$dark ? 'dark' : 'light'][$state]};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const BarLevel = styled.span<{$dark?: boolean; $state: BarState}>`
  color: ${({$dark, $state}) => {
    if ($state === 'next') return $dark ? palette.goldBright : palette.goldDeep;
    if ($dark) return 'rgba(255, 244, 222, 0.7)';
    return $state === 'now' ? palette.text : palette.faint;
  }};
  font: 700 10px/1 ${fonts.ui};
  text-align: center;
`;

// What a number is before the upgrade, beside what it becomes
export const Before = styled.span<{$dark?: boolean}>`
  color: ${({$dark}) => ($dark ? 'rgba(255, 244, 222, 0.6)' : palette.faint)};
  font: 600 13px/1 ${fonts.ui};
`;

export const Chip = styled.span<{$short?: boolean}>`
  align-items: center;
  background: ${({$short}) => ($short ? palette.emberWash : palette.white)};
  border: 1px solid ${({$short}) => ($short ? '#f3cdc2' : palette.lineSoft)};
  border-radius: 999px;
  color: ${({$short}) => ($short ? palette.emberDeep : palette.text)};
  display: inline-flex;
  font: 650 12.5px/1 ${fonts.ui};
  gap: 6px;
  min-height: 30px;
  padding: 4px 11px 4px 5px;
  white-space: nowrap;

  > svg {
    color: ${palette.muted};
    margin-left: 5px;
  }

  small {
    color: ${({$short}) => ($short ? palette.emberDeep : palette.muted)};
    font-size: 11.5px;
    font-weight: 500;
    opacity: ${({$short}) => ($short ? 0.85 : 1)};
  }
`;

export const Costs = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

export const CostsLabel = styled.span`
  color: ${palette.muted};
  font: 650 12px/1 ${fonts.ui};
  margin-right: 4px;
`;

// The goods an hour or the spaces a level adds, rounded the way the numbers beside it are
export const Delta = styled.span<{$dark?: boolean}>`
  background: ${({$dark}) => ($dark ? 'rgba(167, 214, 180, 0.2)' : '#e3f1e2')};
  border-radius: 999px;
  color: ${({$dark}) => ($dark ? palette.mint : '#2a6248')};
  font: 750 11px/1 ${fonts.ui};
  padding: 4px 7px;
  white-space: nowrap;
`;

export const Gain = styled.div<{$dark?: boolean}>`
  background: ${({$dark}) => ($dark ? 'rgba(0, 0, 0, 0.16)' : palette.white)};
  border: 1px solid ${({$dark}) => ($dark ? 'rgba(255, 244, 222, 0.14)' : palette.lineSoft)};
  border-radius: 12px;
  display: grid;
  gap: 5px;
  min-width: 0;
  padding: 10px 12px;
`;

export const GainLabel = styled.span<{$dark?: boolean}>`
  color: ${({$dark}) => ($dark ? 'rgba(255, 244, 222, 0.75)' : palette.muted)};
  font: 600 11.5px/1.2 ${fonts.ui};
`;

export const GainValues = styled.span<{$dark?: boolean}>`
  align-items: baseline;
  display: flex;
  flex-wrap: wrap;
  font-variant-numeric: tabular-nums;
  gap: 2px 7px;

  > svg {
    align-self: center;
    color: ${({$dark}) => ($dark ? 'rgba(255, 244, 222, 0.6)' : palette.faint)};
    flex-shrink: 0;
  }

  strong {
    color: ${({$dark}) => ($dark ? palette.white : palette.text)};
    font: 750 18px/1 ${fonts.ui};
    letter-spacing: -0.01em;
  }
`;

export const Gains = styled.div<{$dark?: boolean}>`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fit, minmax(${({$dark}) => ($dark ? '120px' : '150px')}, 1fr));
`;

export const Ladder = styled.div`
  align-items: end;
  display: grid;
  flex: 0 0 auto;
  gap: 5px 6px;
  grid-auto-columns: 16px;
  grid-auto-flow: column;
  grid-template-rows: 48px auto;
`;

// Room for the line under the button is always kept, so the card keeps its size as the reason comes and goes
export const Note = styled.div<{$dark?: boolean; $problem?: boolean}>`
  align-items: flex-start;
  color: ${({$dark, $problem}) => {
    if ($dark) return $problem ? ALERT_ON_DARK : 'rgba(255, 244, 222, 0.85)';
    return $problem ? palette.emberDeep : palette.muted;
  }};
  display: flex;
  flex: 1 1 240px;
  flex-wrap: wrap;
  font-size: 12.5px;
  font-weight: ${({$problem}) => ($problem ? 600 : 500)};
  gap: 6px 8px;
  line-height: 1.45;
  min-height: 2.9em;
  min-width: 0;

  > svg {
    color: ${({$dark, $problem}) => {
      if ($dark) return $problem ? ALERT_ON_DARK : palette.mint;
      return $problem ? palette.ember : palette.leaf;
    }};
    flex-shrink: 0;
    margin-top: 2px;
  }

  > span {
    flex: 1 1 180px;
    min-width: 0;
  }
`;

export const NoteActions = styled.span`
  display: flex;
  flex-basis: 100%;
  flex-wrap: wrap;
  gap: 6px;
`;

// Kept clear of what comes after it on the building's card too, like the card's own buttons or its note, unless it ends
// the card
export const Offer = styled.section<{$tone: OfferTone}>`
  animation: ${fadeIn} 0.25s ${easing.out} both;
  background: ${({$tone}) => OFFER_TONES[$tone].background};
  border: 1px solid ${({$tone}) => OFFER_TONES[$tone].border};
  border-radius: 16px;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.8),
    0 14px 30px -22px ${({$tone}) => OFFER_TONES[$tone].shadow};
  display: grid;
  gap: 14px;
  margin: 14px 0 18px;
  padding: 16px 18px;

  &:last-child {
    margin-bottom: 0;
  }

  @media (max-width: ${breakpoints.mini}) {
    padding: 14px;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const OfferBadge = styled.span<{$tone: OfferTone}>`
  align-items: center;
  background: ${({$tone}) =>
    $tone === 'offer' ? `linear-gradient(180deg, ${palette.goldBright} 0%, ${palette.gold} 100%)` : palette.white};
  border: 1px solid ${({$tone}) => ($tone === 'offer' ? '#c98f25' : OFFER_TONES[$tone].border)};
  border-radius: 999px;
  color: ${({$tone}) => ($tone === 'offer' ? '#2b1e05' : OFFER_TONES[$tone].eyebrow)};
  display: inline-flex;
  height: 22px;
  justify-content: center;
  width: 22px;
`;

export const OfferEyebrow = styled.p<{$dark?: boolean; $tone: OfferTone}>`
  align-items: center;
  color: ${({$dark, $tone}) => {
    if (!$dark) return OFFER_TONES[$tone].eyebrow;
    return $tone === 'offer' ? palette.goldBright : palette.mint;
  }};
  display: flex;
  font: 750 11px/1 ${fonts.ui};
  gap: 8px;
  letter-spacing: 0.08em;
  margin: 0;
  text-transform: uppercase;
`;

export const OfferFoot = styled.div`
  align-items: flex-start;
  display: flex;
  flex-wrap: wrap;
  gap: 10px 14px;
`;

export const OfferHead = styled.div`
  align-items: flex-end;
  display: flex;
  flex-wrap: wrap;
  gap: 12px 18px;
  justify-content: space-between;
`;

// Doubled, so the headings a place's own styles give to every h4 in it leave these alone
export const OfferHeadline = styled.h4`
  && {
    color: ${palette.text};
    font: 700 21px/1.2 ${fonts.display};
    letter-spacing: -0.01em;
    margin: 0;
  }
`;

export const OfferLead = styled.p`
  color: ${palette.muted};
  font-size: 13px;
  line-height: 1.45;
  margin: 0;
`;

export const OfferTitle = styled.div`
  display: grid;
  flex: 1 1 240px;
  gap: 7px;
  min-width: 0;
`;

export const PackFoot = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

export const PackHeadline = styled.h4`
  && {
    color: #fff4de;
    font: 700 18px/1.2 ${fonts.display};
    letter-spacing: -0.01em;
    margin: 0;
  }
`;

export const PackLead = styled.p`
  color: rgba(255, 244, 222, 0.8);
  font-size: 12.5px;
  line-height: 1.45;
  margin: 0;
`;

// The pack's offer, set into its leather under the pockets, with a gold edge while there is a level to buy
export const PackOffer = styled.section<{$top?: boolean}>`
  background: rgba(20, 10, 4, 0.24);
  border: 1px solid ${({$top}) => ($top ? 'rgba(167, 214, 180, 0.3)' : 'rgba(246, 200, 101, 0.42)')};
  border-radius: 16px;
  box-shadow:
    inset 0 1px 2px rgba(0, 0, 0, 0.25),
    0 1px 0 rgba(255, 255, 255, 0.08);
  display: grid;
  gap: 12px;
  margin-top: 4px;
  padding: 13px 14px 12px;
`;

export const Pay = styled.div`
  display: grid;
  gap: 10px;
`;

export const PaySource = styled.div`
  max-width: 380px;
`;

// How full a store is, beside what one more level of it adds. It turns to a warning once the store is filling up.
export const Pressure = styled.span<{$high: boolean}>`
  background: ${({$high}) => ($high ? palette.emberWash : palette.white)};
  border: 1px solid ${({$high}) => ($high ? '#f3cdc2' : palette.lineSoft)};
  border-radius: 999px;
  color: ${({$high}) => ($high ? palette.emberDeep : palette.muted)};
  font: 700 11px/1 ${fonts.ui};
  letter-spacing: 0;
  padding: 4px 8px;
  text-transform: none;
`;
