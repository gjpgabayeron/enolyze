import { useEffect, useRef, useState } from 'react';

import wineBottle from '../assets/home/wine-bottle.svg';
import { useBaselines } from '../hooks/useBaselines';
import { clamp01 } from '../lib/clamp';
import { setLabelUnroll } from '../lib/label-unroll';
import { LabelPlate } from './LabelPlate';
import { ProcessVisuals } from './ProcessVisuals';
import { SectionRule } from './SectionRule';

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
const WIDE_QUERY = '(min-width: 1360px)';

type StepData = (typeof STEPS)[number];

/** One step's copy. The number is set in Plex, not Cal Sans: figures never use
 *  the display face (docs/design-system.md, Faces). */
function Step({ step }: { step: StepData }) {
  return (
    <div>
      <p className="font-sans text-sm font-medium tabular-nums tracking-[0.18em] text-burgundy">
        {step.number}
      </p>
      <h3 className="mt-3 font-cal text-xl leading-[1.05] tracking-[-0.03em] sm:text-2xl xl:text-display xl:leading-none">
        {step.title}
      </h3>
      <p className="mt-3 text-base leading-6 text-ink-soft xl:mt-4 xl:text-lg xl:leading-7">
        {step.body}
      </p>
    </div>
  );
}

/** The section header runs the full width of the frame, not the left column:
 *  one line at the poster size, with the rail directly beneath it. */
function ProcessHeading() {
  return (
    <>
      <p className="font-cal text-sm uppercase tracking-[0.18em] text-burgundy">How it works</p>
      <h2 className="mt-3 font-cal text-2xl leading-[0.95] tracking-[-0.035em] sm:text-display lg:text-poster xl:mt-4 xl:text-hero">
        From a lab value to an estimate.
      </h2>
    </>
  );
}

/** The rail under the header: one continuous fill, driven by the pin's
 *  progress. There is no counter beside it; the step number already sits on
 *  the active step, and the rail is long enough to read at a glance. */
function ProcessProgress() {
  return (
    <div className="mt-7 xl:mt-9">
      <div className="relative h-0.5 w-full max-w-[360px] rounded-full bg-ink/15 xl:max-w-[560px]">
        <span
          aria-hidden
          className="process-progress-fill absolute inset-y-0 left-0 rounded-full bg-burgundy"
        />
        {STEPS.slice(0, -1).map((step, index) => (
          <span
            key={step.number}
            aria-hidden
            className="absolute top-1/2 size-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-ink/30 bg-page"
            style={{ left: `${((index + 1) / COUNT) * 100}%` }}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * The pinned explanation under the hero.
 *
 * At `lg` the frame is pinned for 160dvh and the scroll does not move anything
 * up the screen. Instead the pin's progress swaps which step is visible: one
 * step of copy on the left, one annotation around the shared 3D bottle on the
 * right, and a full-width rail under the header reporting where in the sequence
 * the reader is. The bottle itself does not turn; it is the object the copy is
 * about, not a second progress bar.
 *
 * Below `lg` the section is a normal reading column with the SVG bottle.
 */
export function ProcessSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const meta = useBaselines();
  // The plate needs the room of a wide desktop frame: below this the headline
  // and the sheet share the same band of the screen. Narrower desktops keep the
  // annotation card they have always had.
  const [wide, setWide] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(WIDE_QUERY).matches,
  );
  const wideRef = useRef(wide);
  const metaRef = useRef(false);
  metaRef.current = meta !== null;
  // Two thresholds, because the sheet has two jobs. `labelUnrolling` starts the
  // unroll, steps the annotation card aside and raises the section's stacking
  // level; `labelReady` eventually lets the sheet take focus, once enough of it
  // has unrolled to read. The plate only exists once the API has answered: with
  // the API down the section behaves exactly as it did before the plate.
  const [labelUnrolling, setLabelUnrolling] = useState(false);
  const [labelReady, setLabelReady] = useState(false);
  const labelActive = meta !== null && wide && labelUnrolling;

  useEffect(() => {
    const query = window.matchMedia(WIDE_QUERY);
    const onChange = () => {
      wideRef.current = query.matches;
      setWide(query.matches);
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let cancelled = false;
    let observer: IntersectionObserver | undefined;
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
        const items = Array.from(
          section.querySelectorAll<HTMLElement>('[data-process-step], [data-process-visual]'),
        );
        if (!items.length) return;

        let active = -1;
        const setActive = (index: number) => {
          if (index === active) return;
          active = index;
          for (const item of items) {
            item.dataset.active = String(Number(item.dataset.index) === index);
          }
        };
        setActive(0);

        const trigger = ScrollTrigger.create({
          trigger: section,
          start: 'top top',
          end: '+=160%',
          pin: true,
          // Explicit: ScrollTrigger turns pin spacing off by default when the
          // pinned element's parent is a flex container.
          pinSpacing: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            section.style.setProperty('--process-progress', self.progress.toFixed(4));
            setActive(Math.min(COUNT - 1, Math.floor(self.progress * COUNT)));

            // The sheet is not a reward at the end of the pin; it is unrolled by
            // the reader's own scroll through the last quarter of it, and the
            // bottle recedes by the same amount. One gesture, one number.
            const unroll = wideRef.current ? clamp01((self.progress - 0.75) / 0.25) : 0;
            section.style.setProperty('--label-unroll', unroll.toFixed(4));
            // With no baselines there is no sheet, so the bottle must not recede
            // for one: the section keeps its pre-plate behaviour.
            const hasPlate = metaRef.current;
            setLabelUnroll(hasPlate ? unroll : 0);
            setLabelUnrolling(hasPlate && unroll > 0);
            setLabelReady(hasPlate && unroll > 0.5);
          },
        });

        return () => {
          trigger.kill();
          setLabelUnroll(0);
          section.style.removeProperty('--label-unroll');
          setLabelUnrolling(false);
          setLabelReady(false);
        };
      });

      revert = () => mm.revert();
      ScrollTrigger.refresh();
    };

    observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer?.disconnect();
        observer = undefined;
        void setup();
      },
      { rootMargin: '400px' },
    );
    observer.observe(section);

    return () => {
      cancelled = true;
      observer?.disconnect();
      revert?.();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="how-it-works-pinned"
      className="relative"
      aria-label="How it works"
      data-label-active={labelActive ? 'true' : 'false'}
      data-label-ready={labelReady ? 'true' : 'false'}
    >
      <SectionRule />
      {/* Below `lg`: the same steps in reading order, no pinned scene. */}
      <div className="mx-auto max-w-[1440px] px-6 py-20 sm:px-16 lg:hidden">
        <ProcessHeading />

        <img
          src={wineBottle}
          alt=""
          aria-hidden
          className="mx-auto mt-12 h-[38vh] max-h-[420px] w-auto"
        />

        <ol className="mt-12 grid gap-12 sm:grid-cols-2">
          {STEPS.map((step) => (
            <li key={step.number}>
              <Step step={step} />
            </li>
          ))}
        </ol>

        {meta && (
          <div className="mt-16 max-w-[440px]">
            <LabelPlate meta={meta} />
          </div>
        )}
      </div>

      {/* `lg` and up: pinned frame. The bottle slot is a full-height overlay so
          the shared scene keeps landing on the frame's centre; the reading
          cluster sits on top of it and is centred as one block, which splits the
          whitespace evenly instead of stacking everything against the top. */}
      <div className="relative hidden h-dvh lg:block">
        <div className="absolute inset-0 mx-auto grid max-w-[1440px] grid-cols-2 gap-16 px-6 sm:px-16">
          <div aria-hidden />
          <div data-process-bottle className="relative flex h-full items-center justify-center">
            <img
              src={wineBottle}
              alt=""
              aria-hidden
              className="bottle-fallback process-bottle w-auto transition-opacity duration-200"
            />
            <ProcessVisuals />
          </div>
        </div>

        <div className="relative z-20 mx-auto flex h-full max-w-[1440px] flex-col justify-center px-6 sm:px-16">
          <ProcessHeading />
          <ProcessProgress />

          <div className="mt-12 grid grid-cols-2 gap-16 xl:mt-14">
            <div className="grid min-w-0">
              {STEPS.map((step, index) => (
                <div
                  key={step.number}
                  data-process-step
                  data-index={index}
                  data-active={index === 0 ? 'true' : 'false'}
                  className="col-start-1 row-start-1"
                >
                  <Step step={step} />
                </div>
              ))}
            </div>
            <div aria-hidden />
          </div>

          {/* The plate lands under the bottle at the last beat, in the same
              right column the bottle occupies. It unrolls from its top edge as
              the pin's last quarter is scrolled, and is inert until enough of
              it has opened to read. */}
          {meta && (
            <div className="pointer-events-none absolute inset-0 hidden grid-cols-2 gap-16 px-6 sm:px-16 min-[1360px]:grid">
              <div aria-hidden />
              <div className="relative flex items-end justify-end">
                <div
                  className="pointer-events-auto mb-[6vh] w-[440px] min-[1440px]:w-[490px]"
                  inert={!labelReady}
                >
                  <LabelPlate meta={meta} active={labelActive} scrubbed />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
