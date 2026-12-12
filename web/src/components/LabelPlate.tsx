import { useId, useMemo, useState } from 'react';

import { formatFeature, formatUnit } from '../lib/format';
import { percentOf } from '../lib/range';
import type { BaselinesResponse, FeatureOut, FeatureRange } from '../types';
import { cx } from '../ui/cx';

type Props = {
  meta: BaselinesResponse;
  /** False while the pinned frame is showing an earlier step. */
  active?: boolean;
  /** On a wide desktop the sheet unrolls with the pin's scroll instead of
   *  fading in; the mobile figure is always fully open. */
  scrubbed?: boolean;
};

type Group = { group: string; features: FeatureOut[] };

/** Consecutive features with the same group, in contract order — the same walk
 *  the simulator uses, so the plate cannot disagree with the sliders. */
function groupFeatures(features: FeatureOut[]): Group[] {
  const groups: Group[] = [];
  for (const feature of features) {
    const last = groups.at(-1);
    if (last && last.group === feature.group) last.features.push(feature);
    else groups.push({ group: feature.group, features: [feature] });
  }
  return groups;
}

/**
 * One row: the template's value for a feature, over a miniature of the
 * simulator's slider track. The bands are the same three families and the same
 * arithmetic (spec §8.2); the values are the template's, never a score.
 */
function PlateRow({
  feature,
  range,
  value,
  delay,
}: {
  feature: FeatureOut;
  range: FeatureRange;
  value: number;
  delay: number;
}) {
  const unit = formatUnit(feature.unit);

  if (!feature.modeled) {
    return (
      <div className="flex items-baseline justify-between gap-3 py-1.5">
        <span className="text-sm text-ink">{feature.label}</span>
        <span className="shrink-0 text-sm tabular-nums text-ink-soft">
          {formatFeature(value, feature.decimals)}
          {unit && <span className="ml-1 text-xs">{unit}</span>}
          <span className="label ml-2 rounded-control bg-ink/5 px-1.5 py-0.5">reported</span>
        </span>
      </div>
    );
  }

  const low = percentOf(range.p05, range);
  const high = percentOf(range.p95, range);
  const observedLow = percentOf(range.min, range);
  const observedHigh = percentOf(range.max, range);
  const position = percentOf(value, range);

  return (
    <div className="py-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm text-ink">{feature.label}</span>
        <span className="shrink-0 text-sm tabular-nums text-ink-soft">
          {formatFeature(value, feature.decimals)}
          {unit && <span className="ml-1 text-xs">{unit}</span>}
        </span>
      </div>
      <div className="relative mt-1.5 h-1.5" aria-hidden>
        <div
          className="label-track-band absolute inset-0 overflow-hidden rounded-full bg-track/90"
          style={{ transitionDelay: `${delay}ms` }}
        >
          <span
            className="absolute inset-y-0 left-0 bg-danger/55"
            style={{ width: `${observedLow}%` }}
          />
          <span
            className="absolute inset-y-0 right-0 bg-danger/55"
            style={{ left: `${observedHigh}%` }}
          />
          <span
            className="absolute inset-y-0 bg-caution/32"
            style={{ left: `${observedLow}%`, width: `${low - observedLow}%` }}
          />
          <span
            className="absolute inset-y-0 bg-caution/32"
            style={{ left: `${high}%`, width: `${observedHigh - high}%` }}
          />
          <span
            className="absolute inset-y-0 bg-ok/70"
            style={{ left: `${low}%`, width: `${high - low}%` }}
          />
        </div>
        <span
          className="absolute -inset-y-0.5 w-0.5 -translate-x-1/2 rounded-full bg-page"
          style={{ left: `${position}%` }}
        />
      </div>
    </div>
  );
}

/**
 * The red template, unfolded.
 *
 * This is the landing's only display of real baseline data: eleven lab values
 * and the ranges they sit in, all read from `GET /api/baselines` (spec §8.1).
 * There is deliberately no score, delta or warning here — the plate shows what
 * the model reads, not what it concludes.
 */
export function LabelPlate({ meta, active = true, scrubbed = false }: Props) {
  const uid = useId().replace(/:/g, '');
  const template = meta.baselines.red;
  const groups = useMemo(() => groupFeatures(meta.features), [meta]);
  const [open, setOpen] = useState<string | null>(groups[0]?.group ?? null);

  if (!template) return null;

  return (
    <figure
      className={cx(
        'label-plate border border-ink/15 bg-paper px-5 py-5 text-ink xl:px-6 xl:py-6',
        scrubbed && 'label-plate-scrub',
      )}
      data-active={active ? 'true' : 'false'}
    >
      {/* The bottle's own livery, so the sheet reads as the label leaving the
          glass rather than a panel arriving beside it. The wordmark and the
          fold line are one printed role, not two accents (DESIGN.md, The
          Unroll Rule). */}
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-cal text-xl leading-none tracking-[0.09em] text-burgundy">ENOLYZER</p>
        <p className="label text-ink-soft">Red</p>
      </div>
      <div aria-hidden className="mt-3 h-px w-full bg-ink/15" />

      <h3 className="mt-3 font-cal text-lg leading-tight tracking-[-0.02em]">
        The label, unrolled.
      </h3>
      <p className="mt-0.5 text-xs text-ink-soft">{template.name}</p>

      <div
        className="mt-2 divide-y divide-ink/10 border-t border-ink/10"
        onMouseLeave={() => setOpen(groups[0]?.group ?? null)}
      >
        {groups.map((group) => {
          const isOpen = open === group.group;
          const panelId = `${uid}-${group.group.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
          return (
            <div key={group.group}>
              <h4>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onPointerEnter={(event) => {
                    if (event.pointerType === 'mouse') setOpen(group.group);
                  }}
                  onFocus={(event) => {
                    if (event.currentTarget.matches(':focus-visible')) setOpen(group.group);
                  }}
                  onClick={() => setOpen(isOpen ? null : group.group)}
                  className="flex w-full items-baseline justify-between gap-3 py-2 text-left text-sm font-medium text-ink"
                >
                  <span>{group.group}</span>
                  <span className="flex items-baseline gap-2 text-xs tabular-nums text-ink-soft">
                    {group.features.length}
                    <span aria-hidden className="w-3 text-center text-sm">
                      {isOpen ? '−' : '+'}
                    </span>
                  </span>
                </button>
              </h4>
              {isOpen && (
                <div id={panelId} className="grid grid-cols-1 gap-x-6 pb-2 sm:grid-cols-2">
                  {group.features.map((feature, index) => {
                    const range = feature.ranges.red;
                    const value = template.values[feature.key];
                    if (!range || typeof value !== 'number') return null;
                    return (
                      <PlateRow
                        key={feature.key}
                        feature={feature}
                        range={range}
                        value={value}
                        delay={index * 60}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-3 border-t border-ink/10 pt-2.5">
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-soft">
          <li className="flex items-center gap-1">
            <span aria-hidden className="h-1 w-4 rounded-full bg-ok/70" />
            typical p05–p95
          </li>
          <li className="flex items-center gap-1">
            <span aria-hidden className="h-1 w-4 rounded-full bg-caution/32" />
            observed min–max
          </li>
          <li className="flex items-center gap-1">
            <span aria-hidden className="h-1 w-4 rounded-full bg-danger/55" />
            outside
          </li>
        </ul>
        <p className="mt-1.5 text-xs leading-4 text-ink-soft">
          One real red row; the bands are dataset ranges, not this wine&rsquo;s interval.
        </p>
      </div>
    </figure>
  );
}
