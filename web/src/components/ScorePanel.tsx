import type { SimulateResponse } from '../types';
import { formatScore, formatSigned } from '../lib/format';
import { deltaTone } from '../lib/tone';

type Props = {
  result: SimulateResponse | null;
  labels: Record<string, string>;
  pending: boolean;
  error: string | null;
  onExport: () => void;
};

export function ScorePanel({ result, labels, pending, error, onExport }: Props) {
  if (error) {
    return (
      <section
        role="alert"
        className="rounded-lg border border-rose-300 bg-rose-50 p-4 text-[13px] leading-5"
      >
        <h2 className="font-display font-bold text-rose-900">Could not update the score</h2>
        <p className="mt-1 text-rose-800">{error}</p>
      </section>
    );
  }

  if (!result) {
    return (
      <section className="rounded-lg border border-ink/10 bg-white/85 p-4 text-[13px] leading-5 text-ink-soft">
        Calculating the baseline score…
      </section>
    );
  }

  const withinNoise = Math.abs(result.delta) < result.uncertainty.residual_std;
  const maxAbs = Math.max(0.01, ...result.contributions.map((item) => Math.abs(item.contribution)));

  return (
    <section aria-live="polite" className="rounded-lg border border-ink/10 bg-white/85 p-4">
      <header className="flex items-center justify-between gap-3">
        <h2 className="text-[11px] font-medium uppercase tracking-[0.88px] text-ink-soft">
          Expected score
        </h2>
        <span
          className={
            pending
              ? 'text-[11px] font-medium uppercase tracking-[0.88px] text-[#15803d]'
              : 'text-[11px] font-medium uppercase tracking-[0.88px] text-ink-soft/70'
          }
        >
          {pending ? 'updating…' : 'settled'}
        </span>
      </header>

      <div className="mt-1 flex items-baseline gap-3">
        <span className="font-display text-4xl font-bold tabular-nums">
          {formatScore(result.simulated_score)}
        </span>
        <span
          className={[
            'rounded-[2px] px-2 py-0.5 text-[13px] font-medium tabular-nums',
            deltaTone(result.delta),
          ].join(' ')}
        >
          {formatSigned(result.delta)}
        </span>
      </div>
      <p className="mt-1 text-[13px] leading-5 text-ink-soft">
        from {formatScore(result.baseline_score)} at baseline
      </p>

      <p className="mt-3 text-[13px] leading-5 text-ink-soft">
        Expected quality score (model estimate) — not a measurement.
      </p>
      <p className="mt-1 text-[13px] leading-5 text-ink-soft">
        Typical model error ±{formatScore(result.uncertainty.band_90)} (90%):{' '}
        {formatScore(result.uncertainty.low)}–{formatScore(result.uncertainty.high)}. Typical model
        error, not a confidence interval for this wine.
      </p>

      {withinNoise && (
        <p className="mt-3 rounded-[2px] bg-[#f59e0b]/15 px-3 py-2 text-[13px] leading-5 text-[#7c4a03]">
          This change is within typical model error — treat it as directional only.
        </p>
      )}

      {result.contributions.length > 0 && (
        <div className="mt-4">
          <h3 className="text-[11px] font-medium uppercase tracking-[0.88px] text-ink-soft">
            What moved the score
          </h3>
          <ul className="mt-2 space-y-2">
            {result.contributions.map((item) => (
              <li key={item.feature}>
                <div className="flex items-baseline justify-between gap-3 text-[13px] leading-5">
                  <span>{labels[item.feature] ?? item.feature}</span>
                  <span className="tabular-nums text-ink-soft">
                    {formatSigned(item.contribution, 2)}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/10">
                  <div
                    className={[
                      'h-full rounded-full',
                      item.contribution >= 0 ? 'bg-[#15803d]' : 'bg-burgundy',
                    ].join(' ')}
                    style={{ width: `${(Math.abs(item.contribution) / maxAbs) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>

          {Math.abs(result.interaction_residual) > 0.05 && (
            <p className="mt-2 text-[11px] leading-4 text-ink-soft">
              Other / interactions: {formatSigned(result.interaction_residual, 2)}
            </p>
          )}
        </div>
      )}

      {result.warnings.length > 0 && (
        <div className="mt-4">
          <h3 className="text-[11px] font-medium uppercase tracking-[0.88px] text-ink-soft">
            Realism notes
          </h3>
          <ul className="mt-2 space-y-1">
            {result.warnings.map((warning) => (
              <li
                key={warning.code}
                className={[
                  'rounded-[2px] px-3 py-2 text-[11px] leading-4',
                  warning.severity === 'warn'
                    ? 'bg-[#f59e0b]/15 text-[#7c4a03]'
                    : 'bg-ink/5 text-ink-soft',
                ].join(' ')}
              >
                {warning.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        type="button"
        onClick={onExport}
        className="mt-4 w-full rounded-[2px] border border-ink/25 px-3 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy"
      >
        Export formulation note
      </button>
    </section>
  );
}
