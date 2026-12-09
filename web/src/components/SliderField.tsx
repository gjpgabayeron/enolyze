import type { FeatureOut, FeatureRange } from '../types';
import { formatFeature, formatUnit } from '../lib/format';

type Props = {
  feature: FeatureOut;
  range: FeatureRange;
  value: number;
  baseline: number;
  onChange: (key: string, value: number) => void;
};

function percentOf(value: number, range: FeatureRange): number {
  const span = range.max - range.min;
  if (span <= 0) return 0;
  return Math.min(100, Math.max(0, ((value - range.min) / span) * 100));
}

/**
 * A real `<input type="range">` (spec §8.6): keyboard operable, labelled, and
 * carrying `aria-valuetext` with units. Green is the p05–p95 band, amber the
 * observed-but-unusual tails; both are also labelled in text, never colour-only.
 */
export function SliderField({ feature, range, value, baseline, onChange }: Props) {
  const id = `feature-${feature.key}`;
  const low = percentOf(range.p05, range);
  const high = percentOf(range.p95, range);
  const changed = Math.abs(value - baseline) > 1e-9;

  if (!feature.modeled) {
    return (
      <div className="py-1" title="Reported, not modeled — does not affect the score.">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
          <span className="font-medium text-stone-500">{feature.label}</span>
          <span className="tabular-nums text-stone-500">
            {formatFeature(value, feature.decimals)}{' '}
            <span className="text-xs">{formatUnit(feature.unit)}</span>
            <span className="ml-2 rounded bg-stone-100 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-stone-500">
              reported
            </span>
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="py-1">
      <label htmlFor={id} className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
        <span className="min-w-0 font-medium">{feature.label}</span>
        <span className="shrink-0 tabular-nums text-stone-700">
          {formatFeature(value, feature.decimals)}{' '}
          <span className="text-xs text-stone-500">{formatUnit(feature.unit)}</span>
        </span>
      </label>

      <input
        id={id}
        type="range"
        className="slider mt-2 w-full"
        style={{
          background: `linear-gradient(to right, #f59e0b 0%, #f59e0b ${low}%, #15803d ${low}%, #15803d ${high}%, #f59e0b ${high}%, #f59e0b 100%)`,
        }}
        min={range.min}
        max={range.max}
        step={feature.step}
        value={value}
        aria-valuetext={`${formatFeature(value, feature.decimals)} ${formatUnit(feature.unit)}`.trim()}
        onChange={(event) => onChange(feature.key, Number(event.target.value))}
      />

      <div className="mt-1 flex justify-between gap-2 text-[11px] text-stone-500">
        <span>{formatFeature(range.min, feature.decimals)}</span>
        <span>
          {changed ? `baseline ${formatFeature(baseline, feature.decimals)}` : 'typical range'}
        </span>
        <span>{formatFeature(range.max, feature.decimals)}</span>
      </div>
    </div>
  );
}
