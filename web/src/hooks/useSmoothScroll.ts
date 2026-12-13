import { useEffect } from 'react';

/**
 * Inertial scrolling for the landing page.
 *
 * Lenis runs on GSAP's ticker and pushes every frame into `ScrollTrigger.update`,
 * so the pinned narrative and the smoothed scroll share one clock instead of
 * fighting over `scrollY`. `lagSmoothing(0)` keeps a scrubbed pin from drifting
 * after a long frame.
 *
 * Lenis honours `prefers-reduced-motion` on its own: with the setting on it
 * tracks the wheel 1:1 and jumps to anchors, so the page stays a normal
 * document. Nothing here needs to branch on the media query.
 *
 * The bundle pays for this lazily: the chunk is only fetched once the landing
 * mounts, and the simulator route never loads it.
 */
export function useSmoothScroll(): void {
  useEffect(() => {
    let cancelled = false;
    let dispose: (() => void) | undefined;

    void Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('lenis')]).then(
      ([{ gsap }, { ScrollTrigger }, { default: Lenis }]) => {
        if (cancelled) return;

        gsap.registerPlugin(ScrollTrigger);

        const lenis = new Lenis({ autoRaf: false, anchors: true });
        const update = () => ScrollTrigger.update();
        const tick = (time: number) => lenis.raf(time * 1000);

        lenis.on('scroll', update);
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);
        // The pinned sections are measured against the smoothed scroller, not
        // against the document's native one.
        ScrollTrigger.refresh();

        dispose = () => {
          lenis.off('scroll', update);
          gsap.ticker.remove(tick);
          gsap.ticker.lagSmoothing(500, 33);
          lenis.destroy();
        };
      },
    );

    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);
}
