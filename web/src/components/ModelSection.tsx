import { useEffect, useRef, useState } from 'react';

import glassLine from '../assets/home/splat-model-a.svg';
import splatLeft from '../assets/home/splat-model-b.svg';
import splatRight from '../assets/home/splat-model-c.svg';
import wineBottle from '../assets/home/wine-bottle.svg';
import { MODEL_PIN } from '../lib/scroll';

/** Real values, not decoration: `artifacts/final_metrics.json` and
 *  `artifacts/model_meta.json`, via `docs/landing-content-brief.md` §3.
 *  Model metrics keep two decimals, matching the simulator's About panel. */
const METRICS = [
  {
    label: 'Holdout RMSE',
    value: '0.66',
    gloss: 'Typical miss, in quality points.',
  },
  {
    label: 'Holdout MAE',
    value: '0.51',
    gloss: 'Average absolute miss.',
  },
  {
    label: 'Holdout R²',
    value: '0.42',
    gloss: 'Share of the variation in scores the model accounts for.',
  },
  {
    label: 'Wines held out',
    value: '1,064',
    gloss: 'Set aside to measure the final error.',
  },
];

/** Permutation importance on the holdout set. The bar lengths are the real
 *  ratios against alcohol, the largest. */
const IMPORTANCE = [
  { label: 'Alcohol', value: '0.16', width: 100 },
  { label: 'Volatile acidity', value: '0.06', width: 40 },
  { label: 'Wine colour', value: '0.04', width: 27 },
  { label: 'Free SO₂', value: '0.04', width: 26 },
  { label: 'Sulphates', value: '0.02', width: 13 },
];

const ARTIFACT = [
  { label: 'Estimator', value: 'ExtraTreesRegressor' },
  { label: 'Trees', value: '300' },
  { label: 'Inputs', value: '11 measurements + colour' },
  { label: 'Training rows', value: '5,320 cleaned' },
  { label: 'Derived features', value: 'None' },
];

const BEATS = 3;

/** The section's own label, repeated above each beat: the frame reads as one
 *  chapter with three pages, not three unrelated sections. */
function Kicker() {
  return <p className="font-cal text-base uppercase tracking-[0.18em] text-burgundy">The model</p>;
}

/** One dash per beat, the current one in burgundy. */
function Dashes({ index }: { index: number }) {
  return (
    <div aria-hidden className="flex items-center gap-2">
      {Array.from({ length: BEATS }, (_, dash) => (
        <span
          key={dash}
          className={`block h-1 w-[100px] transition-colors duration-300 ${
            dash === index ? 'bg-burgundy' : 'bg-ink/15'
          }`}
        />
      ))}
    </div>
  );
}

function Metrics() {
  return (
    <>
      <dl className="mt-10 grid grid-cols-2 gap-x-8 gap-y-8 border-t border-ink/10 pt-6 lg:mt-12 lg:grid-cols-4">
        {METRICS.map((metric) => (
          <div key={metric.label}>
            <dt className="label text-ink-soft">{metric.label}</dt>
            <dd className="mt-2 font-sans text-display leading-none tabular-nums tracking-[-0.03em]">
              {metric.value}
            </dd>
            <dd className="mt-3 max-w-[24ch] text-xs leading-4 text-ink-soft">{metric.gloss}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 max-w-[70ch] text-sm leading-6 text-ink-soft">
        The holdout was examined during revisions, so this is a repeated-holdout estimate. The
        shipped artifact was then refit on all 5,320 cleaned rows.
      </p>
    </>
  );
}

function Importance() {
  return (
    <>
      <dl className="mt-8">
        {IMPORTANCE.map((feature, index) => (
          <div
            key={feature.label}
            className="grid grid-cols-[minmax(0,6.5rem)_1fr_2.5rem] items-center gap-4 border-b border-ink/10 py-3 last:border-0 sm:grid-cols-[minmax(0,9rem)_1fr_3rem]"
          >
            <dt className="text-sm leading-5">{feature.label}</dt>
            <dd className="relative h-2">
              <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-ink/15" />
              <span
                aria-hidden
                data-bar
                className="absolute inset-y-0 left-0 bg-burgundy"
                style={{ width: `${feature.width}%`, transitionDelay: `${index * 70}ms` }}
              />
            </dd>
            <dd className="text-right font-sans text-sm tabular-nums text-ink-soft">
              {feature.value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 max-w-[46ch] text-sm leading-6 text-ink-soft">
        Wine colour is a flag rather than a slider. The model has no grape, vintage, or oak input to
        lean on.
      </p>
    </>
  );
}

function Artifact() {
  return (
    <div className="rounded-surface border border-ink/10 bg-page p-6 lg:p-7">
      <p className="label text-ink-soft">The shipped artifact</p>
      <dl className="mt-4 divide-y divide-ink/10">
        {ARTIFACT.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-6 py-2">
            <dt className="shrink-0 text-sm leading-5 text-ink-soft">{row.label}</dt>
            <dd className="text-right font-sans text-sm leading-5 tabular-nums">{row.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-xs leading-5 text-ink-soft">
        ExtraTrees averages 300 independent trees. No derived ratio or log transform cleared the
        adoption threshold, so the raw measurements ship.
      </p>
    </div>
  );
}

/** The grey ink field, drawn where the frame puts it: one wash behind the copy,
 *  one off the right edge, and the glass line drawing under the attribution. */
function ModelArt() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <img
        src={splatLeft}
        alt=""
        className="absolute -top-[12%] -left-[12%] w-[48%] max-w-[721px]"
      />
      <img
        src={splatRight}
        alt=""
        className="absolute top-[28%] -right-[6%] w-[36%] max-w-[565px]"
      />
    </div>
  );
}

/**
 * Where the number comes from.
 *
 * The same narrative device as How It Works: at `lg` the frame is pinned and
 * the scroll swaps one beat at a time — the model and its error, then what it
 * leans on, then what it cannot see. The shared 3D bottle arrives from the
 * process slot on the first beat and stands at the right through all three,
 * so the section reads as the next page of one continuous scene.
 *
 * Below `lg` the beats are ordinary stacked blocks: nothing is pinned, nothing
 * is hidden, and the SVG bottle is the artwork.
 */
export function ModelSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);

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
        const items = section.querySelectorAll<HTMLElement>('[data-model-step]');
        if (!items.length) return;

        setStep(0);

        const trigger = ScrollTrigger.create({
          trigger: section,
          start: 'top top',
          end: `+=${MODEL_PIN * 100}%`,
          pin: true,
          pinSpacing: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            setStep(Math.min(items.length - 1, Math.floor(self.progress * items.length)));
          },
        });

        return () => trigger.kill();
      });

      revert = () => mm.revert();
      ScrollTrigger.refresh();
      // See ProcessSection: the two pinned sections set up in whichever order
      // their GSAP import resolves, so one refresh on the next frame is what
      // guarantees both starts are measured against the final spacer layout.
      requestAnimationFrame(() => ScrollTrigger.refresh());
    };

    // Unlike the process frame, this one cannot wait for proximity: its pin is
    // two sections below the fold, and adding the spacer late would shove the
    // call to action down under the reader. Set it up with the page.
    void setup();

    return () => {
      cancelled = true;
      revert?.();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="model"
      aria-labelledby="model-heading"
      className="relative bg-page"
    >
      {/* Below `lg`: the three beats in reading order. */}
      <div className="relative mx-auto max-w-[1440px] px-6 py-20 sm:px-16 lg:hidden">
        <img
          src={splatLeft}
          alt=""
          aria-hidden
          className="pointer-events-none absolute -top-12 -left-24 w-[70%] max-w-[420px]"
        />

        <div className="relative">
          <Kicker />
          <h2
            id="model-heading"
            className="mt-4 max-w-[18ch] font-cal text-2xl leading-[0.95] tracking-[-0.035em] sm:text-poster"
          >
            One model for eleven measurements.
          </h2>
          <p className="mt-5 max-w-[52ch] text-base leading-7 text-ink-soft">
            Enolyzer ships a single pooled model for red and white. It learns from 5,320 cleaned
            wine rows, each pairing eleven routine lab measurements with a sensory quality score.
            The estimate in the sandbox comes from that one artifact.
          </p>
          <Metrics />

          <h3 className="mt-16 font-cal text-2xl leading-[1.02] tracking-[-0.03em]">
            What it relies on.
          </h3>
          <p className="mt-3 max-w-[52ch] text-base leading-7 text-ink-soft">
            Permutation importance on the holdout set. It says which measurements the model uses to
            separate rows. It does not say which way a change pushes the score.
          </p>
          <Importance />
          <div className="mt-10">
            <Artifact />
          </div>

          <div className="mt-16 border-t border-ink/10 pt-10">
            <h3 className="font-cal text-2xl leading-[1.02] tracking-[-0.03em]">
              What it cannot see.
            </h3>
            <div className="mt-8 grid gap-8 sm:grid-cols-2">
              <div>
                <p className="label text-ink-soft">Not an input</p>
                <p className="mt-3 text-base leading-7">
                  Grape variety, vintage, climate, oak, yeast, tannin, phenolics. The data is
                  Portuguese Vinho Verde, red and white, so other regions and styles sit outside the
                  training distribution.
                </p>
              </div>
              <div>
                <p className="label text-ink-soft">Where errors grow</p>
                <p className="mt-3 text-base leading-7">
                  Tree models cannot extrapolate past the observed ranges, and 82.8% of the rows sit
                  at quality 5 to 7. Rare excellent and rare defective wines are pulled toward the
                  middle.
                </p>
              </div>
            </div>
            <p className="mt-10 max-w-[78ch] text-sm leading-6 text-ink-soft">
              Data: UCI Wine Quality (Cortez et al., 2009), CC BY 4.0. Portuguese Vinho Verde; 6,497
              raw records, 5,320 after removing 1,177 exact duplicates.
            </p>
          </div>
        </div>
      </div>

      {/* `lg` and up: one pinned frame, three beats in one grid cell, the shared
          bottle standing at the right. The beats share a cell so swapping them
          cannot move the bottle. */}
      <div className="relative hidden h-dvh overflow-hidden bg-page lg:block">
        <ModelArt />

        {/* One horizontal bottle for the whole model sheet, as the reference
            draws it: 702×704 at x 1234, y −278 rotated −45°, which lands it
            lying across the top right, neck to the right, over the metrics. The
            slot's height is the bottle's *length* because the scene rotates it
            a quarter turn. */}
        <div
          data-model-bottle
          data-tilt={-Math.PI / 2}
          aria-hidden
          className="pointer-events-none absolute flex items-center justify-center"
          style={{ top: '-80px', left: '50%', width: '48%', height: '92%' }}
        >
          <img
            src={wineBottle}
            alt=""
            aria-hidden
            className="bottle-fallback h-full w-auto rotate-90 transition-opacity duration-200"
          />
        </div>

        <div className="relative z-20 mx-auto h-full max-w-[1440px] px-6 sm:px-16">
          {/* The chapter label and the beat's own heading hold the same place on
              every beat — only the evidence under them changes — and the limits
              beat pushes its two columns to the bottom edge. */}
          <div className="flex h-full flex-col pt-[19vh]">
            <Kicker />
            <div className="grid flex-1 pt-4">
              <div
                data-model-step
                data-index={0}
                data-active={step === 0}
                inert={step !== 0}
                className="col-start-1 row-start-1 flex flex-col"
              >
                <h2
                  id="model-heading"
                  className="max-w-[18ch] font-cal text-poster leading-[0.95] tracking-[-0.035em] xl:text-hero"
                >
                  One model for eleven measurements.
                </h2>
                <p className="mt-5 max-w-[52ch] text-base leading-7 text-ink-soft xl:text-lg xl:leading-8">
                  Enolyzer ships a single pooled model for red and white. It learns from 5,320
                  cleaned wine rows, each pairing eleven routine lab measurements with a sensory
                  quality score. The estimate in the sandbox comes from that one artifact.
                </p>
                <Metrics />
              </div>

              <div
                data-model-step
                data-index={1}
                data-active={step === 1}
                inert={step !== 1}
                className="col-start-1 row-start-1 flex flex-col"
              >
                <h3 className="font-cal text-poster leading-[0.95] tracking-[-0.035em] xl:text-hero">
                  What it relies on.
                </h3>
                <div className="mt-6 grid gap-10 lg:grid-cols-12 lg:gap-8">
                  <div className="lg:col-span-7">
                    <p className="max-w-[46ch] text-base leading-7 text-ink-soft xl:text-lg xl:leading-8">
                      Permutation importance on the holdout set. It says which measurements the
                      model uses to separate rows. It does not say which way a change pushes the
                      score.
                    </p>
                    <Importance />
                  </div>
                  {/* Compact on purpose: the shared bottle leans over this corner
                      of the sheet, and the table has to clear it. */}
                  <aside className="lg:col-span-4 lg:col-start-9 lg:mt-24">
                    <Artifact />
                  </aside>
                </div>
              </div>

              <div
                data-model-step
                data-index={2}
                data-active={step === 2}
                inert={step !== 2}
                className="col-start-1 row-start-1 flex flex-col"
              >
                <h3 className="font-cal text-poster leading-[0.95] tracking-[-0.035em] xl:text-hero">
                  What it cannot see.
                </h3>
                <div className="mt-10 flex flex-1 flex-col justify-end pb-[10vh]">
                  <div className="grid gap-10 sm:grid-cols-2">
                    <div>
                      <p className="label text-ink-soft">Not an input</p>
                      <p className="mt-3 max-w-[42ch] text-base leading-7 xl:text-lg xl:leading-8">
                        Grape variety, vintage, climate, oak, yeast, tannin, phenolics. The data is
                        Portuguese Vinho Verde, red and white, so other regions and styles sit
                        outside the training distribution.
                      </p>
                    </div>
                    <div>
                      <p className="label text-ink-soft">Where errors grow</p>
                      <p className="mt-3 max-w-[42ch] text-base leading-7 xl:text-lg xl:leading-8">
                        Tree models cannot extrapolate past the observed ranges, and 82.8% of the
                        rows sit at quality 5 to 7. Rare excellent and rare defective wines are
                        pulled toward the middle.
                      </p>
                    </div>
                  </div>
                  <p className="mt-12 max-w-[78ch] text-sm leading-6 text-ink-soft">
                    Data: UCI Wine Quality (Cortez et al., 2009), CC BY 4.0. Portuguese Vinho Verde;
                    6,497 raw records, 5,320 after removing 1,177 exact duplicates.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="absolute bottom-10 left-6 sm:left-16">
            <Dashes index={step} />
          </div>
        </div>

        <img
          src={glassLine}
          alt=""
          aria-hidden
          className="pointer-events-none absolute bottom-[7%] left-[8%] h-36 w-auto rotate-[15deg] opacity-60"
        />
      </div>
    </section>
  );
}
