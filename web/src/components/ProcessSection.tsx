import { useEffect, useRef } from 'react';

import splatLeft from '../assets/home/splat-hiw-a.svg';
import splatRight from '../assets/home/splat-hiw-b.svg';
import glassLine from '../assets/home/splat-hiw-c.svg';
import wineBottle from '../assets/home/wine-bottle.svg';
import { PROCESS_PIN } from '../lib/scroll';
import { setProcessStep } from '../lib/process-step';

const STEPS = [
  {
    number: '01',
    title: 'Read the chemistry',
    body: 'The template is a real red or white wine row: eleven lab measurements, from acidity and sulfur dioxide to alcohol and density.',
  },
  {
    number: '02',
    title: 'Score the starting point',
    body: 'The model estimates a quality score for that row. That estimate is the baseline score every change is measured against.',
  },
  {
    number: '03',
    title: 'Move one value',
    body: "Each slider changes one measurement. The API re-scores the template with only that value changed, so the difference is that parameter's contribution.",
  },
  {
    number: '04',
    title: 'Read the estimate and its error',
    body: 'The app shows the new score, the change, the interaction residual, a typical-error band, and any realism warnings. It is an estimate, not a recommendation.',
  },
];

const COUNT = STEPS.length;

type StepData = (typeof STEPS)[number];

/** One step's copy, with the frame's dash row underneath it: one dash per step,
 *  the current one in burgundy. The number is set in Plex, not Cal Sans: figures
 *  never use the display face (docs/design-system.md, Faces). */
function Step({ step, index }: { step: StepData; index: number }) {
  return (
    <div>
      <p className="font-sans text-base font-medium tabular-nums tracking-[0.18em] text-burgundy">
        {step.number}
      </p>
      <h3 className="mt-3 font-cal text-2xl leading-none tracking-[-0.03em] sm:text-display lg:text-display">
        {step.title}
      </h3>
      <p className="mt-4 max-w-[39ch] text-base leading-6 text-ink-soft lg:text-lg lg:leading-8">
        {step.body}
      </p>
      {/* The dash row reports position inside the pinned frame; below `lg` there
          is no frame, so the tablet and phone layouts drop it. */}
      <div aria-hidden className="mt-8 hidden items-center gap-2 lg:flex">
        {STEPS.map((item, dash) => (
          <span
            key={item.number}
            className={`block h-1 w-[100px] transition-colors duration-300 ${
              dash === index ? 'bg-burgundy' : 'bg-ink/15'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

/** The section header: kicker and the one line that names the section's job. */
function ProcessHeading() {
  return (
    <>
      <p className="font-cal text-base uppercase tracking-[0.18em] text-burgundy">How it works</p>
      <h2 className="mt-4 max-w-[820px] font-cal text-2xl leading-[0.95] tracking-[-0.035em] sm:text-display lg:text-hero">
        From a lab value to an estimate.
      </h2>
    </>
  );
}

/** The grey ink field behind the copy. Decorative, and only where the pinned
 *  frame has room for it: a large splatter bleeding off the top-left corner, a
 *  second on the right, and a faint wine-glass line drawing between them. */
function ProcessArt() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <img
        src={splatLeft}
        alt=""
        className="absolute top-[-13%] left-[-14%] w-[46%] max-w-[706px]"
      />
      <img
        src={splatRight}
        alt=""
        className="absolute top-[36%] left-[66%] w-[33%] max-w-[512px]"
      />
      <img
        src={glassLine}
        alt=""
        className="absolute top-[42%] left-[54%] h-[26%] w-auto -rotate-[20deg]"
      />
    </div>
  );
}

/**
 * The pinned explanation under the hero.
 *
 * At `lg` the frame is pinned for 160dvh and the scroll does not move anything
 * up the screen. Instead the pin's progress swaps which step is visible: one
 * step of copy on the left, the shared 3D bottle leaning on the right exactly
 * where the reference draws it, and one dash per step under the copy reporting
 * where in the sequence the reader is. The bottle itself does not turn; it is
 * the object the copy is about, not a second progress bar.
 *
 * Below `lg` the section is a normal reading column with the SVG bottle.
 */
export function ProcessSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let cancelled = false;
    let revert: (() => void) | undefined;

    const setup = async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        const items = Array.from(section.querySelectorAll<HTMLElement>('[data-process-step]'));
        if (!items.length) return;

        let active = -1;
        const setActive = (index: number) => {
          if (index === active) return;
          active = index;
          for (const item of items) {
            item.dataset.active = String(Number(item.dataset.index) === index);
          }
          setProcessStep({ step: index });
        };
        setActive(0);

        const trigger = ScrollTrigger.create({
          trigger: section,
          start: 'top top',
          end: `+=${PROCESS_PIN * 100}%`,
          pin: true,
          // Explicit: ScrollTrigger turns pin spacing off by default when the
          // pinned element's parent is a flex container.
          pinSpacing: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            section.style.setProperty('--process-progress', self.progress.toFixed(4));
            setActive(Math.min(COUNT - 1, Math.floor(self.progress * COUNT)));
          },
          // The support cards are drawn outside this section, so they need to
          // know when the pin owns the viewport, not just which beat is up.
          onToggle: (self) => setProcessStep({ active: self.isActive }),
        });

        return () => {
          trigger.kill();
          setProcessStep({ active: false });
        };
      });

      revert = () => mm.revert();
      ScrollTrigger.refresh();
      // Both pinned sections import GSAP asynchronously, so whichever finishes
      // first computes the other one's start from a layout that is still missing
      // a pin spacer. One refresh on the next frame puts the whole stack right,
      // whichever order the imports resolved in.
      requestAnimationFrame(() => ScrollTrigger.refresh());
    };

    // The pin has to exist before the first paint of the journey: the shared
    // bottle measures the section's spacer to know where to stand, and a pin
    // added later would move every section below it under the reader.
    void setup();

    return () => {
      cancelled = true;
      revert?.();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="how-it-works-pinned"
      className="relative bg-page"
      aria-label="How it works"
    >
      {/* Below `lg`: the same steps in reading order, no pinned scene. */}
      <div className="relative mx-auto max-w-[1440px] overflow-hidden px-6 py-20 sm:px-16 lg:hidden">
        <img
          src={splatLeft}
          alt=""
          aria-hidden
          className="pointer-events-none absolute -top-10 -left-24 w-[70%] max-w-[420px]"
        />
        <div className="relative">
          <ProcessHeading />

          <ol className="mt-10 grid gap-10 sm:grid-cols-2 sm:gap-x-12 lg:mt-12 lg:gap-12">
            {STEPS.map((step, index) => (
              <li key={step.number}>
                <Step step={step} index={index} />
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* `lg` and up: pinned frame. The bottle slot is the reference's own bottle
          rectangle (a 702Ã—704 box at x 770, y 96 of 1536Ã—900), so the shared scene
          lands the bottle where the frame draws it â€” leaning at 45 degrees, its
          neck to the upper right. The reading cluster sits on top of it. */}
      <div className="relative hidden h-dvh overflow-hidden bg-page lg:block">
        <ProcessArt />

        <div
          data-process-bottle
          data-tilt={-Math.PI / 4}
          className="absolute top-[6.1%] left-[50%] flex h-[87.3%] w-[46%] items-center justify-center"
        >
          <img
            src={wineBottle}
            alt=""
            aria-hidden
            className="bottle-fallback h-full w-auto transition-opacity duration-200"
          />
        </div>

        <div className="relative z-20 mx-auto flex h-full max-w-[1440px] flex-col justify-center px-6 sm:px-16">
          <div className="max-w-[800px]">
            <ProcessHeading />

            <div className="mt-12 grid xl:mt-16">
              {STEPS.map((step, index) => (
                <div
                  key={step.number}
                  data-process-step
                  data-index={index}
                  data-active={index === 0 ? 'true' : 'false'}
                  className="col-start-1 row-start-1"
                >
                  <Step step={step} index={index} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
