import { useRef, useState } from 'react';

import { formatFeature, formatUnit } from '../lib/format';
import { percentOf } from '../lib/range';
import type { FeatureOut, FeatureRange } from '../types';
import { FOCUS_RING } from '../ui/styles';

type Props = {
  feature: FeatureOut;
  range: FeatureRange;
  value: number;
  baseline: number;
  onChange: (key: string, value: number) => void;
};

const nf = (value: number, decimals: number) => formatFeature(value, decimals);

function StepButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled: boolean;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`grid h-10 w-9 shrink-0 place-items-center rounded-control border border-ink/20 text-base leading-none text-ink transition-colors hover:bg-ink/5 disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS_RING}`}
    >
      <span aria-hidden>{children}</span>
    </button>
  );
}

/**
 * One parameter (Figma `Slider`, node 1747:34).
 *
 * A real `<input type="range">` (spec §8.6) is laid over the 40px bar, so the
 * track can carry the bands without losing keyboard and drag behaviour. The
 * track spans the feature's **physical** bounds, so a what-if can leave the
 * training data; the bands say what that costs: green = `p05-p95`, amber =
 * outside that but inside the observed `min-max`, red = outside the observed
 * data entirely (still physically possible). Leaving `min-max` is what the API
 * reports as `OUT_OF_TRAIN_RANGE`, so the red zone is advisory, never a lock —
 * warnings never block (spec §5.5). The bands are light washes so the dark thumb
 * stays legible everywhere; the legend above the groups carries the meaning.
 *
 * The value is also a text field: typing a number moves the estimate as you
 * type, Enter commits, Escape restores the value from before the edit, and the
 * steppers move by one model step (the feature's declared increment). A reset
 * icon returns that parameter to its template value once it has moved.
 */
export function SliderField({ feature, range, value, baseline, onChange }: Props) {
  const id = `feature-${feature.key}`;
  const low = percentOf(range.p05, range);
  const high = percentOf(range.p95, range);
  const observedLow = percentOf(range.min, range);
  const observedHigh = percentOf(range.max, range);
  const position = percentOf(baseline, range);
  const changed = Math.abs(value - baseline) > 1e-9;
  const unit = formatUnit(feature.unit);
  const typical = `${nf(range.p05, feature.decimals)}–${nf(range.p95, feature.decimals)}`;

  const [draft, setDraft] = useState<string | null>(null);
  const cancelEdit = useRef(false);
  const valueBeforeEdit = useRef(value);

  const clamp = (next: number) => Math.min(range.physical_max, Math.max(range.physical_min, next));

  const snap = (next: number) => {
    if (!Number.isFinite(next)) return value;
    const stepped = feature.step > 0 ? Math.round(next / feature.step) * feature.step : next;
    return clamp(Number(stepped.toFixed(Math.max(feature.decimals, 4))));
  };

  const apply = (next: number) => {
    const snapped = snap(next);
    if (Math.abs(snapped - value) > 1e-9) onChange(feature.key, snapped);
    return snapped;
  };

  const nudge = feature.step > 0 ? feature.step : (range.physical_max - range.physical_min) / 100;
  const atMin = value <= range.physical_min + 1e-9;
  const atMax = value >= range.physical_max - 1e-9;

  if (!feature.modeled) {
    return (
      <div className="py-1" title="Reported, not modeled — does not affect the score.">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
          <span className="font-medium text-ink-soft">{feature.label}</span>
          <span className="tabular-nums text-ink-soft">
            {nf(value, feature.decimals)} <span className="text-xs">{unit}</span>
            <span className="label ml-2 rounded-control bg-ink/5 px-1.5 py-0.5">reported</span>
          </span>
        </div>
      </div>
    );
  }

  const commitDraft = (raw: string) => {
    const text = raw.trim().replace(',', '.');
    if (!text) return;
    const parsed = Number(text);
    if (!Number.isFinite(parsed)) return;
    apply(parsed);
  };

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3 text-sm text-ink">
        <label htmlFor={id}>{feature.label}</label>
        <span className="flex items-baseline gap-1.5 tabular-nums">
          <input
            id={`${id}-value`}
            name={`${feature.key}-value`}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            aria-label={`${feature.label} value${unit ? ` in ${unit}` : ''}`}
            title="Type a value and press Enter"
            value={draft ?? nf(value, feature.decimals)}
            onFocus={(event) => {
              valueBeforeEdit.current = value;
              setDraft(nf(value, feature.decimals));
              event.currentTarget.select();
            }}
            onChange={(event) => {
              const raw = event.target.value;
              setDraft(raw);
              const parsed = Number(raw.trim().replace(',', '.'));
              if (!raw.trim() || !Number.isFinite(parsed)) return;
              if (parsed < range.physical_min || parsed > range.physical_max) return;
              apply(parsed);
            }}
            onBlur={() => {
              if (cancelEdit.current) {
                cancelEdit.current = false;
                setDraft(null);
                return;
              }
              if (draft !== null) commitDraft(draft);
              setDraft(null);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                event.currentTarget.blur();
              }
              if (event.key === 'Escape') {
                event.preventDefault();
                cancelEdit.current = true;
                apply(valueBeforeEdit.current);
                setDraft(null);
                event.currentTarget.blur();
              }
            }}
            className="w-20 rounded-control border-b border-ink/15 bg-transparent px-1 text-right text-base font-medium tabular-nums text-ink transition-colors hover:border-ink/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy"
          />
          {unit && <span className="text-xs text-ink-soft">{unit}</span>}
          {changed && (
            <button
              type="button"
              onClick={() => apply(baseline)}
              aria-label={`Reset ${feature.label} to baseline`}
              title={`Reset to baseline ${nf(baseline, feature.decimals)}${unit ? ` ${unit}` : ''}`}
              className={`ml-1 grid size-6 shrink-0 self-center place-items-center rounded-control text-ink-soft transition-colors hover:bg-ink/5 hover:text-ink ${FOCUS_RING}`}
            >
              <svg aria-hidden viewBox="0 0 16 16" fill="none" className="size-3.5">
                <path
                  d="M3.2 8a4.8 4.8 0 1 0 1.7-3.7"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                />
                <path
                  d="M3.1 2.3v2.7h2.7"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}
        </span>
      </div>

      <div className="flex items-start gap-2">
        <StepButton
          label={`Decrease ${feature.label}`}
          onClick={() => apply(value - nudge)}
          disabled={atMin}
        >
          −
        </StepButton>

        <div className="min-w-0 flex-1">
          <div className="relative h-10 overflow-hidden rounded-surface border border-ink/10 bg-ink/5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-burgundy">
            {/* Red: outside the observed data, still a conceivable wine. */}
            <div
              aria-hidden
              title="Outside the observed training range"
              className="absolute inset-y-0 left-0 bg-danger/15"
              style={{ width: `${observedLow}%` }}
            />
            <div
              aria-hidden
              title="Outside the observed training range"
              className="absolute inset-y-0 right-0 bg-danger/15"
              style={{ left: `${observedHigh}%` }}
            />
            {/* Amber: outside the typical band, inside the data. */}
            <div
              aria-hidden
              className="absolute inset-y-0 bg-caution/30"
              style={{ left: `${observedLow}%`, width: `${low - observedLow}%` }}
            />
            <div
              aria-hidden
              className="absolute inset-y-0 bg-caution/30"
              style={{ left: `${high}%`, width: `${observedHigh - high}%` }}
            />
            {/* Green: the typical 5th-95th percentile band. */}
            <div
              aria-hidden
              className="absolute inset-y-0 bg-ok/20"
              style={{ left: `${low}%`, width: `${high - low}%` }}
            />

            {/* The template's value, so a change always has a visible origin. */}
            <div
              aria-hidden
              className="absolute inset-y-0 w-px bg-ink/40"
              style={{ left: `${position}%` }}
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
          </div>

          <div className="label mt-1 flex items-baseline justify-between gap-2 text-ink-soft">
            <span>{nf(range.physical_min, feature.decimals)}</span>
            <span className="text-center normal-case tracking-normal">
              typical {typical}
              {changed && ` · baseline ${nf(baseline, feature.decimals)}`}
            </span>
            <span>{nf(range.physical_max, feature.decimals)}</span>
          </div>
        </div>

        <StepButton
          label={`Increase ${feature.label}`}
          onClick={() => apply(value + nudge)}
          disabled={atMax}
        >
          +
        </StepButton>
      </div>
    </div>
  );
}
