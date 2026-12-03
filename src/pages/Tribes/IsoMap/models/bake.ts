// A model is written as many small kit parts. Before it goes on the map its parts are merged into one mesh per
// material, so a plot full of buildings costs a few draw calls per building instead of dozens. Parts marked with a
// motion stay a separate pivot so the map can move them.

import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Material,
  Matrix3,
  Matrix4,
  Mesh,
  Object3D,
  Vector3,
} from 'three';

import type {Motion} from './kit';

export interface BakedPart {
  geometry: BufferGeometry;
  material: Material;
}

export interface BakedMotion {
  motion: Motion;
  // The pivot's transform relative to the model
  matrix: Matrix4;
  parts: BakedPart[];
}

export interface BakedModel {
  height: number;
  motions: BakedMotion[];
  parts: BakedPart[];
}

type Buckets = Map<Material, {normals: number[]; positions: number[]}>;

const collect = (
  object: Object3D,
  inverse: Matrix4,
  buckets: Buckets,
  motions: {object: Object3D; motion: Motion}[],
  root: Object3D,
) => {
  if (object !== root && object.userData.motion) {
    motions.push({motion: object.userData.motion, object});
    return;
  }
  const mesh = object as Mesh;
  if (mesh.isMesh && !Array.isArray(mesh.material)) {
    const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
    if (!source.getAttribute('normal')) source.computeVertexNormals();
    const local = new Matrix4().multiplyMatrices(inverse, mesh.matrixWorld);
    const normalMatrix = new Matrix3().getNormalMatrix(local);
    const bucket = buckets.get(mesh.material) ?? {normals: [], positions: []};
    const positions = source.getAttribute('position');
    const normals = source.getAttribute('normal');
    const position = new Vector3();
    const normal = new Vector3();
    for (let index = 0; index < positions.count; index += 1) {
      position.fromBufferAttribute(positions, index).applyMatrix4(local);
      normal.fromBufferAttribute(normals, index).applyMatrix3(normalMatrix).normalize();
      bucket.positions.push(position.x, position.y, position.z);
      bucket.normals.push(normal.x, normal.y, normal.z);
    }
    if (source !== mesh.geometry) source.dispose();
    buckets.set(mesh.material, bucket);
  }
  object.children.forEach((child) => collect(child, inverse, buckets, motions, root));
};

const finish = (buckets: Buckets): BakedPart[] =>
  Array.from(buckets.entries()).map(([material, {normals, positions}]) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return {geometry, material};
  });

// Merges every mesh under `root` by material, in the root's own coordinates, keeping moving parts apart
export const bakeModel = (root: Object3D): BakedModel => {
  root.updateMatrixWorld(true);
  const inverse = new Matrix4().copy(root.matrixWorld).invert();
  const buckets: Buckets = new Map();
  const found: {object: Object3D; motion: Motion}[] = [];
  collect(root, inverse, buckets, found, root);
  const parts = finish(buckets);
  const motions = found.map(({motion, object}) => {
    const pivotInverse = new Matrix4().copy(object.matrixWorld).invert();
    const pivotBuckets: Buckets = new Map();
    const nested: {object: Object3D; motion: Motion}[] = [];
    // Nested motions move with their parent; they are baked into it
    const walk = (child: Object3D) => collect(child, pivotInverse, pivotBuckets, nested, child);
    object.children.forEach(walk);
    nested.forEach((entry) => entry.object.children.forEach(walk));
    return {
      matrix: new Matrix4().multiplyMatrices(inverse, object.matrixWorld),
      motion,
      parts: finish(pivotBuckets),
    };
  });
  const height = [...parts, ...motions.flatMap((entry) => entry.parts)].reduce((top, {geometry}) => {
    geometry.computeBoundingBox();
    return Math.max(top, geometry.boundingBox?.max.y ?? 0);
  }, 0);
  const motionHeight = motions.reduce((top, entry) => {
    const lifted = entry.parts.reduce((value, {geometry}) => {
      const box = geometry.boundingBox?.clone().applyMatrix4(entry.matrix);
      return Math.max(value, box?.max.y ?? 0);
    }, 0);
    return Math.max(top, lifted);
  }, 0);
  return {height: Math.max(height, motionHeight), motions, parts};
};

const meshes = (parts: BakedPart[]) =>
  parts.map(({geometry, material}) => {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  });

// The baked model as meshes, with each moving part on a pivot named by its motion
export const bakedGroup = (model: BakedModel) => {
  const group = new Group();
  meshes(model.parts).forEach((mesh) => group.add(mesh));
  model.motions.forEach(({matrix, motion, parts}) => {
    const pivot = new Group();
    matrix.decompose(pivot.position, pivot.quaternion, pivot.scale);
    pivot.userData.motion = motion;
    pivot.userData.rest = {
      position: pivot.position.clone(),
      quaternion: pivot.quaternion.clone(),
      scale: pivot.scale.clone(),
    };
    meshes(parts).forEach((mesh) => {
      // Shadows are drawn again only when the plot changes, not as parts move, so a moving part's shadow would stay
      // in one pose and then jump. Only a bobbing hull keeps its shadow: it barely moves, and without it a boat or a
      // galley would cast none at all.
      if (motion !== 'bob') mesh.castShadow = false;
      pivot.add(mesh);
    });
    group.add(pivot);
  });
  return group;
};
