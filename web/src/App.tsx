import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { getBaselines, getHealth } from './api/client';
import { AboutModel } from './components/AboutModel';
import { BrandFooter } from './components/BrandFooter';
import { MobileScoreBar } from './components/MobileScoreBar';
import { ScorePanel } from './components/ScorePanel';
import { SimulatorHeader } from './components/SimulatorHeader';
import { SliderField } from './components/SliderField';
import { WineTypeToggle } from './components/WineTypeToggle';
import { useSimulation } from './hooks/useSimulation';
import { downloadFormulationNote } from './lib/export-note';
import { WINE_LABELS } from './types';
import type {
  BaselinesResponse,
  FeatureOut,
  FeatureValues,
  HealthResponse,
  WineType,
} from './types';
import { Button } from './ui/Button';
import { FOCUS_RING } from './ui/styles';

const GROUP_LABELS: Record<string, string> = {
  acidity: 'Acidity',
  protection: 'Protection',
  body: 'Body',
  structure: 'Structure',
};

function groupLabel(group: string) {
  return (
    GROUP_LABELS[group] ?? group.replace(/_/g, ' ').replace(/^./, (char) => char.toUpperCase())
  );
}

export default function App() {
  const [wineType, setWineType] = useState<WineType>('red');
  const [meta, setMeta] = useState<BaselinesResponse | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [baseline, setBaseline] = useState<FeatureValues | null>(null);
  const [values, setValues] = useState<FeatureValues | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Categories start open. Collapsing has to survive the re-render that every
  // settled simulation triggers, so `open` is controlled rather than defaulted.
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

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

  // On a phone the four categories would push the result three screens down, so
  // the first visit starts with one open group. Desktop keeps everything open.
  const didInitCollapse = useRef(false);
  useLayoutEffect(() => {
    if (didInitCollapse.current || groups.length === 0) return;
    didInitCollapse.current = true;
    if (window.matchMedia('(max-width: 1023px)').matches) {
      const next: Record<string, boolean> = {};
      for (const group of groups.slice(1)) next[group.group] = true;
      setCollapsed(next);
    }
  }, [groups]);

  const dirty = useMemo(() => {
    if (!baseline || !values) return false;
    return Object.keys(baseline).some((key) => Math.abs((values[key] ?? 0) - baseline[key]) > 1e-9);
  }, [baseline, values]);

  // The note is built from the response the panel is showing, so the file and
  // the screen can never describe different runs (spec §8.5).
  const handleExport = () => {
    if (!meta || !baseline || !values || !result) return;
    downloadFormulationNote({
      wineType,
      wineLabel: WINE_LABELS[wineType],
      baseline,
      values,
      result,
      meta,
    });
  };

  if (loadError) {
    return (
      <div className="sandbox-page flex min-h-dvh flex-col bg-paper text-ink">
        <SimulatorHeader />
        <main className="flex flex-1 items-center justify-center px-4 py-16">
          <div className="w-full max-w-xl">
            <p className="label text-burgundy">The simulator</p>
            <h1 className="mt-2 font-cal text-xl leading-[0.95] tracking-[-0.035em]">
              Enolyzer could not start.
            </h1>
            <p className="mt-3 text-sm leading-6 text-ink-soft">{loadError}</p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button onClick={() => window.location.reload()}>Retry</Button>
              <a
                href="/"
                className={`text-sm font-medium underline underline-offset-4 ${FOCUS_RING}`}
              >
                Back to home
              </a>
            </div>

            <details className="mt-8 text-sm text-ink-soft">
              <summary className="cursor-pointer font-medium text-ink">Running locally?</summary>
              <p className="mt-2">Start the API, then retry:</p>
              <p className="mt-2 overflow-x-auto rounded-surface bg-ink/5 px-3 py-2 font-mono text-xs text-ink">
                uv run uvicorn api.main:app --reload
              </p>
            </details>
          </div>
        </main>
        <BrandFooter />
      </div>
    );
  }

  if (!meta || !baseline || !values) {
    return (
      <div className="sandbox-page flex min-h-dvh flex-col bg-paper text-ink">
        <SimulatorHeader />
        <main className="flex flex-1 items-center justify-center px-4 py-16" role="status">
          <div className="w-full max-w-md">
            <p className="label text-burgundy">The simulator</p>
            <h1 className="mt-2 font-cal text-xl leading-[0.95] tracking-[-0.035em]">
              Loading the simulator.
            </h1>
            <p className="mt-3 text-sm text-ink-soft">
              Reading the baselines and the model contract…
            </p>
            <div aria-hidden className="mt-6 space-y-2">
              <div className="h-2 w-2/3 rounded-full bg-ink/10" />
              <div className="h-2 w-1/2 rounded-full bg-ink/10" />
              <div className="h-2 w-3/4 rounded-full bg-ink/10" />
            </div>
          </div>
        </main>
        <BrandFooter />
      </div>
    );
  }

  const template = meta.baselines[wineType];

  return (
    <div className="sandbox-page flex h-dvh flex-col overflow-hidden overscroll-none bg-paper text-ink">
      <a
        href="#results"
        className={`sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded-control focus:border focus:border-ink/20 focus:bg-page focus:px-3 focus:py-1.5 focus:text-sm focus:font-medium focus:text-ink ${FOCUS_RING}`}
      >
        Skip to results
      </a>

      <SimulatorHeader
        center={
          <>
            <span aria-hidden className="h-6 w-px shrink-0 bg-ink/10" />
            <WineTypeToggle value={wineType} onChange={setWineType} />
            <p className="min-w-0 flex-1 truncate text-sm text-ink-soft">
              <span className="font-medium text-ink">{template?.name ?? 'Typical wine'}</span>
              <span aria-hidden className="mx-2 text-ink/25">
                /
              </span>
              {meta.features.length} parameters
            </p>
          </>
        }
      />

      <div className="shrink-0 border-b border-ink/10 lg:hidden">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 sm:px-16">
          <WineTypeToggle value={wineType} onChange={setWineType} />

          <p className="hidden min-w-0 flex-1 truncate text-sm text-ink-soft sm:block">
            <span className="font-medium text-ink">{template?.name ?? 'Typical wine'}</span>
            <span aria-hidden className="mx-2 text-ink/25">
              /
            </span>
            {meta.features.length} parameters
          </p>
        </div>
      </div>

      <div className="mx-auto grid min-h-0 w-full max-w-[1440px] flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] px-0 lg:grid-cols-[minmax(0,1fr)_416px] lg:gap-x-12 lg:px-16">
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain lg:contents">
          <div className="flex min-w-0 flex-col px-4 pb-4 sm:px-16 lg:col-start-1 lg:min-h-0 lg:px-0 lg:pb-0">
            <div className="shrink-0 pb-6 pt-6 lg:pb-8 lg:pt-8">
              <p className="label text-burgundy">The simulator</p>
              <h1 className="mt-2 max-w-[22ch] font-cal text-2xl leading-[0.95] tracking-[-0.035em] sm:text-display">
                Move a measurement.
              </h1>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                <span className="font-medium text-ink sm:hidden">
                  {template?.name ?? 'Typical wine'}
                  <span aria-hidden className="mx-2 text-ink/25">
                    /
                  </span>
                </span>
                {meta.features.length} lab measurements. Adjust one and the model re-estimates.
                Every score is an estimate, not a measurement.
              </p>
            </div>

            <MobileScoreBar result={result} pending={pending} error={simulationError} />

            <section
              aria-label="Parameters"
              className="min-w-0 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col"
            >
              <h2 className="sr-only">Parameters</h2>

              <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-3">
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-ink-soft sm:flex sm:flex-wrap sm:items-center">
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden className="size-2 rounded-full bg-ok/70" />
                    typical
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden className="size-2 rounded-full bg-caution/40" />
                    outside typical
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden className="size-2 rounded-full bg-danger/30" />
                    outside observed
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden className="h-3 w-px bg-ink/40" />
                    baseline
                  </span>
                </div>

                <Button
                  onClick={() => setValues({ ...baseline })}
                  disabled={!dirty}
                  className="ml-auto"
                >
                  <span className="sm:hidden">Reset</span>
                  <span className="hidden sm:inline">Reset to baseline</span>
                </Button>
              </div>

              {/* The only scroll container on desktop: the parameters, not the page. */}
              <div className="scroll-area flex flex-col overscroll-contain lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pb-4 lg:pr-2">
                {groups.map((group) => {
                  const summaryId = `group-${group.group}`;
                  const isOpen = !collapsed[group.group];
                  return (
                    <details
                      key={group.group}
                      open={isOpen}
                      onToggle={(event) => {
                        const open = event.currentTarget.open;
                        const nextCollapsed = !open;
                        setCollapsed((current) =>
                          current[group.group] === nextCollapsed
                            ? current
                            : { ...current, [group.group]: nextCollapsed },
                        );
                      }}
                      className="group border-t border-ink/10 pt-6 first:border-t-0 first:pt-0"
                    >
                      <summary
                        id={summaryId}
                        className={`flex cursor-pointer list-none items-center justify-between gap-3 font-cal text-lg ${FOCUS_RING} lg:sticky lg:top-0 lg:z-10 lg:bg-paper lg:py-2 [&::-webkit-details-marker]:hidden`}
                      >
                        <span className="flex items-baseline gap-2">
                          {groupLabel(group.group)}
                          <span className="label text-ink-soft">{group.features.length}</span>
                        </span>
                        <svg
                          aria-hidden
                          viewBox="0 0 16 16"
                          fill="none"
                          className="size-4 shrink-0 text-ink-soft transition-transform group-open:rotate-180"
                        >
                          <path
                            d="M4 6l4 4 4-4"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </summary>

                      <div
                        role="group"
                        aria-labelledby={summaryId}
                        className="mt-4 flex flex-col gap-2"
                      >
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
                                setValues((current) =>
                                  current ? { ...current, [key]: next } : current,
                                )
                              }
                            />
                          );
                        })}
                      </div>
                    </details>
                  );
                })}
              </div>
            </section>
          </div>

          <aside
            id="results"
            tabIndex={-1}
            className="scroll-area mt-6 min-w-0 scroll-mt-20 overscroll-contain px-4 pb-4 sm:px-16 lg:col-start-2 lg:mt-0 lg:flex lg:min-h-0 lg:w-auto lg:flex-col lg:overflow-y-auto lg:px-0 lg:pb-4 lg:pt-8 lg:scroll-mt-4"
          >
            <ScorePanel
              result={result}
              labels={labels}
              pending={pending}
              error={simulationError}
              onExport={handleExport}
              about={<AboutModel meta={meta} health={health} />}
              className="lg:min-h-0 lg:flex-1"
            />
          </aside>
        </main>
      </div>

      <BrandFooter />
    </div>
  );
}
