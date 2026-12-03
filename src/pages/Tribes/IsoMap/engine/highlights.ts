// Flat marks painted on the plot's ground: hover and selection frames, placement footprints, and reserved or blocked
// tiles. Marks are unlit so their colours mean the same thing in sun and in shadow, and the ones that must never hide
// behind a building are drawn on top of everything. A mark keeps its mesh and material once it has been drawn and
// only its numbers change after that, so following the pointer or zooming never compiles a shader.

import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Texture,
} from 'three';

import type {IsoEngine} from './IsoEngine';
import {edgeReach, FramePart, framePositions, FrameRect, LIFT, markOrder, pulseStrength} from './marks';
import {hatchTexture, stripeTexture} from './textures';

export interface CellMark {
  x: number;
  y: number;
  // Height of the cell's top face
  h: number;
}

export interface FillStyle {
  color: string;
  inset?: number;
  onTop?: boolean;
  opacity: number;
  pattern?: 'hatch' | 'solid' | 'stripes';
  pulse?: boolean;
}

export interface FrameEdge {
  color: string;
  opacity: number;
  // The least the band shows past each side of the frame on screen, in pixels, however far the view is zoomed out
  pixels: number;
  // How far the band reaches past each side of the frame, in tiles
  width: number;
}

export interface FrameStyle {
  color: string;
  // A band drawn beneath the frame and a little past both of its sides, so a light frame stands out on light ground
  edge?: FrameEdge;
  onTop?: boolean;
  opacity?: number;
  // What the frame shows, which decides how it stacks over frames it lies on
  part?: FramePart;
  pulse?: boolean;
  width: number;
}

// What a frame's band is drawn from, kept so the band can be drawn again for another zoom
interface EdgeShape {
  // How far the band reaches past the frame as drawn now, in tiles
  reach: number | null;
  rects: FrameRect[];
  style: FrameEdge;
  // The frame's own width
  width: number;
}

interface Mark {
  // The band beneath a frame, once the frame has had one
  edge: Mesh | null;
  edgeShape: EdgeShape | null;
  mesh: Mesh;
  // Full strength, which a pulse dims from
  opacity: number;
  pulse: boolean;
}

const fillMaterial = () =>
  new MeshBasicMaterial({
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    toneMapped: false,
    transparent: true,
  });

const flatPlane = () => {
  const geometry = new PlaneGeometry(1, 1);
  geometry.rotateX(-Math.PI / 2);
  return geometry;
};

// three works out the bounds it sorts see-through meshes by when it first draws them, and keeps them. A mark that
// moves drops them, or it would keep the place in the drawing order of wherever it was first drawn.
const forgetBounds = (owner: BufferGeometry | InstancedMesh) => {
  owner.boundingBox = null;
  owner.boundingSphere = null;
};

const patternFor = (pattern: FillStyle['pattern']): Texture | null => {
  if (pattern === 'hatch') return hatchTexture();
  if (pattern === 'stripes') return stripeTexture();
  return null;
};

const release = (mesh: Mesh) => {
  // Fills share one plane; only their instance buffers are their own
  if (mesh instanceof InstancedMesh) mesh.dispose();
  else mesh.geometry.dispose();
  (mesh.material as MeshBasicMaterial).dispose();
};

// Points a frame's mesh at new strips. The buffer is refilled in place while the frame keeps its number of
// rectangles, and replaced only when that number changes.
const reshape = (mesh: Mesh, positions: number[]) => {
  const current = mesh.geometry.attributes.position as BufferAttribute | undefined;
  if (current && current.array.length === positions.length) {
    current.array.set(positions);
    current.needsUpdate = true;
    forgetBounds(mesh.geometry);
    return;
  }
  mesh.geometry.dispose();
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3).setUsage(DynamicDrawUsage));
  mesh.geometry = geometry;
};

// The strips face up, so one pass with back faces culled draws them
const stripMesh = () => {
  const mesh = new Mesh(
    new BufferGeometry(),
    new MeshBasicMaterial({depthWrite: false, toneMapped: false, transparent: true}),
  );
  mesh.frustumCulled = false;
  return mesh;
};

// Colours a mark's mesh, puts it in its place in the drawing order and shows it. Depth testing is drawing state, not
// part of the shader, so switching it is free.
const tint = (mesh: Mesh, color: string, onTop: boolean, renderOrder: number) => {
  const material = mesh.material as MeshBasicMaterial;
  material.color.set(color);
  material.depthTest = !onTop;
  mesh.renderOrder = renderOrder;
  mesh.visible = true;
};

export class Highlights {
  private engine: IsoEngine;

  private group = new Group();

  private marks = new Map<string, Mark>();

  private plane = flatPlane();

  private stopAnimation: (() => void) | null = null;

  private stopView: () => void;

  constructor(engine: IsoEngine) {
    this.engine = engine;
    this.group.name = 'highlights';
    engine.layers.overlays.add(this.group);
    // How far a band reaches in tiles depends on the zoom
    this.stopView = engine.onView(this.handleView);
  }

  // Hides a mark. Its mesh and material stay for the next time it is drawn.
  clear(name: string) {
    const mark = this.marks.get(name);
    if (!mark?.mesh.visible) return;
    mark.mesh.visible = false;
    if (mark.edge) mark.edge.visible = false;
    this.syncAnimation();
    this.engine.requestRender();
  }

  dispose() {
    this.stopAnimation?.();
    this.stopAnimation = null;
    this.stopView();
    this.marks.forEach(({edge, mesh}) => {
      release(mesh);
      if (edge) release(edge);
    });
    this.marks.clear();
    this.group.clear();
    this.plane.dispose();
    this.engine.layers.overlays.remove(this.group);
  }

  fill(name: string, cells: CellMark[], style: FillStyle) {
    if (!cells.length) {
      this.clear(name);
      return;
    }
    const mark = this.fillMark(name, cells.length);
    const mesh = mark.mesh as InstancedMesh;
    const inset = style.inset ?? 0;
    const matrix = new Matrix4();
    cells.forEach(({h, x, y}, index) => {
      matrix.makeScale(1 - inset * 2, 1, 1 - inset * 2);
      matrix.setPosition(x + 0.5, h + LIFT, y + 0.5);
      mesh.setMatrixAt(index, matrix);
    });
    mesh.count = cells.length;
    mesh.instanceMatrix.needsUpdate = true;
    forgetBounds(mesh);
    const material = mesh.material as MeshBasicMaterial;
    const pattern = patternFor(style.pattern);
    // Drawing with a pattern and without one are two shaders, and the material keeps each once it is compiled
    if (!material.alphaMap !== !pattern) material.needsUpdate = true;
    material.alphaMap = pattern;
    const onTop = !!style.onTop;
    tint(mesh, style.color, onTop, markOrder('fill', onTop));
    this.show(mark, style.opacity, !!style.pulse);
  }

  frame(name: string, rects: FrameRect[], style: FrameStyle) {
    if (!rects.length) {
      this.clear(name);
      return;
    }
    const onTop = !!style.onTop;
    const mark = this.frameMark(name);
    reshape(mark.mesh, framePositions(rects, style.width));
    tint(mark.mesh, style.color, onTop, markOrder(style.part ?? 'frame', onTop));
    const {edge} = style;
    if (edge) {
      if (!mark.edge) {
        mark.edge = stripMesh();
        this.group.add(mark.edge);
      }
      mark.edgeShape = {reach: null, rects, style: edge, width: style.width};
      this.shapeEdge(mark.edge, mark.edgeShape);
      tint(mark.edge, edge.color, onTop, markOrder('edge', onTop));
      (mark.edge.material as MeshBasicMaterial).opacity = edge.opacity;
    } else {
      if (mark.edge) mark.edge.visible = false;
      mark.edgeShape = null;
    }
    this.show(mark, style.opacity ?? 1, !!style.pulse);
  }

  // A fill mark with room for `count` cells. When it has too little, a larger mesh takes over its material, so the
  // shader stays compiled.
  private fillMark(name: string, count: number) {
    let mark = this.marks.get(name);
    const current = mark?.mesh as InstancedMesh | undefined;
    if (mark && current && current.instanceMatrix.count >= count) return mark;
    const material = (current?.material as MeshBasicMaterial | undefined) ?? fillMaterial();
    const mesh = new InstancedMesh(this.plane, material, Math.max(count, (current?.instanceMatrix.count ?? 4) * 2));
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    if (mark && current) {
      this.group.remove(current);
      current.dispose();
      mark.mesh = mesh;
    } else {
      mark = {edge: null, edgeShape: null, mesh, opacity: 1, pulse: false};
      this.marks.set(name, mark);
    }
    this.group.add(mesh);
    return mark;
  }

  private frameMark(name: string) {
    let mark = this.marks.get(name);
    if (!mark) {
      mark = {edge: null, edgeShape: null, mesh: stripMesh(), opacity: 1, pulse: false};
      this.group.add(mark.mesh);
      this.marks.set(name, mark);
    }
    return mark;
  }

  // Zooming in or out changes how far a band has to reach in tiles to keep its width on screen
  private handleView = () => {
    let changed = false;
    this.marks.forEach(({edge, edgeShape}) => {
      if (edge?.visible && edgeShape && this.shapeEdge(edge, edgeShape)) changed = true;
    });
    if (changed) this.engine.requestRender();
  };

  // Fits a frame's band to the current zoom. Returns whether the band had to change.
  private shapeEdge(mesh: Mesh, shape: EdgeShape) {
    const {pixels, width} = shape.style;
    const reach = edgeReach(width, pixels, this.engine.view.zoom, this.engine.renderer.getPixelRatio());
    if (reach === shape.reach) return false;
    shape.reach = reach;
    reshape(mesh, framePositions(shape.rects, shape.width + reach * 2, reach));
    return true;
  }

  // Sets how strongly a mark shows. A pulsing mark drawn again at the same strength stays where its pulse has got to,
  // rather than flashing to full strength.
  private show(mark: Mark, opacity: number, pulse: boolean) {
    if (!pulse || !mark.pulse || mark.opacity !== opacity) (mark.mesh.material as MeshBasicMaterial).opacity = opacity;
    mark.opacity = opacity;
    mark.pulse = pulse;
    this.syncAnimation();
    this.engine.requestRender();
  }

  // The selection pulses gently while it is shown; nothing moves when the player prefers reduced motion
  private syncAnimation() {
    const pulsing = Array.from(this.marks.values()).some(({mesh, pulse}) => pulse && mesh.visible);
    if (pulsing && !this.stopAnimation) {
      this.stopAnimation = this.engine.addAnimator((time) => {
        const strength = pulseStrength(time);
        this.marks.forEach(({mesh, opacity, pulse}) => {
          if (pulse && mesh.visible) (mesh.material as MeshBasicMaterial).opacity = opacity * strength;
        });
      });
    } else if (!pulsing && this.stopAnimation) {
      this.stopAnimation();
      this.stopAnimation = null;
    }
  }
}
