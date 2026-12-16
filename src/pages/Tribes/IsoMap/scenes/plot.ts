// One plot up close: sixteen by sixteen tiles of painted ground on a cut-away slab of earth, or a block of clear sea,
// dressed with trees, rocks and snow, and the country's buildings, defenses and weapons standing on their footprints.
// Buildings under construction rise as the work progresses, with the rest of the building sketched in above them.

import {
  BoxGeometry,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Plane,
  Texture,
  Vector2,
  Vector3,
} from 'three';

import {Cell} from '../../mapGeometry';
import {palette} from '../../theme';
import {CellMark, FrameEdge, Highlights} from '../engine/highlights';
import {instanceModel, InstanceSet} from '../engine/instances';
import {disposeObject, IsoEngine} from '../engine/IsoEngine';
import {animatePivots, collectPivots} from '../engine/motion';
import {grainTexture, waterNormalTexture} from '../engine/textures';
import {joins, linksOf, Piece} from '../links';
import {modelFor} from '../models';
import {bakedGroup, BakedModel, bakeModel} from '../models/bake';
import {beam, chunk, group} from '../models/kit';
import {TILE_DECOR} from '../models/nature';
import {boxesInFront, PickBox} from '../picking';

import {hash, isDressed} from './dressing';
import {TERRAIN_COLORS} from './terrain';
import {GhostProblem, PlotEntity, PlotGhost, PlotMarks, PlotSceneData, REACH_COLOR, Rect, WORK_COLOR} from './types';

const SIZE = 16;
const TILE_DEPTH = 0.22;
const FLOOR = -0.94;
const STRATA = [
  {color: '#7a5a3c', from: -TILE_DEPTH, to: -0.47},
  {color: '#978f83', from: -0.47, to: -0.8},
  {color: '#5f5b56', from: -0.8, to: FLOOR},
];
const SEA_FLOOR = -0.62;
const PROBLEM_COLORS: Record<GhostProblem, string> = {
  ground: '#e0563f',
  occupied: '#e0563f',
  outside: '#e0563f',
  reserved: '#f0a93c',
  terrain: '#e0563f',
  vein: '#e0563f',
};
// A dark band beneath the hover, selection and footprint frames. The light frames alone nearly vanish on snow and
// pale grass; the band sets them off from light ground by at least 3:1. It reaches that only where it covers whole
// pixels, so when the map is zoomed out it reaches further than 0.03 tiles, to stay at least a pixel and a half wide
// on screen.
const FRAME_EDGE: FrameEdge = {color: palette.ink, opacity: 0.85, pixels: 1.5, width: 0.03};

// Everything on the plot stands back this far from the edges of its footprint, so a strip of the plot's own ground
// shows around it and neighbours never crowd each other. Walls and barricades fill their tile: they carry on into the
// next piece of their kind across the edge.
const MARGIN = 0.2;

const roomFor = (piece: {item: string; size: number}) =>
  joins(piece) ? 1 : Math.max(0.5, (piece.size - 2 * MARGIN) / piece.size);

// `parts`, drawn across a footprint `size` tiles wide, shrunk by `scale` about the footprint's middle
const standBack = (size: number, scale: number, ...parts: Object3D[]) => {
  const lot = new Group();
  lot.add(...parts);
  const inset = (size * (1 - scale)) / 2;
  lot.position.set(inset, 0, inset);
  lot.scale.setScalar(scale);
  return lot;
};

// The see-through paint of what is being placed: one for where it fits and one for where it does not
const ghostPaint = (color: string) => {
  const paint = new MeshStandardMaterial({
    color,
    depthWrite: true,
    flatShading: true,
    opacity: 0.78,
    roughness: 0.8,
    transparent: true,
  });
  // Every model in hand wears it, so it outlives each of them
  paint.userData.shared = true;
  return paint;
};

const tileKey = (x: number, y: number) => y * SIZE + x;

const tilesOf = (rect: Rect): CellMark[] =>
  Array.from({length: rect.d * rect.w}, (_, index) => ({
    h: 0,
    x: rect.x + (index % rect.w),
    y: rect.y + Math.floor(index / rect.w),
  }));

// Everything that decides how an entity is drawn. `links` are the sides on which a wall carries on into its neighbours.
const entityKey = (entity: PlotEntity, links: string) =>
  [entity.item, entity.x, entity.y, entity.size, entity.level, entity.status, entity.color, links].join(':');

// Timber scaffolding, drawn in one call: all round while a building goes up, along its front faces while it is
// upgraded. Stout poles, a rail at every lift, a plank walk at every other one, and a brace across each front face.
const scaffold = (size: number, height: number, front: boolean) => {
  const low = 0.1;
  const high = size - 0.1;
  const top = Math.max(0.5, height + 0.06);
  const corners = front
    ? [
        [high, low],
        [high, high],
        [low, high],
      ]
    : [
        [low, low],
        [high, low],
        [high, high],
        [low, high],
      ];
  // Each side from end to end; the two that face the default view come first
  const sides = [
    [low, high, high, high],
    [high, low, high, high],
    ...(front
      ? []
      : [
          [low, low, high, low],
          [low, low, low, high],
        ]),
  ];
  const parts: Object3D[] = corners.map(([x, z], index) =>
    chunk(0.07, top + (index % 2) * 0.06, 0.07, 'timber', x, 0, z, {radius: 0.016, seat: true}),
  );
  for (let index = 0; 0.36 + index * 0.4 < top; index += 1) {
    const lift = 0.36 + index * 0.4;
    sides.forEach(([x0, z0, x1, z1], side) => {
      const alongX = z0 === z1;
      parts.push(beam(0.045, 'woodLight', [x0, lift, z0], [x1, lift, z1], {depth: 0.04, radius: 0.01}));
      if (side < 2 && index % 2 === 1) {
        parts.push(
          chunk(
            alongX ? high - low - 0.1 : 0.1,
            0.024,
            alongX ? 0.1 : high - low - 0.1,
            'plank',
            alongX ? size / 2 : high - 0.06,
            lift + 0.022,
            alongX ? high - 0.06 : size / 2,
            {radius: 0.008, seat: true},
          ),
        );
      }
    });
  }
  parts.push(beam(0.04, 'wood', [low, 0.05, high + 0.01], [high, Math.min(top, 1.1), high + 0.01], {radius: 0.01}));
  parts.push(beam(0.04, 'wood', [high + 0.01, 0.05, high], [high + 0.01, Math.min(top, 1.1), low], {radius: 0.01}));
  return bakedGroup(bakeModel(group(...parts)));
};

// A see-through model of something that is yet to be placed
interface GhostBody {
  body: Group;
  height: number;
  key: string;
}

interface Placed {
  entity: PlotEntity;
  height: number;
  key: string;
  object: Group;
  pivots: Object3D[];
  // Clipping for a building going up: the built part below the cut and its sketch above it
  planes: null | {built: Plane; sketch: Plane};
}

export class PlotScene {
  private data: PlotSceneData | null = null;

  private decor = new Map<number, {index: number; set: InstanceSet}[]>();

  private decorHidden = new Set<number>();

  private engine: IsoEngine;

  private entities = new Map<number, Placed>();

  private ghostBodies: GhostBody[] = [];

  private ghostPaints = {fits: ghostPaint('#d4f2cf'), refused: ghostPaint('#f6c0b4')};

  private gridLines: LineSegments | null = null;

  private ground = new Group();

  private groundKey = '';

  private highlights: Highlights;

  private hover: Cell | null = null;

  private marks: PlotMarks = {ghost: null, mode: 'inspect', selected: null};

  private objects = new Group();

  private progress: Record<number, number> = {};

  private stopAnimation: (() => void) | null = null;

  private stopView: () => void;

  private water: Texture | null = null;

  constructor(engine: IsoEngine) {
    this.engine = engine;
    this.highlights = new Highlights(engine);
    engine.layers.terrain.add(this.ground);
    engine.layers.objects.add(this.objects);
    engine.setContentBounds({maxH: 2.2, maxX: SIZE + 1, maxY: SIZE + 1, minH: FLOOR, minX: -1, minY: -1});
    // What hides the target depends on where the camera stands
    this.stopView = engine.onView(() => this.updateFading());
  }

  dispose() {
    this.stopAnimation?.();
    this.stopAnimation = null;
    this.stopView();
    this.highlights.dispose();
    this.clearGhosts();
    this.ghostPaints.fits.dispose();
    this.ghostPaints.refused.dispose();
    this.entities.forEach((placed) => this.removeEntity(placed));
    this.entities.clear();
    disposeObject(this.ground);
    this.ground.clear();
    this.engine.layers.terrain.remove(this.ground);
    this.engine.layers.objects.remove(this.objects);
  }

  // Every standing object as a box, for picking objects directly and for finding what hides a tile
  pickBoxes(): PickBox[] {
    return Array.from(this.entities.values()).map(({entity, height}) => ({
      base: 0,
      id: entity.id,
      size: entity.size,
      top: Math.max(0.3, height),
      x: entity.x,
      y: entity.y,
    }));
  }

  setData(data: PlotSceneData) {
    this.data = data;
    let changed = false;
    const groundKey = `${data.plotId}:${data.sea}:${data.tiles.map((tile) => tile.terrain).join(',')}`;
    if (groundKey !== this.groundKey) {
      this.groundKey = groundKey;
      this.buildGround(data);
      changed = true;
    }
    if (this.syncEntities()) changed = true;
    if (this.applyProgress()) changed = true;
    this.syncAnimation();
    this.refresh();
    // A snapshot that brings nothing new keeps the shadows as they are
    if (changed) this.engine.invalidate();
  }

  setHover(cell: Cell | null) {
    this.hover = cell;
    this.drawHover();
    this.updateFading();
  }

  setMarks(marks: PlotMarks) {
    this.marks = marks;
    // A wall being placed beside other walls changes how they are drawn
    const changed = this.syncEntities();
    if (changed) {
      this.applyProgress();
      this.syncAnimation();
    }
    this.refresh();
    if (changed) this.engine.invalidate();
  }

  setProgress(progress: Record<number, number>) {
    this.progress = progress;
    if (this.applyProgress()) this.engine.invalidate();
  }

  private animate = (time: number) => {
    if (this.water) this.water.offset.set(time * 0.00002, time * 0.000013);
    this.entities.forEach(({pivots}) => animatePivots(pivots, time));
  };

  private applyProgress() {
    let changed = false;
    this.entities.forEach(({entity, height, planes}) => {
      if (!planes) return;
      const fraction = Math.min(1, Math.max(0, this.progress[entity.id] ?? 0));
      const cut = 0.05 + fraction * Math.max(0, height - 0.05);
      if (Math.abs(planes.built.constant - cut) > 1e-4) {
        planes.built.constant = cut;
        planes.sketch.constant = -cut;
        changed = true;
      }
    });
    return changed;
  }

  private buildGround(data: PlotSceneData) {
    disposeObject(this.ground);
    this.ground.clear();
    this.decor.clear();
    this.decorHidden.clear();
    this.water = null;
    const unit = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const matrix = new Matrix4();

    if (data.sea) {
      const bed = new Mesh(unit, new MeshStandardMaterial({color: '#d8c793', flatShading: true, roughness: 1}));
      bed.scale.set(SIZE, SEA_FLOOR - FLOOR, SIZE);
      bed.position.set(SIZE / 2, FLOOR, SIZE / 2);
      bed.receiveShadow = true;
      this.water = waterNormalTexture().clone();
      this.water.userData.shared = false;
      this.water.needsUpdate = true;
      this.water.repeat.set(3, 3);
      const sea = new Mesh(
        unit,
        new MeshStandardMaterial({
          color: '#3a8db0',
          metalness: 0.05,
          normalMap: this.water,
          normalScale: new Vector2(0.5, 0.5),
          opacity: 0.64,
          roughness: 0.24,
          transparent: true,
        }),
      );
      sea.scale.set(SIZE, -SEA_FLOOR, SIZE);
      sea.position.set(SIZE / 2, SEA_FLOOR, SIZE / 2);
      sea.receiveShadow = true;
      sea.renderOrder = 1;
      this.ground.add(bed, sea);
    } else {
      const tiles = new InstancedMesh(
        unit,
        new MeshStandardMaterial({flatShading: true, map: grainTexture(), roughness: 0.92}),
        data.tiles.length || 1,
      );
      data.tiles.forEach((tile, index) => {
        matrix.makeScale(1, TILE_DEPTH, 1);
        matrix.setPosition(tile.x + 0.5, -TILE_DEPTH, tile.y + 0.5);
        tiles.setMatrixAt(index, matrix);
        const color = new Color(TERRAIN_COLORS[tile.terrain] ?? TERRAIN_COLORS.grass);
        tiles.setColorAt(index, color.offsetHSL(0, 0, (hash(data.plotId, tile.x, tile.y) - 0.5) * 0.045));
      });
      tiles.count = data.tiles.length;
      tiles.receiveShadow = true;
      tiles.castShadow = true;
      STRATA.forEach(({color, from, to}) => {
        const layer = new Mesh(unit, new MeshStandardMaterial({color, flatShading: true, roughness: 1}));
        layer.scale.set(SIZE, from - to, SIZE);
        layer.position.set(SIZE / 2, to, SIZE / 2);
        layer.receiveShadow = true;
        this.ground.add(layer);
      });
      this.ground.add(tiles);
    }

    // Tile lines, faint while looking and clearer while placing
    const positions: number[] = [];
    for (let line = 0; line <= SIZE; line += 1) {
      positions.push(line, 0.004, 0, line, 0.004, SIZE, 0, 0.004, line, SIZE, 0.004, line);
    }
    const lines = new BufferGeometry();
    lines.setAttribute('position', new Float32BufferAttribute(positions, 3));
    this.gridLines = new LineSegments(
      lines,
      new LineBasicMaterial({color: data.sea ? '#e8f6f8' : '#1d3426', opacity: 0.14, transparent: true}),
    );
    this.gridLines.renderOrder = 2;
    this.ground.add(this.gridLines);

    // Dressing on the tiles that carry any: one seeded variant per tile, turned a random quarter
    const sets = new Map<string, {builder: () => Group; tiles: number[]; matrices: Matrix4[]}>();
    data.tiles.forEach((tile) => {
      const variants = TILE_DECOR[tile.terrain];
      if (!variants?.length || !isDressed(data.plotId, tile.terrain, tile.x, tile.y)) return;
      const pick = Math.floor(hash(data.plotId, tile.x * 3 + 1, tile.y * 7 + 2) * variants.length);
      const turn = Math.floor(hash(tile.x, tile.y, data.plotId) * 4) * (Math.PI / 2);
      const key = `${tile.terrain}:${pick}`;
      const entry = sets.get(key) ?? {
        builder: () => variants[pick]({color: '#ffffff', level: 1, seed: pick, size: 1}),
        matrices: [],
        tiles: [],
      };
      entry.matrices.push(
        new Matrix4()
          .makeTranslation(tile.x + 0.5, 0, tile.y + 0.5)
          .multiply(new Matrix4().makeRotationY(turn))
          .multiply(new Matrix4().makeTranslation(-0.5, 0, -0.5)),
      );
      entry.tiles.push(tileKey(tile.x, tile.y));
      sets.set(key, entry);
    });
    sets.forEach(({builder, matrices, tiles: keys}) => {
      const model = bakeModel(builder());
      const set = instanceModel(model, matrices, true);
      this.ground.add(set.group);
      keys.forEach((key, index) => this.decor.set(key, [...(this.decor.get(key) ?? []), {index, set}]));
    });
  }

  private clearGhosts() {
    this.ghostBodies.forEach((entry) => this.removeGhost(entry));
    this.ghostBodies = [];
    ['ghost-ok', 'ghost-bad', 'ghost-reserved', 'ghost-frame', 'ghost-refused'].forEach((name) =>
      this.highlights.clear(name),
    );
  }

  // Everything in hand: what follows the pointer and, where several things are placed or moved together, the rest.
  // A model that only moved is used again, so following the pointer builds nothing.
  private drawGhosts() {
    const ghosts = this.ghosts();
    if (!ghosts.length) {
      this.clearGhosts();
      return;
    }
    const spare = this.ghostBodies;
    const models = new Map<string, BakedModel>();
    const pieces = this.pieces();
    this.ghostBodies = ghosts.map((ghost) => {
      const key = `${ghost.item}:${ghost.size}:${ghost.color}:${linksOf(ghost, pieces)}`;
      const at = spare.findIndex((entry) => entry.key === key);
      const entry = at < 0 ? this.ghostBody(ghost, key, models) : spare.splice(at, 1)[0];
      const paint = ghost.valid ? this.ghostPaints.fits : this.ghostPaints.refused;
      entry.body.traverse((child) => {
        const mesh = child as Mesh;
        if (mesh.isMesh) mesh.material = paint;
      });
      entry.body.position.set(ghost.x, 0, ghost.y);
      return entry;
    });
    spare.forEach((entry) => this.removeGhost(entry));

    const cells = ghosts.flatMap((ghost) => ghost.cells);
    const at = (list: Cell[]): CellMark[] => list.map(({x, y}) => ({h: 0, x, y}));
    this.highlights.fill('ghost-ok', at(cells.filter((cell) => !cell.problem)), {
      color: '#8fe39a',
      inset: 0.04,
      onTop: true,
      opacity: 0.42,
    });
    this.highlights.fill('ghost-reserved', at(cells.filter((cell) => cell.problem === 'reserved')), {
      color: PROBLEM_COLORS.reserved,
      inset: 0.04,
      onTop: true,
      opacity: 0.85,
      pattern: 'stripes',
    });
    this.highlights.fill('ghost-bad', at(cells.filter((cell) => cell.problem && cell.problem !== 'reserved')), {
      color: PROBLEM_COLORS.occupied,
      inset: 0.04,
      onTop: true,
      opacity: 0.85,
      pattern: 'hatch',
    });
    [true, false].forEach((valid) =>
      this.highlights.frame(
        valid ? 'ghost-frame' : 'ghost-refused',
        ghosts
          .filter((ghost) => ghost.valid === valid)
          .map((ghost) => ({d: ghost.size, h: 0, w: ghost.size, x: ghost.x, y: ghost.y})),
        {
          color: valid ? '#9ef0a8' : '#ff8f7a',
          edge: FRAME_EDGE,
          onTop: true,
          part: 'footprint',
          width: 0.07,
        },
      ),
    );
  }

  // The hover frame is also the keyboard cursor
  private drawHover() {
    const cell = this.hover;
    if (!cell || this.marks.mode === 'place') {
      this.highlights.clear('hover');
      return;
    }
    const rect = this.rectAt(cell);
    this.highlights.frame('hover', [{...rect, h: 0}], {
      color: '#ffffff',
      edge: FRAME_EDGE,
      onTop: true,
      opacity: 0.95,
      part: 'cursor',
      width: 0.05,
    });
  }

  // `models` keeps what was baked for this drawing, so a row of the same wall is baked once
  private ghostBody(ghost: PlotGhost, key: string, models: Map<string, BakedModel>): GhostBody {
    let model = models.get(key);
    if (!model) {
      const links = key.slice(key.lastIndexOf(':') + 1);
      model = bakeModel(modelFor(ghost.item)({color: ghost.color, level: 1, links, seed: 1, size: ghost.size}));
      models.set(key, model);
    }
    const scale = roomFor(ghost);
    const body = new Group();
    body.add(standBack(ghost.size, scale, bakedGroup(model)));
    body.traverse((child) => {
      const mesh = child as Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.renderOrder = 4;
    });
    this.objects.add(body);
    return {body, height: model.height * scale, key};
  }

  private ghosts(): PlotGhost[] {
    const {ghost, ghosts = [], mode} = this.marks;
    if (mode !== 'place') return [];
    return ghost ? [ghost, ...ghosts] : ghosts;
  }

  // What a wall can join: everything standing on the plot and, while spots are being chosen for more, those too
  // wherever they fit, so the walls around them already show the join
  private pieces(): Piece[] {
    return [...(this.data?.entities ?? []), ...this.ghosts().filter((ghost) => ghost.valid)];
  }

  private placeEntity(entity: PlotEntity, links: string): Placed {
    const model: BakedModel = bakeModel(
      modelFor(entity.item)({color: entity.color, level: entity.level, links, seed: entity.id, size: entity.size}),
    );
    const object = new Group();
    const body = bakedGroup(model);
    const scale = roomFor(entity);
    // Clipping planes cut in world space, so the cut follows the height the building has once shrunk
    const height = model.height * scale;
    const lot = standBack(entity.size, scale, body);
    object.add(lot);
    object.position.set(entity.x, 0, entity.y);
    object.userData.entityId = entity.id;
    let planes: Placed['planes'] = null;

    if (entity.status === 'constructing') {
      const clip = {built: new Plane(new Vector3(0, -1, 0), 0.05), sketch: new Plane(new Vector3(0, 1, 0), -0.05)};
      planes = clip;
      const built = new Map<Material, Material>();
      body.traverse((child) => {
        const mesh = child as Mesh;
        if (!mesh.isMesh) return;
        const original = mesh.material as Material;
        let clipped = built.get(original);
        if (!clipped) {
          clipped = original.clone();
          clipped.clippingPlanes = [clip.built];
          clipped.clipShadows = true;
          // A clone copies the shared paint's mark too; this copy is the site's own and goes when the site does
          clipped.userData.shared = false;
          built.set(original, clipped);
        }
        mesh.material = clipped;
      });
      const sketch = bakedGroup(model);
      const outline = new MeshBasicMaterial({
        clippingPlanes: [clip.sketch],
        color: '#fff4d6',
        depthWrite: false,
        opacity: 0.24,
        toneMapped: false,
        transparent: true,
      });
      sketch.traverse((child) => {
        const mesh = child as Mesh;
        if (!mesh.isMesh) return;
        mesh.material = outline;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
      });
      lot.add(sketch, scaffold(entity.size, model.height, false));
    } else if (entity.status === 'upgrading') {
      lot.add(scaffold(entity.size, model.height, true));
    }
    this.objects.add(object);
    return {entity, height, key: entityKey(entity, links), object, pivots: collectPivots(body), planes};
  }

  // The selected or hovered outline covers a whole building when the tile is part of one
  private rectAt(cell: Cell): Rect {
    const entity = Array.from(this.entities.values()).find(
      ({entity: placed}) =>
        cell.x >= placed.x && cell.x < placed.x + placed.size && cell.y >= placed.y && cell.y < placed.y + placed.size,
    )?.entity;
    return entity ? {d: entity.size, w: entity.size, x: entity.x, y: entity.y} : {d: 1, w: 1, x: cell.x, y: cell.y};
  }

  // Draws everything that depends on the marks, the entities and the hover together
  private refresh() {
    if (!this.data) return;
    const constructing = Array.from(this.entities.values())
      .map(({entity}) => entity)
      .filter((entity) => entity.status === 'constructing');
    const reserved: CellMark[] = [];
    constructing.forEach((entity) => {
      for (let dy = 0; dy < entity.size; dy += 1) {
        for (let dx = 0; dx < entity.size; dx += 1) reserved.push({h: 0, x: entity.x + dx, y: entity.y + dy});
      }
    });
    this.highlights.fill('reserved', reserved, {color: '#e6aa3c', inset: 0.03, opacity: 0.55, pattern: 'stripes'});

    const {box, group: together = [], selected} = this.marks;
    this.highlights.frame(
      'selected',
      (selected ? [selected, ...together] : together).map((rect) => ({...rect, h: 0})),
      {color: palette.goldBright, edge: FRAME_EDGE, onTop: true, pulse: true, width: 0.08},
    );
    // The box a drag draws to select what stands in it
    this.highlights.fill('box-ground', box ? tilesOf(box) : [], {color: palette.white, onTop: true, opacity: 0.16});
    this.highlights.frame('box', box ? [{...box, h: 0}] : [], {
      color: palette.white,
      edge: FRAME_EDGE,
      onTop: true,
      width: 0.07,
    });

    // What the key under the map points at is lit and outlined, and shows through whatever stands on it
    const shown = this.marks.shown ?? [];
    if (shown.length) {
      this.highlights.fill('shown-ground', shown.flatMap(tilesOf), {color: palette.white, opacity: 0.2});
      this.highlights.frame(
        'shown',
        shown.map((rect) => ({...rect, h: 0})),
        {color: palette.white, edge: FRAME_EDGE, onTop: true, width: 0.09},
      );
    } else {
      this.highlights.clear('shown-ground');
      this.highlights.clear('shown');
    }

    // The ground a production building works is lit tile by tile, so a player sees what a spot is worth
    this.highlights.fill(
      'work',
      (this.marks.work ?? []).map((cell) => ({...cell, h: 0})),
      {color: WORK_COLOR, inset: 0.07, onTop: true, opacity: 0.5},
    );
    // Where wagons reach is one outline round all of it
    this.highlights.frame(
      'reach',
      (this.marks.reach ?? []).map((rect) => ({...rect, h: 0})),
      {color: REACH_COLOR, edge: FRAME_EDGE, onTop: true, width: 0.07},
    );

    if (this.gridLines) {
      (this.gridLines.material as LineBasicMaterial).opacity = this.marks.mode === 'place' ? 0.34 : 0.14;
    }
    this.drawGhosts();
    this.drawHover();
    this.updateDecor();
    this.updateFading();
    this.engine.requestRender();
  }

  private removeEntity(placed: Placed) {
    this.objects.remove(placed.object);
    disposeObject(placed.object);
  }

  private removeGhost({body}: GhostBody) {
    this.objects.remove(body);
    disposeObject(body);
  }

  // Water and moving parts are animated only while the plot has some, so a still plot is drawn once and then left
  // alone until something changes
  private syncAnimation() {
    const moving = !!this.water || Array.from(this.entities.values()).some(({pivots}) => pivots.length > 0);
    if (moving && !this.stopAnimation) this.stopAnimation = this.engine.addAnimator(this.animate);
    else if (!moving && this.stopAnimation) {
      this.stopAnimation();
      this.stopAnimation = null;
    }
  }

  // Brings the standing objects in line with the data and with what each wall now joins. Says whether any changed.
  private syncEntities() {
    if (!this.data) return false;
    let changed = false;
    const pieces = this.pieces();
    const wanted = new Map(this.data.entities.map((entity) => [entity.id, {entity, links: linksOf(entity, pieces)}]));
    this.entities.forEach((placed, id) => {
      const next = wanted.get(id);
      if (!next || entityKey(next.entity, next.links) !== placed.key) {
        this.removeEntity(placed);
        this.entities.delete(id);
        changed = true;
      }
    });
    wanted.forEach(({entity, links}, id) => {
      if (this.entities.has(id)) return;
      this.entities.set(id, this.placeEntity(entity, links));
      changed = true;
    });
    return changed;
  }

  // Dressing never grows through a building, nor through the footprint being placed
  private updateDecor() {
    const hidden = new Set<number>();
    this.entities.forEach(({entity}) => {
      for (let dy = 0; dy < entity.size; dy += 1) {
        for (let dx = 0; dx < entity.size; dx += 1) hidden.add(tileKey(entity.x + dx, entity.y + dy));
      }
    });
    this.ghosts().forEach((ghost) => ghost.cells.forEach(({x, y}) => hidden.add(tileKey(x, y))));
    let changed = false;
    new Set([...Array.from(hidden), ...Array.from(this.decorHidden)]).forEach((key) => {
      const show = !hidden.has(key);
      if (show === !this.decorHidden.has(key)) return;
      this.decor.get(key)?.forEach(({index, set}) => set.setVisible(index, show));
      changed = true;
    });
    if (changed) this.engine.invalidate();
    this.decorHidden = hidden;
  }

  // X-ray: whatever stands in front of the hovered tile, the selection or the footprint being placed is drawn faint
  private updateFading() {
    if (!this.data) return;
    const ghost = this.marks.mode === 'place' ? this.marks.ghost : null;
    let target: Rect | null = null;
    let height = 0.4;
    if (ghost) {
      target = {d: ghost.size, w: ghost.size, x: ghost.x, y: ghost.y};
      height = Math.max(height, this.ghostBodies[0]?.height ?? 0.6);
    } else if (this.hover) target = this.rectAt(this.hover);
    else if (this.marks.selected) target = this.marks.selected;

    const fade = new Set<number>();
    if (target) {
      const {d, w, x, y} = target;
      const boxes = this.pickBoxes().filter(
        (candidate) =>
          !(
            candidate.x < x + w &&
            candidate.x + candidate.size > x &&
            candidate.y < y + d &&
            candidate.y + candidate.size > y
          ),
      );
      const samples: {h: number; x: number; y: number}[] = [];
      [0.12, 0.5, 0.88].forEach((u) =>
        [0.12, 0.5, 0.88].forEach((v) => {
          samples.push({h: 0, x: x + w * u, y: y + d * v});
        }),
      );
      samples.push({h: height, x: x + w / 2, y: y + d / 2});
      samples.forEach((point) =>
        boxesInFront(this.engine.view, this.engine.viewport, point, boxes).forEach((id) => fade.add(id)),
      );
    }
    const faded: Group[] = [];
    fade.forEach((id) => {
      const placed = this.entities.get(id);
      if (placed) faded.push(placed.object);
    });
    this.engine.fade(faded);
  }
}
