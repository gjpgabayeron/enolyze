import arrowRight from '../assets/home/arrow-right.svg';
import wineBottle from '../assets/home/wine-bottle.svg';
import wineGlass from '../assets/home/wine-glass.png';
import { FieldTexture } from './FieldTexture';

const SIMULATOR_URL = '/simulator';
const REPOSITORY_URL = 'https://github.com/gjpgabayeron/enolyze';

/**
 * The last call to action: the burgundy field again, 500 of 1536 tall in the
 * reference, with the transparent glass behind the bottle's shoulder and the
 * bottle standing upright on the band.
 *
 * The bottle is drawn by the shared canvas that spans the landing; the slot
 * below (`data-cta-bottle`) is only the SVG fallback and the geometry the
 * three.js journey measures against. It is never a second bottle.
 */
export function StartSection() {
  return (
    <section
      id="start"
      aria-labelledby="start-heading"
      className="relative overflow-hidden text-paper lg:h-[30rem]"
    >
      {/* The field is its own layer at level zero so it sits under the shared
          canvas, while the glass is at level thirty and paints over the bottle
          that canvas draws. One section, three stacking levels. */}
      <div aria-hidden className="absolute inset-0 z-0 bg-burgundy">
        <FieldTexture />
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-30 mx-auto hidden max-w-[1440px] lg:block"
      >
        <img src={wineGlass} alt="" className="absolute bottom-[8%] left-[47%] h-[71%] w-auto" />
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 mx-auto hidden max-w-[1440px] lg:block"
      >
        <div
          data-cta-bottle
          className="absolute bottom-[11%] left-[50%] flex h-[119%] w-[24.4%] items-end justify-center"
        >
          <img src={wineBottle} alt="" className="bottle-fallback h-full w-auto" />
        </div>
      </div>

      <div className="relative z-20 mx-auto flex h-full max-w-[1440px] flex-col justify-center px-6 py-16 sm:px-16 lg:py-0">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2
              id="start-heading"
              className="font-cal text-poster leading-[0.95] tracking-[-0.035em] text-paper xl:text-hero"
            >
              Start with a real wine.
            </h2>
            <p className="mt-6 max-w-[39ch] text-base leading-7 text-paper/80 lg:text-lg lg:leading-8">
              Pick a red or a white, move one measurement, and read the expected score with its
              typical error. No account, no saved data, no setup.
            </p>
          </div>

          <div className="flex flex-col items-start gap-5 lg:items-end">
            <a
              href={SIMULATOR_URL}
              className="group inline-flex items-center justify-center gap-3 border-4 border-paper px-5 py-3 font-cal text-xl leading-none tracking-[-0.02em] text-paper transition-colors hover:bg-paper hover:text-burgundy focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper"
            >
              START ENOLYZING
              <img
                src={arrowRight}
                alt=""
                aria-hidden
                className="size-6 brightness-0 invert transition group-hover:invert-0"
              />
            </a>
            <a
              href={REPOSITORY_URL}
              target="_blank"
              rel="noreferrer"
              className="font-cal text-base tracking-[-0.02em] text-paper/80 underline underline-offset-4 transition-colors hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper"
            >
              View the source
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
