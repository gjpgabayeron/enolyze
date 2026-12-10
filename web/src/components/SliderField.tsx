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
  const span = range.physical_max - range.physical_min;
  if (span <= 0) return 0;
  return Math.min(100, Math.max(0, ((value - range.physical_min) / span) * 100));
}

const nf = (value: number, decimals: number) => formatFeature(value, decimals);

/**
 * One parameter (Figma `Slider`, node 1747:34).
 *
 * A real `<input type="range">` (spec §8.6) is laid over the 40px bar, so the
 * track can carry the label/value text without losing keyboard and drag
 * behaviour. The track spans the feature's **physical** bounds, so a what-if can
 * leave the training data; the bands say what that costs: green = `p05-p95`,
 * amber = outside that but inside the observed `min-max`, red = outside the
 * observed data entirely (still physically possible). Leaving `min-max` is what
 * the API reports as `OUT_OF_TRAIN_RANGE`, so the red zone is advisory, never a
 * lock — warnings never block (spec §5.5).
 */
export function SliderField({ feature, range, value, baseline, onChange }: Props) {
  const id = `feature-${feature.key}`;
  const low = percentOf(range.p05, range);
  const high = percentOf(range.p95, range);
  const observedLow = percentOf(range.min, range);
  const observedHigh = percentOf(range.max, range);
  const position = percentOf(value, range);
  const changed = Math.abs(value - baseline) > 1e-9;
  const unit = formatUnit(feature.unit);
  const typical = `${nf(range.p05, feature.decimals)}–${nf(range.p95, feature.decimals)}`;

  if (!feature.modeled) {
    return (
      <div className="py-1" title="Reported, not modeled — does not affect the score.">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[13px] leading-5">
          <span className="font-medium text-ink-soft">{feature.label}</span>
          <span className="tabular-nums text-ink-soft">
            {nf(value, feature.decimals)} <span className="text-[11px]">{unit}</span>
            <span className="ml-2 rounded-[2px] bg-ink/5 px-1.5 py-0.5 text-[10px] uppercase tracking-[0.88px]">
              reported
            </span>
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3 text-[13px] leading-5 text-ink">
        <label htmlFor={id}>{feature.label}</label>
        <span className="text-ink-soft">{unit}</span>
      </div>

      <div className="relative h-10 overflow-hidden rounded-[10px] bg-track/90 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-burgundy">
        {/* Red: outside the observed data, still a conceivable wine. */}
        <div
          aria-hidden
          title="Outside the observed training range"
          className="absolute inset-y-0 left-0 bg-[#dc2626]/55"
          style={{ width: `${observedLow}%` }}
        />
        <div
          aria-hidden
          title="Outside the observed training range"
          className="absolute inset-y-0 right-0 bg-[#dc2626]/55"
          style={{ left: `${observedHigh}%` }}
        />
        {/* Amber: outside the typical band, inside the data. */}
        <div
          aria-hidden
          className="absolute inset-y-0 bg-[#f59e0b]/32"
          style={{ left: `${observedLow}%`, width: `${low - observedLow}%` }}
        />
        <div
          aria-hidden
          className="absolute inset-y-0 bg-[#f59e0b]/32"
          style={{ left: `${high}%`, width: `${observedHigh - high}%` }}
        />
        {/* Green: the typical 5th-95th percentile band. */}
        <div
          aria-hidden
          className="absolute inset-y-0 bg-[#15803d]/70"
          style={{ left: `${low}%`, width: `${high - low}%` }}
        />
        <div
          aria-hidden
          className="absolute inset-y-0 right-0 bg-[#0b100e]/35"
          style={{ left: `${position}%` }}
        />
        <div
          aria-hidden
          className="absolute inset-y-0 left-0 bg-white/10"
          style={{ width: `${position}%` }}
        />

        <input
          id={id}
          type="range"
          className="scrubber absolute inset-0 size-full"
          min={range.physical_min}
          max={range.physical_max}
          step={feature.step}
          value={value}
          aria-valuetext={`${nf(value, feature.decimals)} ${unit}`.trim()}
          onChange={(event) => onChange(feature.key, Number(event.target.value))}
        />

        <div className="pointer-events-none absolute inset-0 flex items-center justify-end pr-4 text-base font-medium leading-6 tabular-nums text-white">
          {nf(value, feature.decimals)}
        </div>
      </div>

      <div className="flex items-baseline justify-between gap-2 text-[11px] font-medium uppercase tracking-[0.88px] text-ink-soft">
        <span>{nf(range.physical_min, feature.decimals)}</span>
        <span className="text-center normal-case tracking-normal">
          typical {typical}
          {changed && ` · baseline ${nf(baseline, feature.decimals)}`}
        </span>
        <span>{nf(range.physical_max, feature.decimals)}</span>
      </div>
    </div>
  );
}
