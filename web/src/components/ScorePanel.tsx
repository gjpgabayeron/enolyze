import { formatScore, formatSigned } from '../lib/format';
import type { SimulateResponse } from '../types';
import { Button } from '../ui/Button';
import { Chip, deltaTone } from '../ui/Chip';
import { Note } from '../ui/Note';
import { Panel } from '../ui/Panel';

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
      <Panel role="alert" tone="danger" className="text-sm">
        <h2 className="text-base font-medium text-danger-ink">Could not update the score</h2>
        <p className="mt-1 text-danger-ink">{error}</p>
      </Panel>
    );
  }

  if (!result) {
    return <Panel className="text-sm text-ink-soft">Calculating the baseline score…</Panel>;
  }

  const withinNoise = Math.abs(result.delta) < result.uncertainty.residual_std;
  const maxAbs = Math.max(0.01, ...result.contributions.map((item) => Math.abs(item.contribution)));

  return (
    <Panel aria-live="polite">
      <header className="flex items-center justify-between gap-3">
        <h2 className="label text-ink-soft">Expected score</h2>
        <span className={pending ? 'label text-ok' : 'label text-ink-soft'}>
          {pending ? 'updating…' : 'settled'}
        </span>
      </header>

      <div className="mt-1 flex items-baseline gap-3">
        <span className="text-display font-medium tabular-nums">
          {formatScore(result.simulated_score)}
        </span>
        <Chip tone={deltaTone(result.delta)}>{formatSigned(result.delta)}</Chip>
      </div>
      <p className="mt-1 text-sm text-ink-soft">
        from {formatScore(result.baseline_score)} at baseline
      </p>

      <p className="mt-3 text-sm text-ink-soft">
        Expected quality score (model estimate) — not a measurement.
      </p>
      <p className="mt-1 text-sm text-ink-soft">
        Typical model error ±{formatScore(result.uncertainty.band_90)} (90%):{' '}
        {formatScore(result.uncertainty.low)}–{formatScore(result.uncertainty.high)}. Typical model
        error, not a confidence interval for this wine.
      </p>

      {withinNoise && (
        <Note tone="warn" size="sm" className="mt-3">
          This change is within typical model error — treat it as directional only.
        </Note>
      )}

      {result.contributions.length > 0 && (
        <div className="mt-4">
          <h3 className="label text-ink-soft">What moved the score</h3>
          <ul className="mt-2 space-y-2">
            {result.contributions.map((item) => (
              <li key={item.feature}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span>{labels[item.feature] ?? item.feature}</span>
                  <span className="tabular-nums text-ink-soft">
                    {formatSigned(item.contribution, 2)}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/10">
                  <div
                    className={
                      item.contribution >= 0
                        ? 'h-full rounded-full bg-ok'
                        : 'h-full rounded-full bg-burgundy'
                    }
                    style={{ width: `${(Math.abs(item.contribution) / maxAbs) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>

          {Math.abs(result.interaction_residual) > 0.05 && (
            <p className="mt-2 text-xs text-ink-soft">
              Other / interactions: {formatSigned(result.interaction_residual, 2)}
            </p>
          )}
        </div>
      )}

      {result.warnings.length > 0 && (
        <div className="mt-4">
          <h3 className="label text-ink-soft">Realism notes</h3>
          <ul className="mt-2 space-y-1">
            {result.warnings.map((warning) => (
              <li key={warning.code}>
                <Note tone={warning.severity === 'warn' ? 'warn' : 'info'}>{warning.message}</Note>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Button onClick={onExport} className="mt-4 w-full">
        Export formulation note
      </Button>
    </Panel>
  );
}
