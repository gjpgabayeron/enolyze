import { useEffect, useRef, useState } from 'react';

import appIcon from '../assets/home/app-icon.svg';
import arrowRight from '../assets/home/arrow-right.svg';
import arrowRight16 from '../assets/home/arrow-right-16.svg';
import glassSilhouette from '../assets/home/glass-silhouette.svg';
import wineBottle from '../assets/home/wine-bottle.svg';
import wordmark from '../assets/home/wordmark-enolyzer.svg';
import wordmarkOutline from '../assets/home/wordmark-enolyzer-outline.svg';
import wordmarkStackLeft from '../assets/home/wordmark-stack-left.svg';
import wordmarkStackRight from '../assets/home/wordmark-stack-right.svg';
import { useSmoothScroll } from '../hooks/useSmoothScroll';
import { Bottle3D } from './Bottle3D';
import { FieldTexture } from './FieldTexture';
import { ModelSection } from './ModelSection';
import { ProcessSection } from './ProcessSection';
import { ProcessSupport } from './ProcessSupport';
import { SiteFooter } from './SiteFooter';
import { StartSection } from './StartSection';

const REPOSITORY_URL = 'https://github.com/gjpgabayeron/enolyze';
const SIMULATOR_URL = '/simulator';

/** Seven silhouettes, as in the frame: the row is the bottom edge of the field,
 *  cropped by the viewport rather than composed into it. */
const GLASSES = Array.from({ length: 7 }, (_, index) => index);

/**
 * Landing page.
 *
 * The page runs edge to edge, but nothing reads wider than 1440px: every
 * section holds its own content column at that width. Surfaces therefore reach
 * the viewport edge on large screens instead of stopping at a page margin, and
 * the header is capped to the same content column so the top bar never outruns
 * the copy.
 *
 * The header is fixed from the start but transparent, so at rest it reads as
 * part of the hero. It keeps that fill while any of the burgundy field is under
 * it, and gains the paper fill and the hairline once the field has scrolled
 * past the bar; that is the only sticky state.
 *
 * Two hero compositions from the same frame pair, not one layout squeezed:
 *
 * - Below `lg` (Figma `Mobile`, node 1730:8761): the wordmark re-set as two
 *   stacked letter columns, the bottle standing upright on top of them, and the
 *   CTA centred underneath. Phones and tablets share this composition.
 * - `lg` and up (Figma `Polished / Hero`, node 1780:10742): the horizontal
 *   wordmark over the bottle, with the same wordmark drawn again as an outline
 *   in front of it. The three layers must stay in this order: solid wordmark,
 *   bottle, outline wordmark.
 *
 * The field carries the frame's two textures and its wine-glass row, so the
 * burgundy reads as printed stock rather than a flat fill.
 */
export function HomePage() {
  const heroFieldRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // `open` is what the reader asked for; `shown` drives the transition, and
  // `mounted` outlives it by one fade so the exit can play at all.
  const [menuShown, setMenuShown] = useState(false);
  const [menuMounted, setMenuMounted] = useState(false);

  useSmoothScroll();

  useEffect(() => {
    if (menuOpen) {
      setMenuMounted(true);
      const frame = window.requestAnimationFrame(() => setMenuShown(true));
      return () => window.cancelAnimationFrame(frame);
    }

    setMenuShown(false);
    const timer = window.setTimeout(() => setMenuMounted(false), 320);
    return () => window.clearTimeout(timer);
  }, [menuOpen]);

  // A full-screen menu that lets the page scroll underneath it is a bug, and so
  // is a locked page after the reader rotates a tablet past the breakpoint.
  useEffect(() => {
    if (!menuOpen) return;

    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      root.style.overflow = previous;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1024px)');
    const onChange = () => {
      if (wide.matches) setMenuOpen(false);
    };
    wide.addEventListener('change', onChange);
    return () => wide.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const field = heroFieldRef.current;
    if (!field) return;

    // The bar is 56px tall; shrink the root by exactly that much so the fill
    // turns over the moment the burgundy clears it, not when the page starts.
    const observer = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting), {
      threshold: 0,
      rootMargin: '-56px 0px 0px 0px',
    });
    observer.observe(field);

    return () => observer.disconnect();
  }, []);

  // Three dresses, not two: transparent on the field, paper once the field has
  // passed, and burgundy while the menu is open — the panel is paper, so a paper
  // bar over it would be text on nothing.
  const barSurface = menuOpen
    ? 'border-burgundy bg-burgundy text-paper'
    : stuck
      ? 'border-ink/10 bg-page text-ink'
      : 'border-transparent bg-transparent text-paper';
  const onPaper = menuOpen || !stuck;

  return (
    <>
      {/* The bar is full-bleed so the scrolled state reaches the viewport edge;
          the content inside it stays inside the 1440px frame. */}
      <header
        className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-300 ${barSurface}`}
      >
        <div className="relative mx-auto flex h-14 w-full max-w-[1440px] items-center justify-between px-4 sm:px-16">
          <a
            href="/"
            aria-label="Enolyzer home"
            className={`grid size-9 place-items-center border focus-visible:outline-2 focus-visible:outline-offset-4 ${
              onPaper
                ? 'border-paper/60 focus-visible:outline-paper'
                : 'border-transparent focus-visible:outline-burgundy'
            }`}
          >
            <img src={appIcon} alt="" className="block size-8" />
          </a>

          {/* Until `lg` the bar carries one control instead of four: everything
              it used to hold lives in the full-screen panel below. */}
          <div className="hidden items-center gap-5 lg:flex">
            <nav
              aria-label="Primary"
              className="flex items-center gap-5 font-cal text-base tracking-[-0.02em]"
            >
              <a
                href="#how-it-works"
                className={`transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 ${
                  onPaper ? 'focus-visible:outline-paper' : 'focus-visible:outline-burgundy'
                }`}
              >
                HOW IT WORKS
              </a>
              <a
                href={`${SIMULATOR_URL}#about`}
                className={`transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 ${
                  onPaper ? 'focus-visible:outline-paper' : 'focus-visible:outline-burgundy'
                }`}
              >
                ABOUT
              </a>
              <a
                href={REPOSITORY_URL}
                target="_blank"
                rel="noreferrer"
                className={`transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 ${
                  onPaper ? 'focus-visible:outline-paper' : 'focus-visible:outline-burgundy'
                }`}
              >
                GITHUB
              </a>
            </nav>

            <a
              href={SIMULATOR_URL}
              className={`inline-flex shrink-0 items-center border-2 px-3 py-1.5 font-cal text-base leading-none tracking-[-0.02em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 ${
                onPaper
                  ? 'border-paper text-paper hover:bg-paper hover:text-burgundy focus-visible:outline-paper'
                  : 'border-burgundy text-burgundy hover:bg-burgundy hover:text-paper focus-visible:outline-burgundy'
              }`}
            >
              START ENOLYZING
            </a>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            className={`relative grid size-10 place-items-center border focus-visible:outline-2 focus-visible:outline-offset-4 lg:hidden ${
              onPaper
                ? 'border-paper/60 focus-visible:outline-paper'
                : 'border-ink/15 focus-visible:outline-burgundy'
            }`}
          >
            <span aria-hidden className="relative block h-3 w-5">
              <span
                className={`absolute inset-x-0 top-0 h-0.5 bg-current transition-transform duration-300 ${
                  menuOpen ? 'translate-y-[5px] rotate-45' : ''
                }`}
              />
              <span
                className={`absolute inset-x-0 top-[5px] h-0.5 bg-current transition-opacity duration-200 ${
                  menuOpen ? 'opacity-0' : 'opacity-100'
                }`}
              />
              <span
                className={`absolute inset-x-0 top-[10px] h-0.5 bg-current transition-transform duration-300 ${
                  menuOpen ? '-translate-y-[5px] -rotate-45' : ''
                }`}
              />
            </span>
          </button>
        </div>
      </header>

      {/* The phone menu: the whole viewport, the field's own grain, and the four
          things the bar can no longer hold. It sits under the header so the logo
          and the close control stay put. */}
      {menuMounted && (
        <div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          className={`fixed inset-0 z-40 flex flex-col overflow-y-auto bg-page text-ink transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none lg:hidden ${
            menuShown ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-2 opacity-0'
          }`}
        >
          <nav aria-label="Menu" className="mt-20 flex flex-col px-6">
            {[
              { label: 'How it works', href: '#how-it-works', external: false },
              { label: 'About', href: `${SIMULATOR_URL}#about`, external: false },
              { label: 'GitHub', href: REPOSITORY_URL, external: true },
            ].map((item, index) => (
              <a
                key={item.label}
                href={item.href}
                target={item.external ? '_blank' : undefined}
                rel={item.external ? 'noreferrer' : undefined}
                onClick={() => {
                  setMenuOpen(false);
                  // The panel locks the page while it is open; give the lock's
                  // cleanup a beat before the fragment jump asks to scroll.
                  if (!item.external && item.href.startsWith('#')) {
                    const target = document.querySelector(item.href);
                    window.setTimeout(() => target?.scrollIntoView(), 80);
                  }
                }}
                style={{ transitionDelay: menuShown ? `${60 + index * 45}ms` : '0ms' }}
                className={`border-b border-ink/10 py-5 font-cal text-3xl leading-none tracking-[-0.03em] transition-[opacity,transform] duration-300 ease-out hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy motion-reduce:transition-none ${
                  menuShown ? 'translate-y-0 opacity-100' : '-translate-y-1 opacity-0'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div
            style={{ transitionDelay: menuShown ? '220ms' : '0ms' }}
            className={`mt-auto px-6 pt-12 pb-10 transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none ${
              menuShown ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0'
            }`}
          >
            <a
              href={SIMULATOR_URL}
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-center justify-center border-4 border-burgundy px-4 py-3 font-cal text-xl leading-none tracking-[-0.02em] text-burgundy transition-colors hover:bg-burgundy hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy"
            >
              START ENOLYZING
            </a>
            <p className="mt-4 text-xs leading-5 text-ink-soft">
              Expected quality scores, from a model estimate.
            </p>
          </div>
        </div>
      )}

      <div className="home-page relative z-10 min-h-dvh w-full text-ink">
        {/* One 3D layer for the whole narrative: hero, How It Works, the model
            and the closing call to action. The wrapper is the layer's containing
            block, and it runs to the bottom of the page: a sticky element can
            only stay pinned while its parent still has room below it, so ending
            the wrapper at the call to action would let the bottle drift up out
            of frame just as it is meant to land. */}
        <main className="relative">
          <div className="relative">
            <div className="pointer-events-none sticky top-0 z-10 hidden h-dvh lg:block">
              <Bottle3D />
            </div>

            {/* The support cards annotate the bottle, so they have to sit above
                it: outside the pinned section, which its transform turns into a
                stacking context. */}
            <ProcessSupport />

            {/* Block flow, not flex: ScrollTrigger silently disables `pinSpacing`
                when the pinned element's parent is a flex container, which made the
                process section unpin after one viewport. The negative margin pulls
                the content back over the sticky layer. */}
            <div className="relative lg:-mt-[100dvh]">
              {/* The hero is the one burgundy field on the page: the label the
                  bottle carries, enlarged to a chapter. It is a sibling layer so
                  the 3D canvas above it stays over the colour, and it ends
                  exactly at the hero's bottom edge. */}
              <div
                ref={heroFieldRef}
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-dvh overflow-hidden bg-burgundy"
              >
                <FieldTexture />
                <div className="absolute inset-x-0 bottom-[-10px] flex items-end justify-between">
                  {GLASSES.map((index) => (
                    <img
                      key={index}
                      src={glassSilhouette}
                      alt=""
                      className="block h-[clamp(96px,22vh,197px)] w-auto shrink-0"
                    />
                  ))}
                </div>
              </div>

              <h1 className="sr-only">Enolyzer, a wine-chemistry sandbox</h1>

              {/* Phone and tablet: `px-[15.5vw]` is the frame's 64px gutter at its 412px
              width and narrows on smaller screens; the bottle is inset 15% top and
              bottom, so it and the wordmark both scale with the height of the screen. */}
              <section className="relative mx-auto flex h-dvh w-full max-w-[1440px] flex-col text-paper lg:hidden">
                {/* The frame draws the bottle inside a 928:3546 box but overhangs the
                artwork 8.46% to the right and 5.17% past the bottom, which is what
                brings the glass base level with the CTA. */}
                <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-[15.5vw] pt-[15vh] pb-[max(15vh,7.5rem)]">
                  <div className="relative aspect-[928/3546] h-full">
                    <img
                      src={wineBottle}
                      alt=""
                      aria-hidden
                      className="absolute top-0 left-0 h-[105.17%] w-[108.46%] max-w-none object-contain"
                    />
                  </div>
                </div>

                <div className="relative flex min-h-0 flex-1 flex-col items-center justify-between px-[15.5vw] pt-14 pb-16">
                  <p className="font-cal text-base leading-[19px] tracking-[-0.02em]">
                    A WINE-CHEMISTRY SANDBOX
                  </p>

                  <div className="flex min-h-0 w-full flex-1 items-center justify-center gap-[76px] py-9">
                    <img
                      src={wordmarkStackLeft}
                      alt=""
                      aria-hidden
                      className="block h-full w-auto brightness-0 invert"
                    />
                    <img
                      src={wordmarkStackRight}
                      alt=""
                      aria-hidden
                      className="block h-full w-auto brightness-0 invert"
                    />
                  </div>

                  <a
                    href={SIMULATOR_URL}
                    className="group inline-flex items-center justify-center gap-2.5 border-2 border-paper bg-paper px-3 py-1 font-cal text-base leading-[19px] tracking-[-0.02em] text-burgundy transition-colors hover:bg-burgundy hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper"
                  >
                    START ENOLYZING
                    <img
                      src={arrowRight16}
                      alt=""
                      aria-hidden
                      className="size-4 transition group-hover:brightness-0 group-hover:invert"
                    />
                  </a>
                </div>
              </section>

              {/* Laptop and desktop: the frame composition, capped at 1440 so the
              hero reads the same on a wide monitor as it does in the frame. */}
              <section
                id="hero"
                className="relative mx-auto hidden h-dvh w-full max-w-[1440px] flex-col overflow-hidden px-6 py-6 text-paper lg:flex lg:px-16 lg:py-8"
              >
                {/* `my-auto` centres the block when the viewport is tall enough and lets
                it scroll from the top when it is not; `justify-center` would push the
                eyebrow above the scroll area on short, wide screens. */}
                <div className="relative my-auto flex flex-col items-start gap-6 sm:gap-8 xl:gap-14">
                  <div className="flex w-full flex-col gap-4">
                    <p className="relative z-20 font-cal text-lg leading-none tracking-[-0.02em]">
                      A WINE-CHEMISTRY SANDBOX
                    </p>

                    <div className="relative w-full">
                      <img src={wordmark} alt="" aria-hidden className="block w-full" />
                      <img
                        src={wordmarkOutline}
                        alt=""
                        aria-hidden
                        className="pointer-events-none absolute inset-0 z-30 hidden w-full lg:block"
                      />
                    </div>
                  </div>

                  <div className="relative z-20 flex w-full justify-end">
                    <a
                      href={SIMULATOR_URL}
                      className="group inline-flex items-center justify-center gap-2.5 border-4 border-paper bg-paper px-4 py-2 font-cal text-xl leading-none tracking-[-0.02em] text-burgundy transition-colors hover:bg-burgundy hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper"
                    >
                      START ENOLYZING
                      <img
                        src={arrowRight}
                        alt=""
                        aria-hidden
                        className="size-6 transition group-hover:brightness-0 group-hover:invert"
                      />
                    </a>
                  </div>
                </div>

                {/* The SVG fallback for the shared 3D layer. It fades out when the
                first canvas frame lands, and is the permanent artwork otherwise —
                including under `prefers-reduced-motion`, where the canvas never
                mounts. */}
                <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                  <img
                    src={wineBottle}
                    alt=""
                    aria-hidden
                    className="bottle-fallback hero-bottle w-auto rotate-45 transition-opacity duration-200"
                  />
                </div>
              </section>

              {/* The nav and footer link to #how-it-works. Once the section is
                  pinned, GSAP parks it at the end of its spacer, so a fragment
                  jump would land on step 04. This zero-height marker holds the
                  id at the un-pinned top of the section instead. */}
              <div id="how-it-works" aria-hidden className="pointer-events-none h-0" />

              <ProcessSection />
              <ModelSection />
              <StartSection />

              <SiteFooter />
            </div>
          </div>
        </main>
      </div>
    </>
  );
}
