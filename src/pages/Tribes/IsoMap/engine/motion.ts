// Moves the parts a model marked with a motion. Each pivot keeps its rest pose in userData, so a frame always starts
// from rest and nothing drifts, and the map looks complete when motion is off.

import {Euler, Object3D, Quaternion, Vector3} from 'three';

import type {Motion} from '../models/kit';

interface Rest {
  position: Vector3;
  quaternion: Quaternion;
  scale: Vector3;
}

const euler = new Euler();
const stretch = new Vector3();
const turn = new Quaternion();

export const collectPivots = (root: Object3D) => {
  const pivots: Object3D[] = [];
  root.traverse((child) => {
    if (child.userData.motion && child.userData.rest) pivots.push(child);
  });
  return pivots;
};

// Poses every pivot for `time` in milliseconds. Pivots start out of step with their neighbours, by position.
export const animatePivots = (pivots: Object3D[], time: number) => {
  pivots.forEach((pivot) => {
    const rest = pivot.userData.rest as Rest;
    const motion = pivot.userData.motion as Motion;
    const world = pivot.parent?.position;
    const phase = (world ? world.x * 1.7 + world.z * 0.9 : 0) + rest.position.x * 3.1 + rest.position.z * 2.3;
    const t = time / 1000 + phase;
    pivot.position.copy(rest.position);
    pivot.scale.copy(rest.scale);
    euler.set(0, 0, 0);
    if (motion === 'bob') {
      pivot.position.y += Math.sin(t * 1.6) * 0.022;
      euler.set(Math.sin(t * 1.3) * 0.025, 0, Math.sin(t * 1.1) * 0.03);
    } else if (motion === 'flicker') {
      const pulse = 1 + Math.sin(t * 11) * 0.08 + Math.sin(t * 17.3) * 0.05;
      pivot.scale.multiply(stretch.set(pulse, pulse * (1 + Math.sin(t * 8.7) * 0.1), pulse));
    } else if (motion === 'nod') {
      euler.set(0, 0, Math.sin(t * 1.7) * 0.24);
    } else if (motion === 'puff') {
      // Rises, swells, drifts with the wind and shrinks away before it starts again
      const cycle = (t * 0.32) % 1;
      const fade = cycle > 0.75 ? (1 - cycle) * 4 : 1;
      pivot.position.y += cycle * 0.32;
      pivot.position.x += cycle * 0.07;
      pivot.scale.multiplyScalar((0.55 + cycle * 0.9) * fade);
    } else if (motion === 'spin') {
      euler.set(t * 1.4, 0, 0);
    } else if (motion === 'sway') {
      euler.set(0, Math.sin(t * 1.9) * 0.1, Math.sin(t * 2.3) * 0.05);
    } else if (motion === 'turn') {
      euler.set(0, t * 0.35, 0);
    }
    pivot.quaternion.copy(rest.quaternion).multiply(turn.setFromEuler(euler));
  });
};
