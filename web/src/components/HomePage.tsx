import { useEffect, useRef, useState } from 'react';

import appIcon from '../assets/home/app-icon.svg';
import arrowRight from '../assets/home/arrow-right.svg';
import arrowRight16 from '../assets/home/arrow-right-16.svg';
import paperTexture from '../assets/home/paper-texture.png';
import wineBottle from '../assets/home/wine-bottle.svg';
import wordmark from '../assets/home/wordmark.svg';
import wordmarkOutline from '../assets/home/wordmark-outline.svg';
import wordmarkStackLeft from '../assets/home/wordmark-stack-left.svg';
import wordmarkStackRight from '../assets/home/wordmark-stack-right.svg';
import { Bottle3D } from './Bottle3D';
import { ModelSection } from './ModelSection';
import { ProcessSection } from './ProcessSection';
import { SiteFooter } from './SiteFooter';
import { StartSection } from './StartSection';

const REPOSITORY_URL = 'https://github.com/gjpgabayeron/enolyze';
const SIMULATOR_URL = '/simulator';

/**
 * Landing page.
 *
 * The page runs edge to edge, but nothing reads wider than 1440px: every
 * section holds its own content column at that width. Surfaces (the tinted
 * model sheet, the burgundy closing block, the paper footer) therefore reach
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
 * - Below `lg` (Figma `Mobile`, node 1730:8761): the wordmark is re-set as two
 *   stacked letter columns, the bottle stands upright on top of them, and the
 *   CTA centres underneath. Phones and tablets share this composition.
 * - `lg` and up (Figma `Homepage`, node 1730:8693): the horizontal wordmark,
 *   with the bottle as a 45° background layer behind the outline. The three
 *   layers must stay in this order: solid wordmark, bottle, outline wordmark.
 */
export function HomePage() {
  const heroFieldRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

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

  return (
    <>
      {/* The paper grain belongs to the viewport, not to any one section. It is
          fixed behind the page so the texture stays continuous when a section
          puts an opaque surface on top of it. */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 opacity-10"
        style={{
          backgroundImage: `url(${paperTexture})`,
          backgroundSize: '1024px 1024px',
          backgroundRepeat: 'repeat',
        }}
      />

      {/* The bar is full-bleed so the scrolled state reaches the viewport edge;
          the content inside it stays inside the 1440px frame. Capping the bar
          itself left the paper texture and the page margin poking past it on
          wide screens. */}
      <header
        className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${
          stuck ? 'border-ink/10 bg-paper text-ink' : 'border-transparent bg-burgundy text-paper'
        }`}
      >
        <div className="mx-auto flex h-14 w-full max-w-[1440px] items-center justify-between px-4 sm:px-16">
          <a
            href="/"
            aria-label="Enolyzer home"
            className={`grid size-9 place-items-center border focus-visible:outline-2 focus-visible:outline-offset-4 ${
              stuck
                ? 'border-transparent focus-visible:outline-burgundy'
                : 'border-paper/60 focus-visible:outline-paper'
            }`}
          >
            <img src={appIcon} alt="" className="block size-8" />
          </a>

          <div className="flex items-center gap-4 sm:gap-6">
            <nav
              aria-label="Primary"
              className="flex items-center gap-4 font-cal text-base tracking-[-0.02em] sm:gap-5"
            >
              <a
                href="#how-it-works"
                className={`hidden transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 sm:inline ${
                  stuck ? 'focus-visible:outline-burgundy' : 'focus-visible:outline-paper'
                }`}
              >
                HOW IT WORKS
              </a>
              <a
                href={`${SIMULATOR_URL}#about`}
                className={`transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 ${
                  stuck ? 'focus-visible:outline-burgundy' : 'focus-visible:outline-paper'
                }`}
              >
                ABOUT
              </a>
              <a
                href={REPOSITORY_URL}
                target="_blank"
                rel="noreferrer"
                className={`transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 ${
                  stuck ? 'focus-visible:outline-burgundy' : 'focus-visible:outline-paper'
                }`}
              >
                GITHUB
              </a>
            </nav>

            <a
              href={SIMULATOR_URL}
              className={`inline-flex shrink-0 items-center border-2 px-2.5 py-1.5 font-cal text-sm leading-none tracking-[-0.01em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 sm:px-3 ${
                stuck
                  ? 'border-burgundy text-burgundy hover:bg-burgundy hover:text-white focus-visible:outline-burgundy'
                  : 'border-paper text-paper hover:bg-paper hover:text-burgundy focus-visible:outline-paper'
              }`}
            >
              START ENOLYZING
            </a>
          </div>
        </div>
      </header>

      <div className="home-page relative z-10 min-h-dvh w-full text-black">
        {/* One 3D layer shared by the hero and How It Works. The wrapper is the
            layer's containing block, so the bottle stops existing at the end of
            the process section instead of floating over the sections below. */}
        <main className="relative">
          <div className="relative">
            <div className="pointer-events-none sticky top-0 z-10 hidden h-dvh lg:block">
              <Bottle3D />
            </div>

            {/* Block flow, not flex: ScrollTrigger silently disables `pinSpacing`
                when the pinned element's parent is a flex container, which made the
                process section unpin after one viewport. The negative margin pulls
                the content back over the sticky layer. */}
            <div className="relative lg:-mt-[100dvh]">
              {/* The hero is the one burgundy field on the page: the label the
                  bottle carries, enlarged to a chapter. It is a sibling layer so
                  the 3D canvas above it stays over the colour, and it ends
                  exactly at the hero's bottom edge. DESIGN.md, The Burgundy
                  Field. */}
              <div
                ref={heroFieldRef}
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-dvh bg-burgundy"
              />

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

              {/* Laptop and desktop: the original composition, capped at 1440 so the
              hero reads the same on a wide monitor as it does in the frame. */}
              <section
                id="hero"
                className="relative mx-auto hidden h-dvh w-full max-w-[1440px] flex-col overflow-hidden px-6 py-6 text-paper lg:flex lg:px-16 lg:py-8"
              >
                {/* `my-auto` centres the block when the viewport is tall enough and lets
                it scroll from the top when it is not; `justify-center` would push the
                eyebrow above the scroll area on short, wide screens. */}
                <div className="relative my-auto flex flex-col items-start gap-6 sm:gap-8 xl:gap-16">
                  <div className="flex w-full flex-col gap-4">
                    <p className="relative z-20 font-cal text-lg leading-none tracking-[-0.02em] sm:text-xl">
                      A WINE-CHEMISTRY SANDBOX
                    </p>

                    <div className="relative w-full">
                      <img
                        src={wordmark}
                        alt=""
                        aria-hidden
                        className="block w-full brightness-0 invert"
                      />
                      <img
                        src={wordmarkOutline}
                        alt=""
                        aria-hidden
                        className="pointer-events-none absolute inset-0 z-30 hidden w-full brightness-0 invert lg:block"
                      />
                    </div>
                  </div>

                  <div className="relative z-20 flex w-full justify-end">
                    <a
                      href={SIMULATOR_URL}
                      className="group inline-flex items-center justify-center gap-2.5 border-4 border-paper bg-paper px-4 py-2 font-cal text-lg leading-none tracking-[-0.02em] text-burgundy transition-colors hover:bg-burgundy hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper sm:text-xl"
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
                first canvas frame lands, and is the permanent artwork otherwise. */}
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
            </div>
          </div>

          <ModelSection />
          <StartSection />
        </main>

        <SiteFooter />
      </div>
    </>
  );
}
