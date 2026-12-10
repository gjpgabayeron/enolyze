import { formatScore, formatSigned } from '../lib/format';
import type { SimulateResponse } from '../types';
import { Chip, deltaTone } from '../ui/Chip';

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
      className="sticky top-0 z-20 -mx-4 border-b border-ink/10 bg-paper/95 px-4 py-2 backdrop-blur sm:-mx-8 lg:hidden"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="label text-ink-soft">Expected score</span>
        <span className={pending ? 'label text-ok' : 'label text-ink-soft'}>
          {pending ? 'updating…' : 'settled'}
        </span>
      </div>

      {error ? (
        <p className="mt-1 text-sm font-medium text-danger-ink">
          Unavailable — the API did not respond.
        </p>
      ) : result ? (
        <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-xl font-medium tabular-nums">
            {formatScore(result.simulated_score)}
          </span>
          <Chip tone={deltaTone(result.delta)} size="xs">
            {formatSigned(result.delta)}
          </Chip>
          <span className="text-xs text-ink-soft">
            ±{formatScore(result.uncertainty.band_90)} (90%)
          </span>
        </div>
      ) : (
        <p className="mt-1 text-sm text-ink-soft">Calculating…</p>
      )}
    </div>
  );
}
