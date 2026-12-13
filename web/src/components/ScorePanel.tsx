import type { ReactNode } from 'react';

import { formatScore, formatSigned } from '../lib/format';
import type { SimulateResponse } from '../types';
import { Button } from '../ui/Button';
import { Chip, deltaTone } from '../ui/Chip';
import { cx } from '../ui/cx';
import { Note } from '../ui/Note';
import { Panel } from '../ui/Panel';
import { Popover } from '../ui/Popover';

type Props = {
  result: SimulateResponse | null;
  labels: Record<string, string>;
  pending: boolean;
  error: string | null;
  onExport: () => void;
  /** The info-icon panel, supplied here so the score card owns its top row. */
  about?: ReactNode;
  className?: string;
};

/**
 * A contribution is a signed score-point value, not a bar. The arrow and colour
 * say direction; the number says size. Zero is a dot, so a +0.00 contribution
 * never looks like a meaningful move.
 */
function ContributionRow({ label, value }: { label: string; value: number }) {
  const flat = Math.abs(value) < 0.005;
  const up = value > 0;

  return (
    <li className="flex items-baseline justify-between gap-3 border-b border-ink/5 py-1.5 text-sm last:border-b-0">
      <span>{label}</span>
      <span
        className={cx(
          'inline-flex items-baseline gap-1.5 tabular-nums',
          flat ? 'text-ink-soft' : up ? 'text-ok-ink' : 'text-burgundy',
        )}
      >
        <span aria-hidden className="text-base leading-none">
          {flat ? '·' : up ? '↑' : '↓'}
        </span>
        <span>{formatSigned(value, 2)}</span>
        <span className="sr-only">
          {flat ? 'no change' : up ? 'raises the estimate' : 'lowers the estimate'}
        </span>
      </span>
    </li>
  );
}

function WarningIcon() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" fill="none" className="size-3.5">
      <path
        d="M8 2.6 14 13H2L8 2.6Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path d="M8 6.4v3.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="8" cy="11.4" r="0.7" fill="currentColor" />
    </svg>
  );
}

export function ScorePanel({ result, labels, pending, error, onExport, about, className }: Props) {
  if (error) {
    return (
      <>
        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true" />
        <Panel role="alert" tone="danger" className={cx('text-sm', className)}>
          <h2 className="text-base font-medium text-danger-ink">Could not update the score</h2>
          <p className="mt-1 text-danger-ink">{error}</p>
        </Panel>
      </>
    );
  }

  if (!result) {
    return (
      <>
        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          Calculating the baseline score.
        </span>
        <Panel className={cx('text-sm text-ink-soft', className)}>
          Calculating the baseline score…
        </Panel>
      </>
    );
  }

  const withinNoise = Math.abs(result.delta) < result.uncertainty.residual_std;
  const residual = result.interaction_residual;
  const sorted = [...result.contributions].sort(
    (a, b) => Math.abs(b.contribution) - Math.abs(a.contribution),
  );

  // The band is drawn over a domain that includes both the interval and the two
  // markers, so a score outside the interval still appears on the same track.
  const { low, high, band_90 } = result.uncertainty;
  const min = Math.min(low, high, result.baseline_score, result.simulated_score);
  const max = Math.max(low, high, result.baseline_score, result.simulated_score);
  const padding = Math.max((max - min) * 0.08, 0.05);
  const domainMin = min - padding;
  const domainMax = max + padding;
  const pct = (value: number) => ((value - domainMin) / (domainMax - domainMin)) * 100;

  // One announcement per settled request. `pending` empties the region while a
  // new request is in flight, so intermediate states never speak.
  const announcement = pending
    ? ''
    : `Expected score ${formatScore(result.simulated_score)}, ${formatSigned(result.delta)} from baseline.`;

  return (
    <>
      <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
      <span className="sr-only" aria-live="polite">
        {result.warnings.map((warning) => warning.message).join(' ')}
      </span>

      <Panel aria-busy={pending} className={cx('lg:flex lg:min-h-0 lg:flex-col', className)}>
        <div>
          <div className="flex items-center justify-between gap-3">
            <h2 className="label text-ink-soft">Expected score</h2>
            <div className="flex items-center gap-1.5">
              {result.warnings.length > 0 && (
                <Popover
                  label={`Realism notes (${result.warnings.length})`}
                  trigger={<WarningIcon />}
                  tone="caution"
                  attention
                >
                  <h3 className="pr-8 font-cal text-lg leading-none tracking-[-0.03em]">
                    Realism notes
                  </h3>
                  <ul className="mt-3 space-y-1.5">
                    {result.warnings.map((warning) => (
                      <li key={warning.code}>
                        <Note tone={warning.severity === 'warn' ? 'warn' : 'info'}>
                          {warning.message}
                        </Note>
                      </li>
                    ))}
                  </ul>
                </Popover>
              )}
              {about}
            </div>
          </div>

          <div className="mt-1 flex items-baseline gap-3">
            <span className={cx('text-display font-medium tabular-nums', pending && 'opacity-60')}>
              {formatScore(result.simulated_score)}
            </span>
            <Chip tone={deltaTone(result.delta)}>{formatSigned(result.delta)}</Chip>
          </div>
          <p className="mt-1 text-sm text-ink-soft">
            from {formatScore(result.baseline_score)} at baseline
          </p>

          <div className="mt-3 flex gap-2">
            <Button
              onClick={onExport}
              title="Export formulation note"
              className="flex flex-1 items-center justify-between gap-2"
            >
              <span>Export</span>
              <span aria-hidden className="text-xs text-ink-soft">
                .md
              </span>
            </Button>
            <Button
              disabled
              title="Import is coming next"
              className="flex flex-1 items-center justify-between gap-2"
            >
              <span>Import</span>
              <span aria-hidden className="text-xs text-ink-soft">
                soon
              </span>
            </Button>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="label text-ink-soft">Typical model error (90%)</h3>
            <span className="text-xs tabular-nums text-ink-soft">±{formatScore(band_90)}</span>
          </div>
          <div
            aria-hidden
            className="relative mt-1.5 h-6 overflow-hidden rounded-control border border-ink/10 bg-ink/5"
          >
            <span
              className="absolute inset-y-0 bg-ink/10"
              style={{ left: `${pct(low)}%`, width: `${pct(high) - pct(low)}%` }}
            />
            <span
              className="absolute inset-y-0 w-px bg-ink/40"
              style={{ left: `${pct(result.baseline_score)}%` }}
            />
            <span
              className="absolute inset-y-0 w-0.5 bg-burgundy"
              style={{ left: `${pct(result.simulated_score)}%` }}
            />
          </div>
          <div className="mt-1 flex justify-between text-xs tabular-nums text-ink-soft">
            <span>{formatScore(low)}</span>
            <span>{formatScore(high)}</span>
          </div>
          <p className="mt-1 text-xs leading-5 text-ink-soft">
            Typical model error, not a confidence interval for this wine.
          </p>
        </div>

        {withinNoise && Math.abs(result.delta) > 0.005 && (
          <Note tone="warn" size="sm" className="mt-3">
            This change is within typical model error — treat it as directional only.
          </Note>
        )}

        <div className="mt-4 flex min-h-0 flex-col lg:flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="label text-ink-soft">What moved the estimate</h3>
            <span className="text-xs text-ink-soft">score points</span>
          </div>

          <div className="scroll-area mt-2 max-h-56 overflow-y-auto overscroll-contain pr-1 lg:max-h-none lg:min-h-0 lg:flex-1">
            {sorted.length === 0 && Math.abs(residual) <= 0.05 ? (
              <p className="text-sm text-ink-soft">No parameter differs from the template.</p>
            ) : (
              <ul>
                {sorted.map((item) => (
                  <ContributionRow
                    key={item.feature}
                    label={labels[item.feature] ?? item.feature}
                    value={item.contribution}
                  />
                ))}
                {Math.abs(residual) > 0.05 && (
                  <ContributionRow label="Other / interactions" value={residual} />
                )}
              </ul>
            )}
          </div>
        </div>
      </Panel>
    </>
  );
}
