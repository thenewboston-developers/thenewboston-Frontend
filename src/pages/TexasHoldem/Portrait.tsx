import {Bot} from 'lucide-react';
import styled from 'styled-components';

const BOT_HUES = [205, 268, 18, 328, 152];

const Frame = styled.span<{$hue: number; $solid: boolean}>`
  align-items: center;
  background: ${({$hue, $solid}) =>
    $solid ? `linear-gradient(140deg, hsl(${$hue} 58% 46%), hsl(${$hue + 28} 62% 30%))` : `hsl(${$hue} 45% 88%)`};
  border-radius: 50%;
  color: ${({$hue, $solid}) => ($solid ? '#fff' : `hsl(${$hue} 45% 28%)`)};
  container-type: size;
  display: flex;
  height: 100%;
  justify-content: center;
  overflow: hidden;
  width: 100%;

  img {
    height: 100%;
    object-fit: cover;
    width: 100%;
  }

  svg {
    height: 58%;
    width: 58%;
  }

  b {
    font-size: 46cqw;
    font-weight: 700;
    line-height: 1;
  }
`;

interface Props {
  avatar?: string | null;
  // Which computer player this is, counted from zero. Leave out for a person.
  bot?: number;
  name: string;
}

/** A player's picture: their uploaded avatar when they have one, otherwise their initial. Computer players get a robot. */
const Portrait = ({avatar, bot, name}: Props) => {
  if (bot !== undefined)
    return (
      <Frame $hue={BOT_HUES[bot % BOT_HUES.length]} $solid aria-hidden>
        <Bot />
      </Frame>
    );
  const hue = Array.from(name).reduce((value, letter) => (value * 31 + letter.charCodeAt(0)) % 360, 0);
  return (
    <Frame $hue={hue} $solid={false} aria-hidden>
      {avatar ? <img alt="" src={avatar} /> : <b>{(name[0] ?? '?').toUpperCase()}</b>}
    </Frame>
  );
};

export default Portrait;
