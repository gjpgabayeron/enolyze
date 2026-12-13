import { useEffect, useRef, useState } from 'react';

import { shouldMountBottle } from '../three/gate';

/** How long the page waits after first paint before asking for the 3D chunk. */
const IDLE_TIMEOUT_MS = 1500;

// `requestIdleCallback` is still missing in Safari; the timeout fallback keeps
// the chunk out of the entry graph either way.
const schedule: (callback: () => void) => number =
  typeof window.requestIdleCallback === 'function'
    ? (callback) => window.requestIdleCallback(callback, { timeout: IDLE_TIMEOUT_MS })
    : (callback) => window.setTimeout(callback, 300);

const cancelSchedule: (handle: number) => void =
  typeof window.cancelIdleCallback === 'function'
    ? (handle) => window.cancelIdleCallback(handle)
    : (handle) => window.clearTimeout(handle);

/**
 * The one 3D bottle on the landing page.
 *
 * It lives in a sticky 100dvh layer that spans the hero through the closing call
 * to action, so one scene carries the whole narrative: the 45 degree hero
 * poster, the same lean on the process and model sheets, and upright as it lands
 * on the last band. `bottle.ts` owns the journey and its single ScrollTrigger.
 *
 * The SVG fallbacks stay in every section. When the first 3D frame lands,
 * `data-bottle3d` on `<html>` fades them out; if the chunk, the gate or the
 * context fails, the attribute never appears and the authored artwork remains.
 * No layout depends on the canvas existing.
 */
export function Bottle3D() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!shouldMountBottle()) return;

    let cancelled = false;
    let dispose: (() => void) | undefined;

    const setFallback = (active: boolean) => {
      if (active) {
        document.documentElement.dataset.bottle3d = 'ready';
      } else {
        delete document.documentElement.dataset.bottle3d;
      }
      setReady(active);
    };

    const start = () => {
      if (cancelled) return;
      import('../three/bottle')
        .then(({ mountBottle }) => {
          if (cancelled) return;
          const handle = mountBottle(canvas, {
            hero: document.getElementById('hero'),
            process: document.getElementById('how-it-works-pinned'),
            model: document.getElementById('model'),
            cta: document.getElementById('start'),
            onFirstFrame: () => {
              if (!cancelled) setFallback(true);
            },
            onFailure: (cause) => {
              if (cancelled) return;
              setFallback(false);
              console.warn('[bottle] 3D bottle unavailable; keeping the SVG.', cause);
            },
          });
          dispose = handle.dispose;
        })
        .catch((cause: unknown) => {
          console.warn('[bottle] 3D bottle unavailable; keeping the SVG.', cause);
        });
    };

    const idleHandle = schedule(start);

    return () => {
      cancelled = true;
      cancelSchedule(idleHandle);
      dispose?.();
      setFallback(false);
    };
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <canvas
        ref={canvasRef}
        aria-hidden
        className={`hero-bottle-canvas pointer-events-none transition-opacity duration-200 ${
          ready ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
