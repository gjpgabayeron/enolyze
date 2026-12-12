import { useEffect, useRef, useState } from 'react';

import { subscribeLabelUnroll } from '../lib/label-unroll';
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
 * It lives in a sticky 100dvh layer that spans the hero and the pinned process
 * section, so the same scene is carried from the 45 degree hero composition to
 * the upright process composition. `bottle.ts` owns the two ScrollTriggers:
 * one tilts and scales the hero into the process slot, the other turns the
 * bottle once while the process section is pinned.
 *
 * The SVG fallbacks stay in the hero and process layouts. When the first 3D
 * frame lands, `data-bottle3d` on `<html>` fades them out; if the chunk, the
 * gate or the context fails, the attribute never appears and the authored
 * artwork remains. No layout depends on the canvas existing.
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
    let unsubscribeFocus: (() => void) | undefined;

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
          unsubscribeFocus = subscribeLabelUnroll(handle.setLabelUnroll);
        })
        .catch((cause: unknown) => {
          console.warn('[bottle] 3D bottle unavailable; keeping the SVG.', cause);
        });
    };

    const idleHandle = schedule(start);

    return () => {
      cancelled = true;
      cancelSchedule(idleHandle);
      unsubscribeFocus?.();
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
