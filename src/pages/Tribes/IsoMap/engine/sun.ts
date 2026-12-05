// Where the sun stands and which square of ground its shadows cover. It is plain arithmetic, so the engine can tell
// when a view change leaves the light where it was and the shadows need no drawing again.

import {FrameSize} from '../../mapGeometry';
import {basis, Bounds, IsoView, PROJECTION} from '../projection';

const SUN_DISTANCE = 100;
const SUN_ELEVATION = (52 * Math.PI) / 180;

export interface SunPose {
  // The ground point the sun shines at, in the middle of the square its shadows cover
  centerX: number;
  centerY: number;
  // Half the side of that square
  radius: number;
  // Where the light stands, in three.js coordinates (x = column, y = height, z = row)
  x: number;
  y: number;
  z: number;
}

// Light comes from the upper left of the screen whichever way the view is turned, so the left faces of buildings are
// sunlit, the right faces fall into shade and shadows reach toward the lower right. The shadows cover what is on
// screen (plus a margin for shadows cast from just outside it), never more than `bounds`.
export const sunPose = (view: IsoView, viewport: FrameSize, bounds: Bounds | null, mapSize: number): SunPose => {
  const {right, toward} = basis(view.rotation);
  const horizontal = {x: -right.x * 0.86 - toward.x * 0.28, y: -right.y * 0.86 - toward.y * 0.28};
  const length = Math.hypot(horizontal.x, horizontal.y);
  const direction = {
    x: (horizontal.x / length) * Math.cos(SUN_ELEVATION),
    y: Math.sin(SUN_ELEVATION),
    z: (horizontal.y / length) * Math.cos(SUN_ELEVATION),
  };

  const {height, width} = viewport;
  const {zoom} = view;
  let radius = Math.hypot(width / zoom, height / (zoom * PROJECTION.SIN)) / 2 + 3;
  let {centerX, centerY} = view;
  if (bounds) {
    const mapRadius = Math.hypot(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY) / 2 + 3;
    if (radius >= mapRadius) {
      radius = mapRadius;
      centerX = (bounds.minX + bounds.maxX) / 2;
      centerY = (bounds.minY + bounds.maxY) / 2;
    }
  }
  // Move the shadow camera in whole shadow-map texels so shadow edges do not shimmer while the map pans
  const texel = (radius * 2) / mapSize;
  centerX = Math.round(centerX / texel) * texel;
  centerY = Math.round(centerY / texel) * texel;

  return {
    centerX,
    centerY,
    radius,
    x: centerX + direction.x * SUN_DISTANCE,
    y: direction.y * SUN_DISTANCE,
    z: centerY + direction.z * SUN_DISTANCE,
  };
};

export const sameSunPose = (a: SunPose | null, b: SunPose) =>
  !!a &&
  a.centerX === b.centerX &&
  a.centerY === b.centerY &&
  a.radius === b.radius &&
  a.x === b.x &&
  a.y === b.y &&
  a.z === b.z;
