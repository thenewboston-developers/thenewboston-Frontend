// Small procedural textures drawn once on a canvas: no image files to load and nothing that blurs when zooming in.

import {CanvasTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace, Texture} from 'three';

const cache = new Map<string, Texture>();

const canvasTexture = (key: string, size: number, draw: (context: CanvasRenderingContext2D) => void, color = true) => {
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (context) draw(context);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  if (color) texture.colorSpace = SRGBColorSpace;
  texture.userData.shared = true;
  cache.set(key, texture);
  return texture;
};

// Diagonal stripes, white on clear: tinted by the material, they mark cells that cannot be used
export const hatchTexture = () =>
  canvasTexture('hatch', 64, (context) => {
    context.clearRect(0, 0, 64, 64);
    context.strokeStyle = 'rgba(255,255,255,1)';
    context.lineWidth = 9;
    for (let offset = -64; offset <= 128; offset += 21.33) {
      context.beginPath();
      context.moveTo(offset, 0);
      context.lineTo(offset - 64, 64);
      context.stroke();
    }
  });

// Wide alternating bands for reserved construction ground
export const stripeTexture = () =>
  canvasTexture('stripes', 64, (context) => {
    context.fillStyle = 'rgba(255,255,255,0.35)';
    context.fillRect(0, 0, 64, 64);
    context.strokeStyle = 'rgba(255,255,255,1)';
    context.lineWidth = 11;
    for (let offset = -64; offset <= 128; offset += 32) {
      context.beginPath();
      context.moveTo(offset, 0);
      context.lineTo(offset + 64, 64);
      context.stroke();
    }
  });

// Fine speckle multiplied into terrain tops so large flat areas read as painted ground, not plastic
export const grainTexture = () =>
  canvasTexture('grain', 128, (context) => {
    const image = context.createImageData(128, 128);
    let seed = 7;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let index = 0; index < image.data.length; index += 4) {
      const value = 226 + Math.floor(random() * 29);
      image.data[index] = value;
      image.data[index + 1] = value;
      image.data[index + 2] = value;
      image.data[index + 3] = 255;
    }
    context.putImageData(image, 0, 0);
  });

// Gentle crossing swells as a normal map. Scrolled slowly, it makes the sun glint across the water.
export const waterNormalTexture = () =>
  canvasTexture(
    'water-normal',
    128,
    (context) => {
      const image = context.createImageData(128, 128);
      const tau = Math.PI * 2;
      const height = (x: number, y: number) =>
        Math.sin(((x + y * 0.5) / 128) * tau * 3) * 0.5 +
        Math.sin(((x * 0.4 - y) / 128) * tau * 4) * 0.35 +
        Math.sin(((x * 1.7 + y * 1.1) / 128) * tau * 2) * 0.25;
      for (let y = 0; y < 128; y += 1) {
        for (let x = 0; x < 128; x += 1) {
          const dx = height(x + 1, y) - height(x - 1, y);
          const dy = height(x, y + 1) - height(x, y - 1);
          const nx = -dx * 1.6;
          const ny = -dy * 1.6;
          const length = Math.hypot(nx, ny, 1);
          const index = (y * 128 + x) * 4;
          image.data[index] = Math.round(((nx / length) * 0.5 + 0.5) * 255);
          image.data[index + 1] = Math.round(((ny / length) * 0.5 + 0.5) * 255);
          image.data[index + 2] = Math.round(((1 / length) * 0.5 + 0.5) * 255);
          image.data[index + 3] = 255;
        }
      }
      context.putImageData(image, 0, 0);
    },
    false,
  );
