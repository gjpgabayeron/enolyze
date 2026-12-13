import { formatScore, formatSigned } from '../lib/format';
import type { SimulateResponse } from '../types';
import { Chip, deltaTone } from '../ui/Chip';
import { FOCUS_RING } from '../ui/styles';

type Props = {
  result: SimulateResponse | null;
  pending: boolean;
  error: string | null;
};

/**
 * Phone-sized score summary.
 *
 * Below `lg` the full panel sits under the sliders, so the number the user is
 * watching would otherwise scroll away mid-drag. This bar pins the headline and
 * doubles as the way to the full result: the whole bar is a link to `#results`.
 * The score announcement itself lives in `ScorePanel`'s status region, so this
 * bar is never a second live source.
 */
export function MobileScoreBar({ result, pending, error }: Props) {
  return (
    <div className="-mx-4 sticky top-0 z-20 border-b border-ink/10 bg-paper sm:-mx-16 lg:hidden">
      <a
        href="#results"
        className={`mx-auto flex max-w-[1440px] flex-col gap-1 px-4 py-2 sm:px-16 ${FOCUS_RING}`}
      >
        <span className="flex items-center justify-between gap-3">
          <span className="label text-ink-soft">Expected score</span>
          <span className="label text-ink-soft">
            {pending
              ? 'updating…'
              : error
                ? 'unavailable'
                : result
                  ? 'view details ↓'
                  : 'calculating…'}
          </span>
        </span>

        {error ? (
          <p className="text-sm font-medium text-danger-ink">
            Unavailable — the API did not respond.
          </p>
        ) : result ? (
          <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="text-xl font-medium tabular-nums">
              {formatScore(result.simulated_score)}
            </span>
            <Chip tone={deltaTone(result.delta)} size="xs">
              {formatSigned(result.delta)}
            </Chip>
            <span className="text-xs text-ink-soft">
              ±{formatScore(result.uncertainty.band_90)} (90%)
            </span>
          </span>
        ) : (
          <p className="text-sm text-ink-soft">Calculating…</p>
        )}
      </a>
    </div>
  );
}
