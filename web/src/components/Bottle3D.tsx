import { useEffect, useRef, useState } from 'react';

import wineBottle from '../assets/home/wine-bottle.svg';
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
 * The `lg` hero bottle: the SVG always paints first, the 3D scene replaces it
 * only if the device gate passes, and the SVG stays in the DOM behind the canvas
 * for the lifetime of the page (ADR-0005). A failed import, a lost context or a
 * blocked chunk all end at the same place — today's artwork, no layout shift.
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

    const start = () => {
      if (cancelled) return;
      import('../three/bottle')
        .then(({ mountBottle }) => {
          if (cancelled) return;
          const handle = mountBottle(canvas, {
            onFirstFrame: () => {
              if (!cancelled) setReady(true);
            },
            onFailure: (cause) => {
              if (cancelled) return;
              setReady(false);
              console.warn('[bottle] 3D hero unavailable; keeping the SVG.', cause);
            },
          });
          dispose = handle.dispose;
        })
        .catch((cause: unknown) => {
          console.warn('[bottle] 3D hero unavailable; keeping the SVG.', cause);
        });
    };

    const idleHandle = schedule(start);

    return () => {
      cancelled = true;
      cancelSchedule(idleHandle);
      dispose?.();
      setReady(false);
    };
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 z-20 hidden items-center justify-center lg:flex">
      <img
        src={wineBottle}
        alt=""
        aria-hidden
        className={`hero-bottle w-auto rotate-45 transition-opacity duration-200 ${
          ready ? 'opacity-0' : 'opacity-100'
        }`}
      />
      <canvas
        ref={canvasRef}
        aria-hidden
        className={`hero-bottle-canvas pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-opacity duration-200 ${
          ready ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
