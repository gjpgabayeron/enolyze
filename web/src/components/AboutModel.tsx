import { useEffect, useState } from 'react';

import type { BaselinesResponse, HealthResponse } from '../types';
import { Note } from '../ui/Note';
import { Popover } from '../ui/Popover';

type Props = {
  meta: BaselinesResponse;
  health: HealthResponse | null;
};

function InfoIcon() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" fill="none" className="size-3.5">
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.25" />
      <path d="M8 7.2v3.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="8" cy="5" r="0.8" fill="currentColor" />
    </svg>
  );
}

/**
 * The model metadata lives behind the info icon on the score card. The landing
 * page still links to `/simulator#about`, so the hash opens the same panel.
 */
export function AboutModel({ meta, health }: Props) {
  const { metrics, dataset, variant, model_version } = meta.meta;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const openFromHash = () => {
      if (window.location.hash === '#about') setOpen(true);
    };

    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  }, []);

  return (
    <Popover
      label="About the model"
      triggerId="about"
      trigger={<InfoIcon />}
      open={open}
      onOpenChange={setOpen}
    >
      <h3 className="pr-8 font-cal text-lg leading-none tracking-[-0.03em]">About the model</h3>

      <dl className="mt-3 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-xs">
        <dt className="text-ink-soft">Variant</dt>
        <dd className="break-words font-mono">{variant}</dd>
        <dt className="text-ink-soft">Model version</dt>
        <dd className="break-words font-mono">{model_version}</dd>
        <dt className="text-ink-soft">RMSE / MAE</dt>
        <dd className="tabular-nums">
          {metrics.rmse.toFixed(2)} / {metrics.mae.toFixed(2)}
        </dd>
        <dt className="text-ink-soft">Spearman / R²</dt>
        <dd className="tabular-nums">
          {metrics.spearman.toFixed(2)} / {metrics.r2.toFixed(2)}
        </dd>
        <dt className="text-ink-soft">Held-out rows</dt>
        <dd className="tabular-nums">{metrics.n_test}</dd>
        <dt className="text-ink-soft">Dataset</dt>
        <dd className="break-words">
          {dataset.name} — {dataset.source} ({dataset.license}, {dataset.n_rows_raw} raw rows)
        </dd>
      </dl>

      <p className="mt-3 text-xs text-ink-soft">{dataset.citation}</p>

      {health?.mock && (
        <Note tone="warn" className="mt-3">
          This build is running the deterministic mock scorer. Numbers are placeholders and must not
          be quoted as results.
        </Note>
      )}
    </Popover>
  );
}
