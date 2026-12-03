// The WebGL side of the plot map: one renderer, an orthographic camera that follows the shared projection, a warm sun
// with soft shadows and a cool sky fill. The plot scene adds its content to three layers. The engine renders only when
// something changed, plus a gentle frame rate while something on the plot moves.

import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  Material,
  Mesh,
  Object3D,
  OrthographicCamera,
  PCFShadowMap,
  Scene,
  SRGBColorSpace,
  Texture,
  WebGLRenderer,
} from 'three';

import {FrameSize} from '../../mapGeometry';
import {releaseKit} from '../models/kit';
import {Bounds, cameraDirection, IsoView} from '../projection';

import {sameSunPose, SunPose, sunPose} from './sun';

// Ambient motion (water, smoke and flames, turning wheels, the selection's pulse) is drawn at this rate; pointer
// feedback always renders on the next frame
const AMBIENT_FRAME_MS = 1000 / 30;
const CAMERA_DISTANCE = 120;
const FADED_OPACITY = 0.28;

// Engines alive right now. The kit's shared paints keep a hold on every renderer that ever drew them, so they are let
// go when the last engine closes, and the next map paints with fresh ones.
let liveEngines = 0;

export type Animator = (time: number) => void;

export interface EngineOptions {
  reducedMotion?: boolean;
  shadowMapSize?: number;
}

const disposeMaterial = (material: Material) => {
  Object.values(material).forEach((value) => {
    if (value instanceof Texture && !value.userData.shared) value.dispose();
  });
  material.dispose();
};

// Frees what a subtree created for itself. Shared kit geometry, materials and textures are marked `userData.shared`
// and stay. A faded mesh wears the engine's see-through copy, which the engine frees itself; the mesh's own material
// is the one it put aside.
export const disposeObject = (object: Object3D) => {
  object.traverse((child) => {
    const mesh = child as Mesh;
    if ((child as InstancedMesh).isInstancedMesh) (child as InstancedMesh).dispose();
    if (mesh.geometry && !mesh.geometry.userData.shared) mesh.geometry.dispose();
    const own: Material | Material[] | undefined = mesh.userData.originalMaterial ?? mesh.material;
    ([] as Material[]).concat(own ?? []).forEach((material) => {
      if (!material.userData.shared) disposeMaterial(material);
    });
  });
};

export class IsoEngine {
  readonly camera = new OrthographicCamera(-1, 1, 1, -1, 1, CAMERA_DISTANCE * 3);

  readonly layers = {
    objects: new Group(),
    overlays: new Group(),
    terrain: new Group(),
  };

  readonly renderer: WebGLRenderer;

  readonly scene = new Scene();

  readonly sky: HemisphereLight;

  readonly sun: DirectionalLight;

  reducedMotion: boolean;

  view: IsoView = {centerX: 0, centerY: 0, rotation: 0, zoom: 1};

  viewport: FrameSize = {height: 1, width: 1};

  private active = true;

  private animators = new Set<Animator>();

  private contentBounds: Bounds | null = null;

  private disposed = false;

  // See-through copies for faded buildings, by the material each one copies
  private fadedMaterials = new Map<Material, Material>();

  private frame = 0;

  private lastAmbient = 0;

  private listeners = new Set<() => void>();

  private needsRender = true;

  private shadowsDirty = true;

  // Where the sun and its shadow camera stand
  private sunAt: SunPose | null = null;

  constructor(canvas: HTMLCanvasElement, {reducedMotion = false, shadowMapSize = 2048}: EngineOptions = {}) {
    this.reducedMotion = reducedMotion;
    // The default power preference lets a laptop with two graphics chips keep to its frugal one
    this.renderer = new WebGLRenderer({alpha: true, antialias: true, canvas});
    this.renderer.setClearColor(new Color('#000000'), 0);
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.localClippingEnabled = true;

    this.sky = new HemisphereLight('#e7f1ee', '#5c6b45', 1.35);
    this.sun = new DirectionalLight('#fff0d4', 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(shadowMapSize, shadowMapSize);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.015;
    this.sun.shadow.radius = 2.5;
    this.sun.shadow.intensity = 0.72;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 240;
    this.scene.add(this.sky, this.sun, this.sun.target);
    Object.values(this.layers).forEach((layer) => this.scene.add(layer));
    this.layers.overlays.renderOrder = 10;

    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
    liveEngines += 1;
  }

  addAnimator(animator: Animator) {
    this.animators.add(animator);
    this.requestRender();
    return () => {
      this.animators.delete(animator);
    };
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.cancelFrame();
    Object.values(this.layers).forEach((layer) => {
      disposeObject(layer);
      layer.clear();
    });
    this.fadedMaterials.forEach((faded, material) => {
      material.removeEventListener('dispose', this.handleMaterialDispose);
      faded.dispose();
    });
    this.fadedMaterials.clear();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.renderer.dispose();
    // Browsers keep only a handful of WebGL contexts alive; hand this one back right away
    this.renderer.forceContextLoss();
    liveEngines -= 1;
    // Freeing the shared paints lets go of every closed renderer still listening to them
    if (liveEngines === 0) releaseKit();
  }

  // Draws everything in `objects` see-through, so the ground behind tall buildings stays visible while it is targeted
  fade(objects: Object3D[]) {
    const wanted = new Set<Object3D>();
    objects.forEach((object) => object.traverse((child) => wanted.add(child)));
    let changed = false;
    this.layers.objects.traverse((child) => {
      const mesh = child as Mesh;
      if (!mesh.isMesh) return;
      const original: Material | undefined = mesh.userData.originalMaterial;
      if (wanted.has(mesh)) {
        if (original) return;
        const material = mesh.material as Material;
        mesh.userData.originalMaterial = material;
        mesh.userData.originalShadow = mesh.castShadow;
        mesh.material = this.fadedCopy(material);
        mesh.castShadow = false;
        changed = true;
      } else if (original) {
        mesh.material = original;
        mesh.castShadow = !!mesh.userData.originalShadow;
        delete mesh.userData.originalMaterial;
        delete mesh.userData.originalShadow;
        changed = true;
      }
    });
    // A faded building casts no shadow, so shadows are drawn again only when something faded or came back
    if (changed) this.invalidate();
  }

  // Content changed: shadows have to be drawn again
  invalidate() {
    this.shadowsDirty = true;
    this.requestRender();
  }

  // Notified after every view change, so the plot scene can work out again what stands in front of its target
  onView(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  requestRender() {
    this.needsRender = true;
    this.schedule();
  }

  setActive(active: boolean) {
    this.active = active;
    if (active) this.requestRender();
    else this.cancelFrame();
  }

  // The region shadows must cover, normally the whole map
  setContentBounds(bounds: Bounds) {
    this.contentBounds = bounds;
    this.updateSun();
    this.invalidate();
  }

  setSize(width: number, height: number, pixelRatio: number) {
    this.viewport = {height: Math.max(1, height), width: Math.max(1, width)};
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(this.viewport.width, this.viewport.height, false);
    this.applyView();
  }

  setView(view: IsoView) {
    this.view = view;
    this.applyView();
  }

  private applyView() {
    const {height, width} = this.viewport;
    const {centerX, centerY, rotation, zoom} = this.view;
    this.camera.left = -width / (2 * zoom);
    this.camera.right = width / (2 * zoom);
    this.camera.top = height / (2 * zoom);
    this.camera.bottom = -height / (2 * zoom);
    const direction = cameraDirection(rotation);
    this.camera.position.set(
      centerX + direction.x * CAMERA_DISTANCE,
      direction.y * CAMERA_DISTANCE,
      centerY + direction.z * CAMERA_DISTANCE,
    );
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(centerX, 0, centerY);
    this.camera.updateProjectionMatrix();
    // Shadows depend only on the light, so a pan that leaves the sun where it was keeps them
    if (this.updateSun()) this.shadowsDirty = true;
    this.listeners.forEach((listener) => listener());
    this.requestRender();
  }

  // A cancelled frame must be forgotten too, or `schedule` would wait on it forever
  private cancelFrame() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  // The see-through copy of `material`, made on first use and kept until the material itself is freed
  private fadedCopy(material: Material) {
    let faded = this.fadedMaterials.get(material);
    if (!faded) {
      faded = material.clone();
      faded.transparent = true;
      faded.opacity = FADED_OPACITY;
      faded.depthWrite = false;
      // A clone gets copies of the clipping planes; sharing the originals keeps a faded building site rising with
      // its progress
      faded.clippingPlanes = material.clippingPlanes;
      // The copy is this engine's own, even when it copies a shared paint
      faded.userData.shared = false;
      material.addEventListener('dispose', this.handleMaterialDispose);
      this.fadedMaterials.set(material, faded);
    }
    return faded;
  }

  private handleContextLost = (event: Event) => {
    event.preventDefault();
    this.cancelFrame();
  };

  private handleContextRestored = () => {
    this.invalidate();
  };

  // A material that is freed, such as with a building that was pulled down, takes its see-through copy with it
  private handleMaterialDispose = ({target}: {target: Material}) => {
    target.removeEventListener('dispose', this.handleMaterialDispose);
    this.fadedMaterials.get(target)?.dispose();
    this.fadedMaterials.delete(target);
  };

  private loop = (time: number) => {
    this.frame = 0;
    if (this.disposed || !this.active) return;
    const animate = this.animators.size > 0 && !this.reducedMotion;
    const ambientDue = animate && time - this.lastAmbient >= AMBIENT_FRAME_MS;
    if (this.needsRender || ambientDue) {
      if (animate) {
        this.lastAmbient = time;
        this.animators.forEach((animator) => animator(time));
      }
      this.needsRender = false;
      if (this.shadowsDirty) {
        this.renderer.shadowMap.needsUpdate = true;
        this.shadowsDirty = false;
      }
      this.renderer.render(this.scene, this.camera);
    }
    if (animate) this.schedule();
  };

  private schedule() {
    if (this.frame || this.disposed || !this.active) return;
    this.frame = requestAnimationFrame(this.loop);
  }

  // Puts the sun and its shadow camera where the view needs them. Returns whether they moved, the only time the
  // shadows change.
  private updateSun() {
    const pose = sunPose(this.view, this.viewport, this.contentBounds, this.sun.shadow.mapSize.x);
    if (sameSunPose(this.sunAt, pose)) return false;
    this.sunAt = pose;
    const {camera} = this.sun.shadow;
    camera.left = -pose.radius;
    camera.right = pose.radius;
    camera.top = pose.radius;
    camera.bottom = -pose.radius;
    camera.updateProjectionMatrix();
    this.sun.target.position.set(pose.centerX, 0, pose.centerY);
    this.sun.position.set(pose.x, pose.y, pose.z);
    this.sun.target.updateMatrixWorld();
    this.sun.updateMatrixWorld();
    return true;
  }
}
