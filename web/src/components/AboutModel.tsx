import { useEffect, useRef } from 'react';

import type { BaselinesResponse, HealthResponse } from '../types';

type Props = {
  meta: BaselinesResponse;
  health: HealthResponse | null;
};

export function AboutModel({ meta, health }: Props) {
  const { metrics, dataset, variant, model_version } = meta.meta;
  const detailsRef = useRef<HTMLDetailsElement>(null);

  // The landing page links here with `#about`; open the panel and bring it into
  // view so the nav destination is useful rather than just a scroll target.
  useEffect(() => {
    if (window.location.hash !== '#about') return;
    const details = detailsRef.current;
    if (!details) return;
    details.open = true;
    details.scrollIntoView({ block: 'start' });
  }, []);

  return (
    <details
      id="about"
      ref={detailsRef}
      className="scroll-mt-20 rounded-lg border border-ink/10 bg-white/85 p-4 text-[13px] leading-5 md:scroll-mt-4"
    >
      <summary className="cursor-pointer font-display font-bold">About the model</summary>

      <dl className="mt-3 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-[11px] leading-4 sm:gap-x-6">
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

      <p className="mt-3 text-[11px] leading-4 text-ink-soft">{dataset.citation}</p>

      {health?.mock && (
        <p className="mt-3 rounded-[2px] bg-[#f59e0b]/15 px-3 py-2 text-[11px] leading-4 text-[#7c4a03]">
          This build is running the deterministic mock scorer. Numbers are placeholders and must not
          be quoted as results.
        </p>
      )}
    </details>
  );
}
