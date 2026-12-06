// Many copies of one baked model in a few draw calls: one instanced mesh per paint. Moving parts are drawn at rest,
// which suits terrain dressing.

import {Group, InstancedMesh, Matrix4} from 'three';

import {BakedModel} from '../models/bake';

const placed = new Matrix4();

export interface InstanceSet {
  group: Group;
  // Hides or shows one copy without rebuilding the set
  setVisible: (index: number, visible: boolean) => void;
}

export const instanceModel = (model: BakedModel, matrices: Matrix4[], shadows = true): InstanceSet => {
  const group = new Group();
  const parts = [
    ...model.parts.map((part) => ({...part, matrix: null as Matrix4 | null})),
    ...model.motions.flatMap(({matrix, parts: moving}) => moving.map((part) => ({...part, matrix}))),
  ];
  const meshes = parts.map(({geometry, material, matrix}) => {
    const mesh = new InstancedMesh(geometry, material, Math.max(1, matrices.length));
    mesh.count = matrices.length;
    matrices.forEach((base, index) => {
      mesh.setMatrixAt(index, matrix ? placed.multiplyMatrices(base, matrix) : base);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = shadows;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
    return {matrix, mesh};
  });
  const hidden = new Matrix4().makeScale(0, 0, 0);
  const setVisible = (index: number, visible: boolean) => {
    meshes.forEach(({matrix, mesh}) => {
      if (!visible) mesh.setMatrixAt(index, hidden);
      else mesh.setMatrixAt(index, matrix ? placed.multiplyMatrices(matrices[index], matrix) : matrices[index]);
      mesh.instanceMatrix.needsUpdate = true;
    });
  };
  return {group, setVisible};
};
