import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ACESFilmicToneMapping,
  Box3,
  CanvasTexture,
  Clock,
  DirectionalLight,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  SRGBColorSpace,
  Scene,
  Vector3,
  WebGLRenderer,
  type Object3D,
  type Texture,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

import bottleUrl from '../assets/home/wine-bottle.glb?url';
import { clamp01 } from '../lib/clamp';
import { MODEL_PIN, PROCESS_PIN } from '../lib/scroll';
gsap.registerPlugin(ScrollTrigger);

/**
 * The one 3D bottle on the landing page (ADR-0005, spec 0002).
 *
 * One scene, one bottle, no reconciler: plain three driven from a single rAF
 * loop, GSAP for the entrance, the pointer targets and the one scroll response.
 * The same scene starts as the 45 degree hero layer and, as the hero leaves,
 * tilts upright and scales into the process slot. Once it arrives it stays put:
 * the process section annotates the bottle, it does not spin it. Baked glass only — the
 * GLB's own `MeshPhysicalMaterial` (clearcoat, no transmission) lit by a
 * procedural RoomEnvironment through PMREM, so there is no HDR to fetch and no
 * extra render pass per frame.
 *
 * Everything below is disposable: `mountBottle` returns a `dispose` that stops
 * the loop, kills the hero ScrollTrigger, drops the listeners and frees the
 * scene, so React's double-mount in StrictMode does not leak a second context.
 */

export interface BottleCallbacks {
  /** Fired once the first frame with the bottle on it has been drawn. */
  onFirstFrame?: () => void;
  /** Fired when the bottle cannot render; the SVG in the DOM stays visible. */
  onFailure?: (cause: unknown) => void;
}

export interface BottleOptions extends BottleCallbacks {
  /** The hero section; its last half viewport tilts the bottle upright. */
  hero?: HTMLElement | null;
  /** The pinned process section; its `[data-process-bottle]` slot is the first landing point. */
  process?: HTMLElement | null;
  /** The pinned model section; its `[data-model-bottle]` slot is the second landing point. */
  model?: HTMLElement | null;
  /** The closing call to action; the bottle comes to rest on its lower edge. */
  cta?: HTMLElement | null;
}

export interface BottleHandle {
  dispose: () => void;
}

/** The bottle is normalised to 1 unit tall; the frame is a touch tighter so the
 *  rotated silhouette matches the SVG's footprint (spec 0002 §2). */
const FRAME_HEIGHT = 1.02;
const TILT = -Math.PI / 4;
const YAW_LIMIT = 0.09;
const PITCH_LIMIT = 0.06;
const FOCUS_SHIFT = 0.014;
const FIELD_OF_VIEW = 30;
const MAX_PIXEL_RATIO = 2;

/** Where the bottle stands at a given moment, in the pivot's own terms. */
interface Pose {
  x: number;
  y: number;
  scale: number;
  tilt: number;
}

/** The scroll positions the journey is built from, in document pixels. */
interface Journey {
  /** Where the hero's last frame ends and the process sheet takes the stage. */
  heroBottom: number;
  /** Where the process pin releases; the model sheet starts rising. */
  processEnd: number;
  /** Where the model sheet reaches the top and pins. */
  modelStart: number;
  /** Where the model pin releases; the call to action starts rising. */
  modelEnd: number;
}

export function mountBottle(canvas: HTMLCanvasElement, options: BottleOptions = {}): BottleHandle {
  const callbacks: BottleCallbacks = options;
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04);
  pmrem.dispose();
  scene.environment = environment.texture;

  const key = new DirectionalLight(0xffffff, 2.2);
  key.position.set(-2.4, 3, 2.2);
  scene.add(key);

  const rim = new DirectionalLight(0xffffff, 0.9);
  rim.position.set(2.6, 0.4, -2.4);
  scene.add(rim);

  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 50);
  camera.position.set(0, 0, FRAME_HEIGHT / 2 / Math.tan((FIELD_OF_VIEW * Math.PI) / 360));

  const pivot = new Group();
  pivot.rotation.z = TILT;
  const sway = new Group();
  const focus = new Group();
  const bottle = new Group();
  pivot.add(sway);
  sway.add(focus);
  focus.add(bottle);
  scene.add(pivot);

  const clock = new Clock();
  let width = 0;
  let height = 0;
  let frameHandle = 0;
  let running = false;
  let firstFrameDrawn = false;
  let loaded = false;
  let interactive = false;
  let inView = true;
  let disposed = false;
  let journey: Journey | null = null;

  /**
   * The journey is written in document space once per refresh: where the hero
   * ends, where each pin releases. The poses themselves are measured from the
   * live slots, because the pinned sections hold the bottle at a fixed place on
   * screen while the page scrolls underneath them.
   */
  function documentTop(element: HTMLElement): number {
    // A pinned section sits inside ScrollTrigger's spacer, and the spacer is the
    // element that owns the document position: it stays put while the section
    // itself is fixed to the viewport.
    const flow = element.parentElement?.classList.contains('pin-spacer')
      ? element.parentElement
      : element;
    return flow.getBoundingClientRect().top + window.scrollY;
  }

  function measureJourney(): void {
    const { hero, process, model, cta } = options;
    if (!hero || !process || !model || !cta) return;

    const viewport = canvas.getBoundingClientRect().height || window.innerHeight;
    // A pin lasts `PROCESS_PIN` viewports *from the section's own top*, and it
    // releases exactly as the next sheet finishes rising into the viewport —
    // which is one viewport before that sheet reaches the top and pins. So the
    // travel between two landings is one viewport long, and the bottle arrives
    // on the slot at the same frame the section starts holding it.
    journey = {
      heroBottom: documentTop(hero) + hero.offsetHeight,
      processEnd: documentTop(process) + PROCESS_PIN * viewport,
      modelStart: documentTop(model),
      modelEnd: documentTop(model) + MODEL_PIN * viewport,
    };
  }

  /** The pivot transform that lands the 1-unit bottle exactly on `rect`. The
   *  camera is framed by height, so world units per pixel come from the canvas
   *  height. */
  function poseFor(rect: DOMRect, view: DOMRect, tilt: number): Pose {
    const unitsPerPixel = FRAME_HEIGHT / view.height;
    return {
      x: (rect.left + rect.width / 2 - (view.left + view.width / 2)) * unitsPerPixel,
      y: -(rect.top + rect.height / 2 - (view.top + view.height / 2)) * unitsPerPixel,
      scale: (rect.height / view.height) * FRAME_HEIGHT,
      tilt,
    };
  }

  function pinnedPoseOf(section: HTMLElement, slot: HTMLElement, view: DOMRect): Pose | null {
    const slotRect = slot.getBoundingClientRect();
    const sectionRect = section.getBoundingClientRect();
    if (!slotRect.height) return null;

    return poseFor(
      new DOMRect(
        slotRect.left,
        slotRect.top - sectionRect.top + view.top,
        slotRect.width,
        slotRect.height,
      ),
      view,
      Number(slot.dataset.tilt ?? 0),
    );
  }

  /** Walks a list of keyframe poses across the pin: beat `k` is showing while
   *  progress sits between `k/n` and `(k+1)/n`, and the bottle is on frame `k`
   *  exactly when the copy flips to it. */
  function poseAcross(poses: Pose[], progress: number): Pose {
    if (!poses.length) return { x: 0, y: 0, scale: 1, tilt: TILT };
    if (poses.length === 1) return poses[0];

    const travelled = Math.min(poses.length - 1, clamp01(progress) * poses.length);
    const index = Math.min(poses.length - 2, Math.floor(travelled));
    return blend(poses[index], poses[index + 1], travelled - index);
  }

  const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

  function blend(from: Pose, to: Pose, amount: number): Pose {
    return {
      x: mix(from.x, to.x, amount),
      y: mix(from.y, to.y, amount),
      scale: mix(from.scale, to.scale, amount),
      tilt: mix(from.tilt, to.tilt, amount),
    };
  }

  /**
   * One bottle, four landings. It leans at 45 degrees through the hero, the
   * process sheet and the model sheet — the reference keeps that lean on both
   * sheets — and comes upright only when it lands on the closing call to action,
   * which is also the one place the pose is read live so it stays planted as the
   * section leaves.
   */
  function applyPose(): void {
    const { process, model, cta } = options;
    if (!journey || !process || !model || !cta) return;

    const view = canvas.getBoundingClientRect();
    if (!view.height) return;

    const processSlot = process.querySelector<HTMLElement>('[data-process-bottle]');
    const modelSlots = Array.from(model.querySelectorAll<HTMLElement>('[data-model-bottle]'));
    const ctaSlot = cta.querySelector<HTMLElement>('[data-cta-bottle]');
    if (!processSlot || !modelSlots.length || !ctaSlot) return;

    const processPose = pinnedPoseOf(process, processSlot, view);
    const modelPoses = modelSlots
      .map((slot) => pinnedPoseOf(model, slot, view))
      .filter((pose): pose is Pose => pose !== null);
    // The call to action is measured live, never as a remembered pose: the
    // bottle has to be standing on the band from the moment the band is on
    // screen, so it rides the section up instead of hovering over the white
    // above it.
    const ctaPose = poseFor(ctaSlot.getBoundingClientRect(), view, 0);
    if (!processPose || !modelPoses.length) return;

    const scroll = window.scrollY;
    const viewport = view.height;
    const hero: Pose = { x: 0, y: 0, scale: 1, tilt: TILT };
    const modelProgress = clamp01(
      (scroll - journey.modelStart) / Math.max(1, journey.modelEnd - journey.modelStart),
    );
    const modelPose = poseAcross(modelPoses, modelProgress);

    let pose = hero;
    const handoff = journey.heroBottom - viewport * 0.5;
    if (scroll > handoff) {
      pose = blend(hero, processPose, clamp01((scroll - handoff) / (viewport * 0.5)));
    }
    if (scroll > journey.processEnd) {
      pose = blend(
        processPose,
        modelPose,
        clamp01(
          (scroll - journey.processEnd) / Math.max(1, journey.modelStart - journey.processEnd),
        ),
      );
    }
    if (scroll > journey.modelEnd) {
      // The window is the band's own height: the bottle is on the band by the
      // time the band is *fully* on screen (its bottom meets the viewport
      // bottom), and after that it is simply carried with the section. A longer
      // window kept the bottle descending over a section the reader could
      // already see whole.
      pose = blend(
        modelPose,
        ctaPose,
        clamp01((scroll - journey.modelEnd) / Math.max(1, cta.offsetHeight)),
      );
    }
    // Past the settle point the clamped blend already equals `ctaPose`, and that
    // pose is measured fresh every frame, so the bottle stays planted as the
    // section leaves.

    pivot.rotation.z = pose.tilt;
    pivot.scale.setScalar(pose.scale);
    pivot.position.x = pose.x;
    pivot.position.y = pose.y;
  }

  function resize(): void {
    const rect = canvas.getBoundingClientRect();
    const nextWidth = Math.max(1, Math.round(rect.width));
    const nextHeight = Math.max(1, Math.round(rect.height));
    if (nextWidth === width && nextHeight === height) return;

    width = nextWidth;
    height = nextHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function render(): void {
    frameHandle = requestAnimationFrame(render);
    resize();

    const elapsed = clock.getElapsedTime();
    sway.rotation.y = Math.sin(elapsed * 0.45) * 0.012;
    sway.rotation.x = Math.sin(elapsed * 0.31 + 1.2) * 0.006;

    renderer.render(scene, camera);

    if (!firstFrameDrawn) {
      firstFrameDrawn = true;
      callbacks.onFirstFrame?.();
    }
  }

  function start(): void {
    // Nothing renders until the bottle is in the scene: the first frame is what
    // hides the SVG, and an empty first frame would flash a blank box.
    if (!loaded || running || disposed) return;
    running = true;
    clock.start();
    render();
  }

  function stop(): void {
    if (!running) return;
    running = false;
    clock.stop();
    cancelAnimationFrame(frameHandle);
  }

  const yawTo = gsap.quickTo(focus.rotation, 'y', { duration: 0.7, ease: 'power3.out' });
  const pitchTo = gsap.quickTo(focus.rotation, 'x', { duration: 0.7, ease: 'power3.out' });
  const shiftXTo = gsap.quickTo(focus.position, 'x', { duration: 0.7, ease: 'power3.out' });
  const shiftYTo = gsap.quickTo(focus.position, 'y', { duration: 0.7, ease: 'power3.out' });

  function onPointerMove(event: PointerEvent): void {
    if (!interactive || !inView) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const x = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1);
    const y = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1);
    yawTo(x * YAW_LIMIT);
    pitchTo(y * PITCH_LIMIT);
    shiftXTo(x * FOCUS_SHIFT);
    shiftYTo(-y * FOCUS_SHIFT);
  }

  function resetPointer(): void {
    if (!interactive) return;
    yawTo(0);
    pitchTo(0);
    shiftXTo(0);
    shiftYTo(0);
  }

  function onVisibilityChange(): void {
    if (document.hidden) stop();
    else if (inView) start();
  }

  const intersection = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView && !document.hidden) start();
    else stop();
  });

  function onContextLost(event: Event): void {
    event.preventDefault();
    stop();
    callbacks.onFailure?.(new Error('WebGL context lost'));
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('blur', resetPointer);
  document.documentElement.addEventListener('pointerleave', resetPointer);
  document.addEventListener('visibilitychange', onVisibilityChange);
  canvas.addEventListener('webglcontextlost', onContextLost);
  intersection.observe(canvas);

  /**
   * One master trigger owns the whole journey. It has no pin of its own: the
   * sections pin themselves, and this only asks "where should the bottle be at
   * this scroll position?" — the hero's last half viewport hands the bottle to
   * the process slot, the end of the process pin hands it to the model slot, and
   * the end of the model pin lands it on the call to action.
   */
  const onRefresh = () => {
    measureJourney();
    applyPose();
  };
  ScrollTrigger.addEventListener('refresh', onRefresh);

  const journeyTrigger = ScrollTrigger.create({
    start: 0,
    end: 'max',
    invalidateOnRefresh: true,
    onUpdate: applyPose,
  });

  measureJourney();
  applyPose();

  /** The bottle now stands still in the process slot; only the pointer moves it. */
  const loader = new GLTFLoader();
  // The GLB is mesh-optimised (EXT_meshopt_compression); the decoder ships with
  // three and keeps the asset at 44 kB instead of 126 kB.
  loader.setMeshoptDecoder(MeshoptDecoder);
  loader.load(
    bottleUrl,
    (gltf) => {
      if (disposed) return;

      const root = gltf.scene;
      const bounds = new Box3().setFromObject(root);
      const size = bounds.getSize(new Vector3());
      const centre = bounds.getCenter(new Vector3());
      const scale = 1 / size.y;

      root.scale.setScalar(scale);
      root.position.copy(centre).multiplyScalar(-scale);
      styleBottle(root, renderer.capabilities.getMaxAnisotropy());

      bottle.add(root);
      loaded = true;

      // Entrance: rise, settle, and a couple of degrees of turn (spec 0002 §2).
      bottle.position.y = -0.18;
      bottle.rotation.y = -0.1;
      gsap
        .timeline({ delay: 0.05, onComplete: () => (interactive = true) })
        .to(bottle.position, { y: 0, duration: 1.1, ease: 'power3.out' }, 0)
        .to(bottle.rotation, { y: 0, duration: 1.1, ease: 'power3.out' }, 0);

      if (inView && !document.hidden) start();
    },
    undefined,
    (cause: unknown) => {
      if (disposed) return;
      callbacks.onFailure?.(cause);
    },
  );

  return {
    dispose() {
      if (disposed) return;
      disposed = true;
      stop();
      gsap.killTweensOf(bottle.position);
      gsap.killTweensOf(bottle.rotation);
      gsap.killTweensOf(focus.rotation);
      gsap.killTweensOf(focus.position);
      journeyTrigger.kill();
      ScrollTrigger.removeEventListener('refresh', onRefresh);

      intersection.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('blur', resetPointer);
      document.documentElement.removeEventListener('pointerleave', resetPointer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas.removeEventListener('webglcontextlost', onContextLost);

      scene.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          for (const value of Object.values(material)) {
            if (value && typeof value === 'object' && 'isTexture' in value) {
              (value as Texture).dispose();
            }
          }
          material.dispose();
        }
      });

      environment.dispose();
      // No `forceContextLoss()`: StrictMode mounts the effect twice on the same
      // canvas element, and a force-lost context can never be re-created on it.
      renderer.dispose();
    },
  };
}

function clamp(value: number): number {
  return Math.max(-1, Math.min(1, value));
}

const CAPSULE_COLOUR = '#6c1a24';
const LABEL_PAPER = '#f8f2e8';
const BURGUNDY = '#800020';

/**
 * The GLB's own materials, adjusted for the hero. Two of them need a hand: the
 * capsule ships bright magenta where the artwork's is dark burgundy, and the
 * label ships with the Sketchfab seller's mockup ("ONLINE LABEL" watermark) —
 * which cannot sit behind our wordmark. The label is repainted here instead of
 * shipping a second texture: it is one canvas, drawn twice (once with whatever
 * font is ready, once when `document.fonts` settles).
 */
function styleBottle(root: Object3D, anisotropy: number): void {
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;

    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (material instanceof MeshPhysicalMaterial) material.envMapIntensity = 1.6;

      if (material.name === 'material') {
        material.color.set(CAPSULE_COLOUR);
        material.roughness = 0.38;
        material.metalness = 0.08;
        material.needsUpdate = true;
      }

      if (material instanceof MeshStandardMaterial && material.name === 'Label') {
        material.map?.dispose();
        material.map = createLabelTexture(anisotropy);
        material.needsUpdate = true;
      }
    }
  });
}

/** A cream label with the wordmark on it — brand-consistent, no third-party art. */
function createLabelTexture(anisotropy: number): CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const paint = () => {
    const context = canvas.getContext('2d');
    if (!context) return;

    context.fillStyle = LABEL_PAPER;
    context.fillRect(0, 0, size, size);

    context.fillStyle = BURGUNDY;
    context.fillRect((size - 140) / 2, 330, 140, 4);
    context.fillRect((size - 420) / 2, 580, 420, 4);

    drawTracked(context, 'ENOLYZER', 520, '400 150px "Cal Sans", sans-serif', 4, BURGUNDY);
  };

  paint();

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = anisotropy;
  // The label mesh's UVs run along the bottle's axis in U and around its
  // circumference in V, so the canvas is drawn upright and rotated a quarter
  // turn here. `CanvasTexture` also flips Y by default, which cancels the
  // download's flipped image (the GLB's own map loads with `flipY = false`).
  texture.center.set(0.5, 0.5);
  texture.rotation = Math.PI / 2;

  // Fonts may still be loading on a cold first visit; repaint when they land.
  document.fonts?.ready
    .then(() => {
      paint();
      texture.needsUpdate = true;
    })
    .catch(() => undefined);

  return texture;
}

function drawTracked(
  context: CanvasRenderingContext2D,
  text: string,
  baseline: number,
  font: string,
  tracking: number,
  colour: string,
): void {
  context.font = font;
  context.fillStyle = colour;
  context.textBaseline = 'alphabetic';

  const characters = [...text];
  const widths = characters.map((character) => context.measureText(character).width);
  const total = widths.reduce((sum, width) => sum + width, 0) + tracking * (characters.length - 1);

  let x = (context.canvas.width - total) / 2;
  for (const [index, character] of characters.entries()) {
    context.fillText(character, x, baseline);
    x += widths[index] + tracking;
  }
}
