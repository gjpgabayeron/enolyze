import { useEffect, useRef } from 'react';

import { SectionRule } from './SectionRule';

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

/**
 * How the estimate is produced.
 *
 * The process section explains what the sandbox does; this section explains
 * where the number comes from, and spends as much room on the limits as on the
 * score. No 3D here: the shared bottle stops at the end of How It Works.
 */
export function ModelSection() {
  const sectionRef = useRef<HTMLElement>(null);

  // The sheet draws itself in once, the first time it is looked at. Items are
  // hidden only while this is pending, and the observer states are set from
  // here so nothing can stay invisible if the effect never runs.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    if (typeof IntersectionObserver === 'undefined') {
      section.dataset.visible = 'true';
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        section.dataset.visible = 'true';
        observer.disconnect();
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.06 },
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="model"
      aria-labelledby="model-heading"
      className="relative scroll-mt-14 bg-ink/5"
      data-reveal
    >
      <SectionRule />
      <div className="mx-auto max-w-[1440px] px-6 py-24 sm:px-16 lg:py-32">
        <div className="max-w-[46rem]" data-reveal-item>
          <h2
            id="model-heading"
            className="font-cal text-display leading-[0.95] tracking-[-0.035em] sm:text-poster lg:text-hero"
          >
            One model for eleven measurements.
          </h2>
          <p className="mt-6 text-lg leading-8 text-ink-soft">
            Enolyze ships a single pooled model for red and white. It learns from 5,320 cleaned wine
            rows, each pairing eleven routine lab measurements with a sensory quality score. The
            estimate in the sandbox comes from that one artifact.
          </p>
        </div>

        <dl
          className="mt-16 grid grid-cols-2 gap-x-8 gap-y-10 border-t border-ink/10 pt-8 lg:mt-20 lg:grid-cols-4"
          data-reveal-item
          style={{ transitionDelay: '90ms' }}
        >
          {METRICS.map((metric) => (
            <div key={metric.label}>
              <dt className="label text-ink-soft">{metric.label}</dt>
              <dd className="mt-2 font-sans text-poster leading-none tabular-nums tracking-[-0.03em]">
                {metric.value}
              </dd>
              <dd className="mt-3 max-w-[24ch] text-sm leading-6 text-ink-soft">{metric.gloss}</dd>
            </div>
          ))}
        </dl>
        <p
          className="mt-8 max-w-[70ch] text-sm leading-6 text-ink-soft"
          data-reveal-item
          style={{ transitionDelay: '140ms' }}
        >
          The holdout was examined during revisions, so this is a repeated-holdout estimate. The
          shipped artifact was then refit on all 5,320 cleaned rows.
        </p>

        <div
          className="mt-20 grid gap-14 lg:mt-24 lg:grid-cols-12 lg:gap-16"
          data-reveal-item
          style={{ transitionDelay: '190ms' }}
        >
          <div className="lg:col-span-7">
            <h3 className="font-cal text-2xl leading-[1.05] tracking-[-0.03em] lg:text-display">
              What it relies on.
            </h3>
            <p className="mt-3 max-w-[52ch] text-base leading-7 text-ink-soft">
              Permutation importance on the holdout set. It says which measurements the model uses
              to separate rows. It does not say which way a change pushes the score.
            </p>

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
                      style={{
                        width: `${feature.width}%`,
                        transitionDelay: `${index * 70}ms`,
                      }}
                    />
                  </dd>
                  <dd className="text-right font-sans text-sm tabular-nums text-ink-soft">
                    {feature.value}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 max-w-[52ch] text-sm leading-6 text-ink-soft">
              Wine colour is a flag rather than a slider. The model has no grape, vintage, or oak
              input to lean on.
            </p>
          </div>

          <aside className="lg:col-span-5">
            <div className="rounded-surface border border-ink/10 bg-white/85 p-6 lg:p-7">
              <p className="label text-ink-soft">The shipped artifact</p>
              <dl className="mt-4 divide-y divide-ink/10">
                {ARTIFACT.map((row) => (
                  <div key={row.label} className="flex items-baseline justify-between gap-6 py-2">
                    <dt className="shrink-0 text-sm leading-5 text-ink-soft">{row.label}</dt>
                    <dd className="text-right font-sans text-sm leading-5 tabular-nums">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-5 text-xs leading-5 text-ink-soft">
                ExtraTrees averages 300 independent trees. No derived ratio or log transform cleared
                the adoption threshold, so the raw measurements ship.
              </p>
            </div>
          </aside>
        </div>

        <div
          className="mt-20 border-t border-ink/10 pt-10 lg:mt-24"
          data-reveal-item
          style={{ transitionDelay: '240ms' }}
        >
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
            <h3 className="font-cal text-2xl leading-[1.05] tracking-[-0.03em] lg:col-span-4 lg:text-display">
              What it cannot see.
            </h3>
            <div className="grid gap-8 sm:grid-cols-2 lg:col-span-8">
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
          </div>

          <p className="mt-10 max-w-[78ch] text-sm leading-6 text-ink-soft">
            Data: UCI Wine Quality (Cortez et al., 2009), CC BY 4.0. Portuguese Vinho Verde; 6,497
            raw records, 5,320 after removing 1,177 exact duplicates.
          </p>
        </div>
      </div>
    </section>
  );
}
