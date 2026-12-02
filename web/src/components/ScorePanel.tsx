import type { SimulateResponse } from '../types';
import { formatScore, formatSigned } from '../lib/format';

type Props = {
  result: SimulateResponse | null;
  labels: Record<string, string>;
  pending: boolean;
  error: string | null;
};

export function ScorePanel({ result, labels, pending, error }: Props) {
  if (error) {
    return (
      <section role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm">
        <h2 className="font-semibold text-red-900">Could not update the score</h2>
        <p className="mt-1 text-red-800">{error}</p>
      </section>
    );
  }

  if (!result) {
    return (
      <section className="rounded-xl border border-stone-200 bg-white p-4 text-sm text-stone-500">
        Calculating the baseline score…
      </section>
    );
  }

  const withinNoise = Math.abs(result.delta) < result.uncertainty.residual_std;
  const maxAbs = Math.max(0.01, ...result.contributions.map((item) => Math.abs(item.contribution)));

  return (
    <section
      aria-live="polite"
      className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
    >
      <header className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-stone-500">
          Expected score
        </h2>
        <span className={pending ? 'text-xs text-teal-700' : 'text-xs text-stone-400'}>
          {pending ? 'updating…' : 'settled'}
        </span>
      </header>

      <div className="mt-2 flex items-baseline gap-3">
        <span className="text-4xl font-semibold tabular-nums">
          {formatScore(result.simulated_score)}
        </span>
        <span
          className={[
            'rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums',
            result.delta > 0
              ? 'bg-teal-100 text-teal-900'
              : result.delta < 0
                ? 'bg-rose-100 text-rose-900'
                : 'bg-stone-100 text-stone-600',
          ].join(' ')}
        >
          {formatSigned(result.delta)}
        </span>
      </div>
      <p className="mt-1 text-xs text-stone-500">
        from {formatScore(result.baseline_score)} at baseline
      </p>

      <p className="mt-2 text-xs text-stone-600">
        Expected quality score (model estimate) — not a measurement.
      </p>
      <p className="mt-1 text-xs text-stone-600">
        Typical model error ±{formatScore(result.uncertainty.band_90)} (90%):{' '}
        {formatScore(result.uncertainty.low)}–{formatScore(result.uncertainty.high)}. Typical model
        error, not a confidence interval for this wine.
      </p>

      {withinNoise && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
          This change is within typical model error — treat it as directional only.
        </p>
      )}

      {result.contributions.length > 0 && (
        <div className="mt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500">
            What moved the score
          </h3>
          <ul className="mt-2 space-y-2">
            {result.contributions.map((item) => (
              <li key={item.feature}>
                <div className="flex items-baseline justify-between gap-3 text-xs">
                  <span>{labels[item.feature] ?? item.feature}</span>
                  <span className="tabular-nums text-stone-600">
                    {formatSigned(item.contribution, 2)}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-stone-100">
                  <div
                    className={[
                      'h-full rounded-full',
                      item.contribution >= 0 ? 'bg-teal-600' : 'bg-rose-500',
                    ].join(' ')}
                    style={{ width: `${(Math.abs(item.contribution) / maxAbs) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>

          {Math.abs(result.interaction_residual) > 0.05 && (
            <p className="mt-2 text-xs text-stone-500">
              Other / interactions: {formatSigned(result.interaction_residual, 2)}
            </p>
          )}
        </div>
      )}

      {result.warnings.length > 0 && (
        <div className="mt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500">
            Realism notes
          </h3>
          <ul className="mt-2 space-y-1">
            {result.warnings.map((warning) => (
              <li
                key={warning.code}
                className={[
                  'rounded-lg px-3 py-2 text-xs',
                  warning.severity === 'warn'
                    ? 'bg-amber-50 text-amber-900'
                    : 'bg-stone-100 text-stone-700',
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
        disabled
        title="Not implemented yet — spec §8.5"
        className="mt-4 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-400"
      >
        Export formulation note
      </button>
    </section>
  );
}
