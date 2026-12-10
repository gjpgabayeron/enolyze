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

const REPOSITORY_URL = 'https://github.com/gjpgabayeron/enolyze';
const SIMULATOR_URL = '?view=simulator';

/**
 * Landing page.
 *
 * Two compositions from the same frame pair, not one layout squeezed:
 *
 * - Phone (Figma `Mobile`, node 1730:8761): the wordmark is re-set as two
 *   stacked letter columns, the bottle stands upright on top of them, and the
 *   CTA centres underneath.
 * - Tablet and up (Figma `Homepage`, node 1730:8693): the horizontal wordmark,
 *   with the bottle in the flow below `xl` and as a 45° background layer above
 *   it. The three layers must stay in this order: solid wordmark, bottle,
 *   outline wordmark.
 */
export function HomePage() {
  return (
    <div className="home-page relative min-h-dvh overflow-x-hidden bg-white text-black">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-10"
        style={{
          backgroundImage: `url(${paperTexture})`,
          backgroundSize: '1024px 1024px',
          backgroundRepeat: 'repeat',
        }}
      />

      <header className="relative z-50 flex h-14 items-center justify-between px-4 sm:px-16">
        <a
          href="?"
          aria-label="Enolyzer home"
          className="block size-8 rounded-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy"
        >
          <img src={appIcon} alt="" className="block size-8" />
        </a>

        <nav
          aria-label="Primary"
          className="flex items-center gap-4 font-cal text-base tracking-[-0.02em]"
        >
          <a
            href={`${SIMULATOR_URL}#about`}
            className="transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy"
          >
            ABOUT
          </a>
          <a
            href={REPOSITORY_URL}
            target="_blank"
            rel="noreferrer"
            className="transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy"
          >
            GITHUB
          </a>
        </nav>
      </header>

      <main className="relative flex min-h-[calc(100dvh-3.5rem)] flex-col">
        <h1 className="sr-only">Enolyzer — a wine-chemistry sandbox</h1>

        {/* Phone: `px-[15.5vw]` is the frame's 64px gutter at its 412px width and
            eases down on narrower phones; the bottle is inset 15% top and bottom,
            so it and the wordmark both scale with the height of the screen. */}
        <section className="relative flex h-[calc(100dvh-3.5rem)] flex-col sm:hidden">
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

          <div className="relative flex min-h-0 flex-1 flex-col items-center justify-between px-[15.5vw] pt-8 pb-16">
            <p className="font-cal text-base leading-[19px] tracking-[-0.02em]">
              A WINE-CHEMISTRY SANDBOX
            </p>

            <div className="flex min-h-0 w-full flex-1 items-center justify-center gap-[76px] py-9">
              <img src={wordmarkStackLeft} alt="" aria-hidden className="block h-full w-auto" />
              <img src={wordmarkStackRight} alt="" aria-hidden className="block h-full w-auto" />
            </div>

            <a
              href={SIMULATOR_URL}
              className="group inline-flex items-center justify-center gap-2.5 border-2 border-burgundy px-3 py-1 font-cal text-base leading-[19px] tracking-[-0.02em] text-burgundy transition-colors hover:bg-burgundy hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy"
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

        {/* Tablet and desktop: the original composition, unchanged. */}
        <section className="relative hidden flex-1 flex-col px-6 py-6 sm:flex sm:px-16 sm:py-8">
          {/* `my-auto` centres the block when the viewport is tall enough and lets
              it scroll from the top when it is not; `justify-center` would push the
              eyebrow above the scroll area on short, wide screens. */}
          <div className="relative my-auto flex flex-col items-start gap-6 sm:gap-8 xl:gap-16">
            <div className="flex w-full flex-col gap-4">
              <p className="font-cal text-lg leading-none tracking-[-0.02em] sm:text-2xl">
                A WINE-CHEMISTRY SANDBOX
              </p>

              <div className="relative w-full">
                <img src={wordmark} alt="" aria-hidden className="block w-full" />
                <img
                  src={wordmarkOutline}
                  alt=""
                  aria-hidden
                  className="pointer-events-none absolute inset-0 z-30 hidden w-full xl:block"
                />
              </div>
            </div>

            {/* Below `xl` the bottle leaves the absolute layer and sits in the flow,
                so it cannot cover the CTA or the eyebrow. */}
            <div
              aria-hidden
              className="hero-bottle-block pointer-events-none flex w-full items-center justify-center xl:hidden"
            >
              <img src={wineBottle} alt="" className="hero-bottle-inline w-auto rotate-45" />
            </div>

            <div className="flex w-full justify-end">
              <a
                href={SIMULATOR_URL}
                className="group inline-flex items-center justify-center gap-2.5 border-4 border-burgundy px-4 py-2 font-cal text-xl leading-none tracking-[-0.02em] text-burgundy transition-colors hover:bg-burgundy hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy sm:text-2xl"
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

          {/* Background layer at `xl`: the 3D bottle when the device gate passes
              (ADR-0005), the SVG otherwise — and always in the DOM behind it. */}
          <Bottle3D />
        </section>
      </main>

      {/* CC BY 4.0 attribution for the bottle model (spec 0002 §7). The licence
          text lives next to the GLB; this is the credit the licence requires. */}
      <p className="absolute right-4 bottom-2 z-50 text-[10px] leading-4 text-black/45 sm:right-16">
        Bottle model:{' '}
        <a
          href="https://sketchfab.com/3d-models/3d-wine-bottle-model-399587f06b894b00bea59ee03841dbb6"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2 hover:text-black/70"
        >
          “3D Wine Bottle” by Johana-PS
        </a>
        , CC BY 4.0
      </p>
    </div>
  );
}
