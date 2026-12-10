import arrowRight from '../assets/home/arrow-right.svg';

const SIMULATOR_URL = '/simulator';
const REPOSITORY_URL = 'https://github.com/gjpgabayeron/enolyze';

/** The last call to action before the footer. One primary action, the same
 *  label the hero uses, plus the repository link for readers who want the code
 *  instead of the sandbox. */
export function StartSection() {
  return (
    <section aria-labelledby="start-heading" className="relative bg-burgundy">
      <div className="mx-auto max-w-[1440px] px-6 py-24 sm:px-16 lg:py-32">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-end lg:gap-16">
          <div className="lg:col-span-7">
            <h2
              id="start-heading"
              className="font-cal text-poster leading-[0.95] tracking-[-0.035em] text-paper xl:text-hero"
            >
              Start with a real wine.
            </h2>
            <p className="mt-6 max-w-[52ch] text-lg leading-8 text-paper/80">
              Pick a red or a white, move one measurement, and read the expected score with its
              typical error. No account, no saved data, no setup.
            </p>
          </div>

          <div className="flex flex-col items-start gap-5 lg:col-span-5 lg:items-end">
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
