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
  /** The pinned process section; its `[data-process-bottle]` slot is the landing point. */
  process?: HTMLElement | null;
}

export interface BottleHandle {
  dispose: () => void;
  /** How far the label plate has unrolled, 0–1: calms the sway, fades the
   *  pointer pull and steps the glass back behind the sheet. */
  setLabelUnroll: (amount: number) => void;
}

/** The bottle is normalised to 1 unit tall; the frame is a touch tighter so the
 *  rotated silhouette matches the SVG's footprint (spec 0002 §2). */
const FRAME_HEIGHT = 1.02;
const TILT = -Math.PI / 4;
const PROCESS_SCALE = 0.72;
const YAW_LIMIT = 0.09;
const PITCH_LIMIT = 0.06;
const FOCUS_SHIFT = 0.014;
const FIELD_OF_VIEW = 30;
const MAX_PIXEL_RATIO = 2;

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
  // The label beat's own transform: the hero handoff owns `pivot`, so the
  // presentation lives one level down and the two never write the same fields.
  const present = new Group();
  const sway = new Group();
  const focus = new Group();
  const bottle = new Group();
  pivot.add(present);
  present.add(sway);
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
  let processShiftX = 0;
  /** 0 = the idle hero/process motion; 1 = squared up for the label plate. */
  const focusState = { amount: 0 };
  let wasUnrolled = false;

  /**
   * The canvas stays centred; the bottle moves inside it by shifting the scene
   * pivot. Measuring the real DOM slot keeps the handoff aligned at 1024 and
   * 1440 without hardcoding a percentage of the viewport.
   */
  function measureProcessShift(): void {
    const slot = options.process?.querySelector<HTMLElement>('[data-process-bottle]');
    if (!slot) return;

    const slotRect = slot.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    if (!slotRect.width || !canvasRect.width) return;

    const slotCentre = slotRect.left + slotRect.width / 2;
    const canvasCentre = canvasRect.left + canvasRect.width / 2;
    // The camera is framed by height, so world units per pixel come from the
    // canvas height. Using the width here clipped the bottle on the right once
    // the canvas was widened for the two-column process layout.
    processShiftX = ((slotCentre - canvasCentre) / canvasRect.height) * FRAME_HEIGHT;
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
    const swayScale = 1 - focusState.amount;
    sway.rotation.y = Math.sin(elapsed * 0.45) * 0.012 * swayScale;
    sway.rotation.x = Math.sin(elapsed * 0.31 + 1.2) * 0.006 * swayScale;
    // Present the bottle above the plate: a small lift, a step back and a shift
    // toward the paper's centre, so the glass reads behind the sheet instead of
    // centred under it.
    present.position.y = focusState.amount * 0.1;
    present.position.x = focusState.amount * 0.05;
    present.scale.setScalar(1 - focusState.amount * 0.06);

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

    // The pointer's pull fades with the unroll, so the bottle settles as the
    // sheet covers it rather than switching off under the cursor.
    const weight = 1 - focusState.amount;
    const x = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1) * weight;
    const y = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1) * weight;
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
   * The hero handoff. For the first half of the hero scroll the bottle keeps the
   * 45 degree poster composition; over the second half it stands upright and
   * scales to the process size, arriving exactly when the pinned section hits
   * the top of the viewport.
   */
  let heroScroll: ScrollTrigger | undefined;
  if (options.hero) {
    measureProcessShift();
    heroScroll = ScrollTrigger.create({
      trigger: options.hero,
      start: 'bottom 50%',
      end: 'bottom top',
      invalidateOnRefresh: true,
      onRefresh: (self) => {
        measureProcessShift();
        pivot.position.x = processShiftX * self.progress;
      },
      onUpdate: (self) => {
        const progress = self.progress;
        pivot.rotation.z = TILT * (1 - progress);
        pivot.scale.setScalar(1 - (1 - PROCESS_SCALE) * progress);
        pivot.position.x = processShiftX * progress;
      },
    });
  }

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
    setLabelUnroll(next) {
      // Scroll-scrubbed: the caller writes the amount every frame of the pin,
      // so the bottle's retreat tracks the sheet instead of easing behind it.
      const clamped = clamp01(next);
      if (clamped > 0.01 && !wasUnrolled) resetPointer();
      wasUnrolled = clamped > 0.01;
      focusState.amount = clamped;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      stop();
      gsap.killTweensOf(bottle.position);
      gsap.killTweensOf(bottle.rotation);
      gsap.killTweensOf(focus.rotation);
      gsap.killTweensOf(focus.position);
      gsap.killTweensOf(focusState);
      heroScroll?.kill();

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
