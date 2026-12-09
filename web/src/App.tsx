import { useEffect, useMemo, useState } from 'react';

import { getBaselines, getHealth } from './api/client';
import { AboutModel } from './components/AboutModel';
import { MobileScoreBar } from './components/MobileScoreBar';
import { ScorePanel } from './components/ScorePanel';
import { SliderField } from './components/SliderField';
import { WineTypeToggle } from './components/WineTypeToggle';
import { useSimulation } from './hooks/useSimulation';
import type {
  BaselinesResponse,
  FeatureOut,
  FeatureValues,
  HealthResponse,
  WineType,
} from './types';

export default function App() {
  const [wineType, setWineType] = useState<WineType>('red');
  const [meta, setMeta] = useState<BaselinesResponse | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [baseline, setBaseline] = useState<FeatureValues | null>(null);
  const [values, setValues] = useState<FeatureValues | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getBaselines(), getHealth()])
      .then(([baselines, healthResponse]) => {
        if (cancelled) return;
        setMeta(baselines);
        setHealth(healthResponse);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setLoadError(cause instanceof Error ? cause.message : 'Could not load the model contract.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Switching wine type reloads that type's template and clears the dirty set
  // (spec §8.3) — `baseline` and `values` are replaced together, atomically.
  useEffect(() => {
    if (!meta) return;
    const template = meta.baselines[wineType];
    if (!template) return;
    const next = { ...template.values };
    setBaseline(next);
    setValues(next);
  }, [meta, wineType]);

  const { result, pending, error: simulationError } = useSimulation(wineType, baseline, values);

  const groups = useMemo(() => {
    const grouped: Array<{ group: string; features: FeatureOut[] }> = [];
    for (const feature of meta?.features ?? []) {
      const last = grouped.at(-1);
      if (last && last.group === feature.group) last.features.push(feature);
      else grouped.push({ group: feature.group, features: [feature] });
    }
    return grouped;
  }, [meta]);

  const labels = useMemo(() => {
    const map: Record<string, string> = {};
    for (const feature of meta?.features ?? []) map[feature.key] = feature.label;
    return map;
  }, [meta]);

  if (loadError) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16">
        <h1 className="text-lg font-semibold">Enolyze could not start</h1>
        <p className="mt-2 text-sm text-stone-600">{loadError}</p>
        <p className="mt-4 overflow-x-auto rounded-lg bg-stone-100 px-3 py-2 font-mono text-xs text-stone-700">
          uv run uvicorn api.main:app --reload
        </p>
      </main>
    );
  }

  if (!meta || !baseline || !values) {
    return (
      <main className="px-4 py-16 text-center text-sm text-stone-500">Loading the model…</main>
    );
  }

  const template = meta.baselines[wineType];

  return (
    <div className="min-h-dvh">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-3 sm:px-4">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight">
              <a
                href="?"
                title="Back to the Enolyzer home page"
                className="transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-stone-900"
              >
                Enolyze
              </a>
            </h1>
            <p className="text-xs text-stone-500">Wine chemistry what-if simulator</p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            {health?.mock && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-900">
                mock model
              </span>
            )}
            <WineTypeToggle value={wineType} onChange={setWineType} />
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-3 py-4 sm:gap-6 sm:px-4 sm:py-6 md:grid-cols-[minmax(0,1fr)_20rem] lg:grid-cols-[minmax(0,1fr)_22.5rem]">
        <MobileScoreBar result={result} pending={pending} error={simulationError} />

        <section className="min-w-0 rounded-xl border border-stone-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">Baseline</h2>
              <p className="text-xs text-stone-500">
                {template?.name ?? 'Typical wine'} — adjust any parameter and watch the estimate
                move.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setValues({ ...baseline })}
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium hover:bg-stone-50"
            >
              Reset to baseline
            </button>
          </div>

          <div className="mt-4 space-y-6">
            {groups.map((group) => (
              <fieldset key={group.group}>
                <legend className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                  {group.group}
                </legend>
                <div className="divide-y divide-stone-100">
                  {group.features.map((feature) => {
                    const range = feature.ranges[wineType];
                    if (!range) return null;
                    return (
                      <SliderField
                        key={feature.key}
                        feature={feature}
                        range={range}
                        value={values[feature.key]}
                        baseline={baseline[feature.key]}
                        onChange={(key, next) =>
                          setValues((current) => (current ? { ...current, [key]: next } : current))
                        }
                      />
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>
        </section>

        <div className="min-w-0 space-y-4 md:sticky md:top-4 md:self-start">
          <ScorePanel result={result} labels={labels} pending={pending} error={simulationError} />
          <AboutModel meta={meta} health={health} />
        </div>
      </main>

      <footer className="mx-auto max-w-6xl px-3 pb-8 text-xs text-stone-500 sm:px-4">
        Patterns in observational lab data, not causal effects. Not a replacement for bench trials.
      </footer>
    </div>
  );
}
