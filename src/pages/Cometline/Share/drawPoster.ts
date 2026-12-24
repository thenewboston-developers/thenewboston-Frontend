import {fonts} from 'styles';

import {Landing} from '../game/Game';
import {drawConstellation, getZone} from '../game/paint';
import {CometLook, night} from '../theme';
import {count} from '../words';

const WIDTH = 1080;
const HEIGHT = 1350;

/** A picture of a flight to keep or to post: its constellation, its sky and its score. */
const drawPoster = (landing: Landing, sky: {name: string; number: number}, look: CometLook): string | null => {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const [top, bottom] = getZone(landing.stars);
  const gradient = context.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  context.fillStyle = gradient;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = '#ffffff';
  for (let index = 0; index < 170; index += 1) {
    context.globalAlpha = 0.15 + ((index * 0.7548776662) % 1) * 0.5;
    const size = 1.5 + ((index * 0.3819660113) % 1) * 3;
    context.fillRect(((index * 0.6180339887) % 1) * WIDTH, ((index * 0.5698402909) % 1) * HEIGHT, size, size);
  }
  context.globalAlpha = 1;
  context.save();
  context.translate(60, 130);
  drawConstellation(context, WIDTH - 120, landing.path, look);
  context.restore();

  const write = (text: string, y: number, size: number, color: string, weight = 700) => {
    context.fillStyle = color;
    context.font = `${weight} ${size}px ${fonts.family.default}`;
    context.textAlign = 'center';
    context.fillText(text, WIDTH / 2, y, WIDTH - 80);
  };
  write(`COMETLINE #${sky.number}`, 92, 32, night.muted);
  write(sky.name, 152, 58, night.ink);
  write(landing.score.toLocaleString(), 1192, 116, night.ink, 800);
  write(`${count(landing.stars, 'star')}, chain of ${landing.bestChain}`, 1246, 36, night.muted, 600);
  write('thenewboston.net/cometline', 1308, 30, night.green, 600);
  return canvas.toDataURL('image/png');
};

export default drawPoster;
