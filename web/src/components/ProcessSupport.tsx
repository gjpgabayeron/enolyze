import { useEffect, useState } from 'react';

import { subscribeProcessStep } from '../lib/process-step';

/**
 * The four support cards that annotate the bottle, one per beat.
 *
 * They deliberately sit outside the pinned section: ScrollTrigger parks that
 * section with a transform, which makes it a stacking context, so a card inside
 * it can never paint above the 3D canvas. Here they are a viewport-level layer
 * above the canvas, and because the pin holds the section still while it is
 * active, percentage placement lands exactly on the section.
 *
 * The copy is deliberately number-free except the eleven measurements: the
 * landing has no per-wine figure to quote, and inventing one would be fake
 * precision. Only the active card is visible; a half-second crossfade carries
 * the change.
 */
type Support = {
  label: string;
  line: string;
  left: string;
  top: string;
  figure: 'count' | 'axis' | 'track' | 'band';
};

const SUPPORT: Support[] = [
  {
    label: 'Lab report',
    line: 'Eleven measurements from one real wine row.',
    left: '61%',
    top: '24%',
    figure: 'count',
  },
  {
    label: 'Baseline',
    line: 'The starting score every change is measured against.',
    left: '53%',
    top: '60%',
    figure: 'axis',
  },
  {
    label: 'One change',
    line: 'One slider moves one measurement and the row is re-scored.',
    left: '73%',
    top: '46%',
    figure: 'track',
  },
  {
    label: 'Typical error',
    line: 'An estimate, not a measurement.',
    left: '72%',
    top: '12%',
    figure: 'band',
  },
];

function SupportFigure({ figure }: { figure: Support['figure'] }) {
  if (figure === 'count') {
    return <p className="mt-2 font-sans text-2xl leading-none tabular-nums">11</p>;
  }

  if (figure === 'axis') {
    return (
      <div aria-hidden className="relative mt-3 h-4">
        <span className="absolute inset-x-0 top-1/2 h-px bg-ink/20" />
        <span className="absolute top-1/2 left-[38%] size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-burgundy" />
        <span className="absolute top-1/2 right-0 size-1 -translate-y-1/2 rounded-full bg-ink/25" />
      </div>
    );
  }

  if (figure === 'track') {
    return (
      <div aria-hidden className="relative mt-3 h-4">
        <span className="absolute inset-x-0 top-1/2 h-px bg-ink/20" />
        <span className="absolute top-1/2 left-[22%] h-0.5 w-[30%] -translate-y-1/2 bg-burgundy/70" />
        <span className="absolute top-1/2 left-[52%] h-3 w-px -translate-y-1/2 bg-burgundy" />
      </div>
    );
  }

  return (
    <div aria-hidden className="relative mt-3 h-4">
      <span className="absolute inset-x-0 top-1/2 h-px bg-ink/15" />
      <span className="absolute top-1/2 left-1/2 h-2 w-[34%] -translate-x-1/2 -translate-y-1/2 bg-burgundy/15" />
      <span className="absolute top-1/2 left-1/2 h-4 w-px -translate-y-1/2 bg-burgundy" />
    </div>
  );
}

export function ProcessSupport() {
  const [state, setState] = useState({ active: false, step: 0 });

  useEffect(() => subscribeProcessStep(setState), []);

  return (
    <div
      aria-hidden
      data-active={state.active}
      className="pointer-events-none fixed inset-0 z-30 hidden lg:block"
    >
      {SUPPORT.map((card, index) => {
        const shown = state.active && state.step === index;
        return (
          <div
            key={card.label}
            data-process-popup
            data-index={index}
            data-active={shown}
            className={`absolute w-[212px] border border-ink/15 bg-page/95 px-4 py-3.5 transition-[opacity,transform] duration-500 ease-out ${
              shown ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
            }`}
            style={{ left: card.left, top: card.top }}
          >
            <p className="label text-ink-soft">{card.label}</p>
            <SupportFigure figure={card.figure} />
            <p className="mt-3 text-xs leading-4 text-ink-soft">{card.line}</p>
          </div>
        );
      })}
    </div>
  );
}
