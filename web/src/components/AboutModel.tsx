import type { BaselinesResponse, HealthResponse } from '../types';

type Props = {
  meta: BaselinesResponse;
  health: HealthResponse | null;
};

export function AboutModel({ meta, health }: Props) {
  const { metrics, dataset, variant, model_version } = meta.meta;

  return (
    <details className="rounded-xl border border-stone-200 bg-white p-4 text-sm">
      <summary className="cursor-pointer font-semibold">About the model</summary>

      <dl className="mt-3 grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1 text-xs">
        <dt className="text-stone-500">Variant</dt>
        <dd className="font-mono">{variant}</dd>
        <dt className="text-stone-500">Model version</dt>
        <dd className="font-mono">{model_version}</dd>
        <dt className="text-stone-500">RMSE / MAE</dt>
        <dd className="tabular-nums">
          {metrics.rmse.toFixed(2)} / {metrics.mae.toFixed(2)}
        </dd>
        <dt className="text-stone-500">Spearman / R²</dt>
        <dd className="tabular-nums">
          {metrics.spearman.toFixed(2)} / {metrics.r2.toFixed(2)}
        </dd>
        <dt className="text-stone-500">Held-out rows</dt>
        <dd className="tabular-nums">{metrics.n_test}</dd>
        <dt className="text-stone-500">Dataset</dt>
        <dd>
          {dataset.name} — {dataset.source} ({dataset.license}, {dataset.n_rows_raw} raw rows)
        </dd>
      </dl>

      <p className="mt-3 text-xs text-stone-500">{dataset.citation}</p>

      {health?.mock && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
          This build is running the deterministic mock scorer. Numbers are placeholders and must not
          be quoted as results.
        </p>
      )}
    </details>
  );
}
