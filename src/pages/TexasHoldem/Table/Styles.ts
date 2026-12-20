import styled, {css, keyframes} from 'styled-components';

const deal = keyframes`
  from { opacity: 0; transform: translate(18px, -18px) scale(0.85); }
`;

const gold = css`
  background: linear-gradient(#ffe6a2, #e6b85d);
  border-color: #ffdc8a;
  color: #291b0a;
`;

const playingCard = css`
  aspect-ratio: 5 / 7;
  border-radius: calc(var(--size) * 0.09);
  box-shadow:
    0 2px #aaa79d,
    0 5px 8px #001e1a73;
  container: playing-card / inline-size;
  flex: none;
  width: var(--size);

  @media (prefers-reduced-motion: no-preference) {
    animation: ${deal} 260ms ease-out backwards;

    &:nth-child(2) {
      animation-delay: 60ms;
    }
    &:nth-child(3) {
      animation-delay: 120ms;
    }
  }
`;

export const Amount = styled.label`
  align-items: center;
  display: flex;
  font-weight: 600;
  gap: 8px;

  input {
    background: #041419;
    border: 1px solid #55767a;
    border-radius: 8px;
    color: white;
    font-size: 16px;
    height: 40px;
    padding: 0 6px;
    width: 76px;

    &[aria-invalid='true'] {
      border-color: #ff9f9f;
    }
  }
`;

export const Back = styled.div`
  ${playingCard};
  background:
    radial-gradient(circle, #f8dc8f 11%, #19294a 12% 18%, #f8dc8f 19% 21%, transparent 22%),
    repeating-linear-gradient(45deg, #9ccafa40 0 1px, transparent 1px 5px),
    repeating-linear-gradient(-45deg, #9ccafa40 0 1px, transparent 1px 5px), #1e4060;
  border: 2px solid ivory;
`;

export const Board = styled.div`
  display: grid;
  gap: 10px;
  grid-area: board;
  justify-items: center;
`;

export const Button = styled.button<{$tone?: 'gold' | 'fold'}>`
  background: ${({$tone}) => ($tone === 'fold' ? '#3c262b' : '#135d53')};
  border: 1px solid ${({$tone}) => ($tone === 'fold' ? '#975860' : '#359e89')};
  border-radius: 12px;
  box-shadow: 0 3px 0 #0004;
  color: ${({$tone}) => ($tone === 'fold' ? '#ffcdca' : '#fff')};
  flex: 1;
  font: inherit;
  font-weight: 750;
  max-width: 240px;
  min-height: 46px;
  padding: 8px;
  ${({$tone}) => $tone === 'gold' && gold};
`;

export const Chip = styled.span`
  aspect-ratio: 1;
  background:
    radial-gradient(circle, #bc3940 34%, #f9dbb9 38% 45%, transparent 48%),
    repeating-conic-gradient(#bc3940 0deg 40deg, #fff1d4 40deg 60deg);
  border-radius: 50%;
  box-shadow: 0 2px #731527;
  display: inline-block;
  width: 1em;
`;

export const Clock = styled.span<{$urgent: boolean}>`
  background: ${({$urgent}) => ($urgent ? '#762c32' : '#10433c')};
  border-radius: 20px;
  font-weight: 700;
  padding: 5px 10px;
`;

export const Community = styled.div`
  --size: min(16cqw, 76px);
  display: flex;
  gap: min(1.5cqw, 9px);
`;

export const CompactIndex = styled.span<{$red: boolean}>`
  align-items: center;
  color: ${({$red}) => ($red ? '#c42c39' : '#152338')};
  display: none;
  flex-direction: column;
  font:
    bold 51cqw / 1 Georgia,
    serif;
  height: 100%;
  justify-content: center;

  span {
    font-size: 57cqw;
    font-weight: 400;
  }

  @container playing-card (max-width: 67px) {
    display: flex;
  }
`;

export const Controls = styled.fieldset`
  border: 0;
  display: grid;
  gap: 10px;
  margin: auto;
  max-width: 660px;
  min-width: 0;
  padding: 0;
  width: 100%;
`;

export const Dealer = styled.span`
  ${gold};
  border-radius: 50%;
  flex: none;
  font:
    800 11px/17px Arial,
    sans-serif;
  width: 17px;
`;

export const Face = styled.div`
  ${playingCard};
  background: linear-gradient(160deg, white, #fcf6e7);

  svg {
    display: block;
    width: 100%;

    @container playing-card (max-width: 67px) {
      display: none;
    }
  }
`;

export const Felt = styled.div`
  align-items: center;
  display: grid;
  grid-template-areas: 'top top top' 'left board right' '. you .';
  grid-template-columns: 20% 60% 20%;
  isolation: isolate;
  padding: 10px 0 0;
  position: relative;
  row-gap: 14px;

  &::before {
    background:
      repeating-linear-gradient(33deg, #ffffff04 0 1px, transparent 1px 3px),
      repeating-linear-gradient(-48deg, #00000006 0 1px, transparent 1px 3px),
      radial-gradient(ellipse, #168067, #075244 60%, #032921);
    border: 2px solid #debb76;
    border-radius: min(36cqw, 300px);
    box-shadow:
      0 7px 32px #010b0e,
      inset 0 0 0 7px #312c29,
      inset 0 0 0 9px #94693e,
      inset 0 0 0 19px #0918154d,
      inset 0 0 0 20px #dcd18d66,
      inset 0 0 50px #001b1b;
    content: '';
    inset: 58px 1% 64px;
    position: absolute;
    z-index: -1;
  }

  @container table (max-width: 740px) {
    grid-template-areas: 'top top top' 'board board board' 'left you right';
    grid-template-columns: 32% 36% 32%;

    &::before {
      border-radius: min(24cqw, 160px);
      inset-inline: 0;
    }
  }
`;

export const Hint = styled.div`
  color: #ffbcb8;
  text-align: center;
`;

export const LastAction = styled.span`
  color: #afe3d7;
  font-size: clamp(11px, 2.8cqw, 13px);
`;

export const Moves = styled.div`
  display: flex;
  gap: 8px;
  justify-content: center;
`;

export const Name = styled.div`
  align-items: center;
  display: flex;
  gap: 4px;
  justify-content: center;
  min-width: 0;

  strong {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

export const Opponents = styled.div`
  display: flex;
  gap: min(3cqw, 46px);
  grid-area: top;
  justify-content: center;
`;

export const Plaque = styled.div<{$active: boolean; $winner: boolean}>`
  background: linear-gradient(#13313a, #091d22);
  border: 1px solid ${({$active, $winner}) => ($active || $winner ? '#ffde90' : '#518378')};
  border-radius: 14px;
  box-shadow:
    0 6px 14px #03191766,
    0 0 0 3px ${({$active, $winner}) => ($active || $winner ? '#f7cb6359' : 'transparent')};
  display: grid;
  gap: 2px;
  line-height: 1.3;
  padding: 6px 4px;
  position: relative;
  text-align: center;
  width: 100%;
`;

export const Pocket = styled.div<{$folded: boolean}>`
  display: flex;
  gap: 2px;
  margin-bottom: -4px;
  opacity: ${({$folded}) => ($folded ? 0.55 : 1)};

  > :first-child {
    rotate: -7deg;
  }
  > :last-child {
    rotate: 7deg;
  }
`;

export const Position = styled.div<{$area: 'left' | 'right' | 'you'}>`
  display: flex;
  grid-area: ${({$area}) => $area};
  justify-content: center;
`;

export const Pot = styled.div`
  align-items: center;
  color: #e6fff3;
  display: flex;
  font-size: clamp(11px, 3cqw, 13px);
  font-weight: 650;
  gap: 10px;
  text-transform: uppercase;

  strong {
    align-items: center;
    background: #02271fac;
    border-radius: 24px;
    color: #ffe3a2;
    display: flex;
    font-size: 1.22em;
    gap: 6px;
    padding: 6px 10px;
  }
`;

export const Presets = styled.div`
  display: flex;
  gap: 4px;
  justify-content: center;

  button {
    background: #ffffff0d;
    border: 1px solid #44666d;
    border-radius: 8px;
    color: #e3f5f1;
    flex: 1;
    font: inherit;
    font-weight: 600;
    min-height: 38px;
    padding: 5px 10px;
    white-space: nowrap;
  }
`;

export const Seat = styled.div<{$mine: boolean}>`
  --size: ${({$mine}) => ($mine ? 'min(14cqw, 78px)' : 'min(10cqw, 43px)')};
  align-items: center;
  display: flex;
  flex-direction: column;
  font-size: clamp(12px, 3cqw, 14px);
  width: min(31cqw, 146px);
`;

export const Sizing = styled.div`
  align-items: center;
  display: grid;
  gap: 10px;
  grid-template-columns: auto 1fr auto;

  input[type='range'] {
    accent-color: #f0be63;
    cursor: pointer;
    height: 36px;
    margin: 0;
    min-width: 0;
    width: 100%;
  }

  @container table (max-width: 490px) {
    grid-template-columns: auto 1fr;

    ${Presets} {
      grid-column: span 2;
    }
  }
`;

export const Slot = styled.div`
  aspect-ratio: 5 / 7;
  background: #06372b2b;
  border: 1px solid #ffe8ab55;
  border-radius: calc(var(--size) * 0.09);
  width: var(--size);
`;

export const Stack = styled.span`
  align-items: center;
  color: #ffdb8a;
  display: flex;
  font-weight: 700;
  gap: 5px;
  justify-content: center;
`;

export const Status = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: center;
  margin: 14px 0;
  min-height: 30px;
  overflow-wrap: anywhere;
  text-align: center;

  strong {
    color: #ffe299;
  }

  button {
    flex: none;
    padding-inline: 22px;
  }
`;

export const Table = styled.section`
  color: #fff;
  container: table / inline-size;
  font-variant-numeric: tabular-nums;
  margin: auto;
  max-width: 1040px;
  width: 100%;

  button:enabled {
    cursor: pointer;

    &:hover {
      filter: brightness(1.1);
    }
  }

  button:disabled {
    cursor: default;
    opacity: 0.53;
  }

  :focus-visible {
    outline: 3px solid #ffe19d;
    outline-offset: 2px;
  }
`;
