import { formatScore, formatSigned } from '../lib/format';
import { deltaTone } from '../lib/tone';
import type { SimulateResponse } from '../types';

type Props = {
  result: SimulateResponse | null;
  pending: boolean;
  error: string | null;
};

/**
 * Phone-sized score summary.
 *
 * Below `lg` the layout is one column, so the full panel sits under the sliders
 * and the number the user is actually watching scrolls away mid-drag. This bar
 * pins just the headline to the top of the viewport instead.
 *
 * It is deliberately `aria-hidden`: `ScorePanel` is the `aria-live` region that
 * announces each update, and duplicating the same values here would make every
 * change speak twice. The bar is a visual echo, not a second source of truth.
 */
export function MobileScoreBar({ result, pending, error }: Props) {
  return (
    <div
      aria-hidden
      className="sticky top-14 z-20 -mx-4 border-b border-ink/10 bg-paper/95 px-4 py-2 backdrop-blur sm:-mx-8 lg:hidden"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-medium uppercase tracking-[0.88px] text-ink-soft">
          Expected score
        </span>
        <span
          className={
            pending
              ? 'text-[11px] font-medium uppercase tracking-[0.88px] text-[#15803d]'
              : 'text-[11px] font-medium uppercase tracking-[0.88px] text-ink-soft/70'
          }
        >
          {pending ? 'updating…' : 'settled'}
        </span>
      </div>

      {error ? (
        <p className="mt-1 text-[13px] font-medium text-rose-800">
          Unavailable — the API did not respond.
        </p>
      ) : result ? (
        <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="font-display text-2xl font-bold tabular-nums">
            {formatScore(result.simulated_score)}
          </span>
          <span
            className={[
              'rounded-[2px] px-1.5 py-0.5 text-[11px] font-medium tabular-nums',
              deltaTone(result.delta),
            ].join(' ')}
          >
            {formatSigned(result.delta)}
          </span>
          <span className="text-[11px] text-ink-soft">
            ±{formatScore(result.uncertainty.band_90)} (90%)
          </span>
        </div>
      ) : (
        <p className="mt-1 text-[13px] text-ink-soft">Calculating…</p>
      )}
    </div>
  );
}
