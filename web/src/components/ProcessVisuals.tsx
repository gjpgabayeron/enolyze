import type { ReactNode } from 'react';

import { cx } from '../ui/cx';

/**
 * The four annotations that sit around the bottle in the pinned section.
 *
 * They are diagrams, not screenshots: the landing must not print a score or a
 * slider value it did not measure (spec §8.4, `SCORE_DECIMALS`). So the lab
 * card counts the inputs, the score cards draw the observed 3-9 axis without a
 * number on the marker, and the error card uses the mandatory band copy word
 * for word instead of inventing a ± figure.
 *
 * One card is visible per step. They are layered behind the shared 3D canvas,
 * so a card's inner edge tucks under the glass instead of crossing the copy.
 */

type Step = 1 | 2 | 3 | 4;

/** Anchored to the two edges of the bottle column, stepping down past the
 *  headline, alternating sides so the notes travel around the glass. */
const PLACE: Record<Step, string> = {
  1: 'top-[43%] left-0',
  2: 'top-[26%] right-0',
  3: 'bottom-[22%] left-0',
  4: 'bottom-[20%] right-0',
};

/** The edge that faces the bottle; the hairline points from it to the glass. */
const FACE: Record<Step, 'left' | 'right'> = { 1: 'left', 2: 'right', 3: 'left', 4: 'right' };

const SHELL =
  'absolute w-[160px] rounded-surface border border-ink/10 bg-white/85 p-3 xl:w-[236px] xl:p-4';

function Card({ step, title, children }: { step: Step; title: string; children: ReactNode }) {
  const facesRight = FACE[step] === 'left';

  return (
    <figure
      data-process-visual
      data-index={step - 1}
      data-active={step === 1 ? 'true' : 'false'}
      className={cx(SHELL, PLACE[step])}
    >
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="label text-ink-soft">{title}</span>
        <span className="font-sans text-xs tabular-nums text-burgundy">
          {String(step).padStart(2, '0')}
        </span>
      </figcaption>

      <div className="mt-3">{children}</div>

      {/* The pointer line: a hairline and a dot that read as "this note is
          about the bottle", without an arrow or a callout bubble. */}
      <span
        aria-hidden
        className={cx('absolute top-1/2 h-px w-4 bg-ink/20', facesRight ? '-right-4' : '-left-4')}
      />
      <span
        aria-hidden
        className={cx(
          'absolute top-1/2 size-[3px] -translate-y-1/2 rounded-full bg-ink/40',
          facesRight ? '-right-[19px]' : '-left-[19px]',
        )}
      />
    </figure>
  );
}

const GROUPS = [
  ['Acidity', 4],
  ['Protection', 3],
  ['Body', 2],
  ['Structure', 2],
] as const;

/** 01 — the eleven measurements, grouped the way the simulator groups them. */
function ChemistryVisual() {
  return (
    <>
      <ul className="grid gap-2">
        {GROUPS.map(([name, count]) => (
          <li
            key={name}
            className="flex items-baseline justify-between gap-2 border-b border-ink/10 pb-1.5 last:border-0 last:pb-0"
          >
            <span className="text-sm">{name}</span>
            <span className="font-sans text-xs tabular-nums text-ink-soft">{count}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs leading-4 text-ink-soft">
        Eleven measurements from one real wine row.
      </p>
    </>
  );
}

/** 02 — where the baseline sits on the observed score axis. No value printed. */
function BaselineVisual() {
  return (
    <>
      <div className="relative h-7">
        <span className="absolute top-0 left-[54%] -translate-x-1/2 text-xs text-burgundy">
          baseline
        </span>
        <div className="absolute inset-x-0 bottom-1 h-px bg-ink/15" />
        <span className="absolute bottom-1 left-[54%] size-1.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-burgundy" />
      </div>
      <div className="mt-1 flex justify-between font-sans text-xs tabular-nums text-ink-soft">
        <span>3</span>
        <span>9</span>
      </div>
      <p className="mt-2 text-xs leading-4 text-ink-soft">
        The score every change is measured against.
      </p>
    </>
  );
}

/** 03 — one slider, one value moved, everything else held at the template. */
function SliderVisual() {
  return (
    <>
      <div className="relative h-8">
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-ink/10" />
        <div className="absolute top-1/2 left-[26%] h-1 w-[42%] -translate-y-1/2 rounded-full bg-ok/30" />
        <span className="absolute top-1/2 left-[30%] h-6 w-[6px] -translate-x-1/2 -translate-y-1/2 rounded-control border border-ink/40 bg-page" />
        <span className="absolute top-1/2 left-[58%] h-6 w-[6px] -translate-x-1/2 -translate-y-1/2 rounded-control bg-burgundy" />
      </div>
      <div className="mt-1 flex justify-between text-xs text-ink-soft">
        <span>template</span>
        <span>moved</span>
      </div>
      <p className="mt-2 text-xs leading-4 text-ink-soft">
        Only that value changes. The rest stay put.
      </p>
    </>
  );
}

/** 04 — the estimate with the band around it. Contract copy, verbatim. */
function BandVisual() {
  return (
    <>
      <div className="relative h-8">
        <div className="absolute inset-x-0 top-1/2 h-px bg-ink/15" />
        <div className="absolute top-1/2 left-[30%] h-3 w-[40%] -translate-y-1/2 rounded-full bg-ok/20" />
        <span className="absolute top-1/2 left-[50%] size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink" />
      </div>
      <p className="mt-2 text-xs leading-4 text-ink-soft">
        Typical model error, not a confidence interval for this wine.
      </p>
    </>
  );
}

export function ProcessVisuals() {
  return (
    <>
      <Card step={1} title="Lab report">
        <ChemistryVisual />
      </Card>
      <Card step={2} title="Baseline">
        <BaselineVisual />
      </Card>
      <Card step={3} title="One parameter">
        <SliderVisual />
      </Card>
      <Card step={4} title="Estimate and error">
        <BandVisual />
      </Card>
    </>
  );
}
