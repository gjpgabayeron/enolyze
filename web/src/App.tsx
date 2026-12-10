import { useEffect, useMemo, useState } from 'react';

import appIcon from './assets/home/app-icon.svg';
import paperTexture from './assets/home/paper-texture.png';
import { getBaselines, getHealth } from './api/client';
import { AboutModel } from './components/AboutModel';
import { MobileScoreBar } from './components/MobileScoreBar';
import { ScorePanel } from './components/ScorePanel';
import { SliderField } from './components/SliderField';
import { WineTypeToggle } from './components/WineTypeToggle';
import { useSimulation } from './hooks/useSimulation';
import { FORMULATION_NOTE_DISCLAIMER, downloadFormulationNote } from './lib/export-note';
import { WINE_LABELS } from './types';
import type {
  BaselinesResponse,
  FeatureOut,
  FeatureValues,
  HealthResponse,
  WineType,
} from './types';

const REPOSITORY_URL = 'https://github.com/gjpgabayeron/enolyze';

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

  // The note is built from the response the panel is showing, so the file and
  // the screen can never describe different runs (spec §8.5).
  const handleExport = () => {
    if (!meta || !baseline || !values || !result) return;
    downloadFormulationNote({
      wineType,
      wineLabel: WINE_LABELS[wineType],
      meta,
      baseline,
      values,
      result,
    });
  };

  if (loadError) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16">
        <h1 className="font-display text-xl font-bold">Enolyze could not start</h1>
        <p className="mt-2 text-[13px] leading-5 text-ink-soft">{loadError}</p>
        <p className="mt-4 overflow-x-auto rounded-lg bg-ink/5 px-3 py-2 font-mono text-xs text-ink">
          uv run uvicorn api.main:app --reload
        </p>
      </main>
    );
  }

  if (!meta || !baseline || !values) {
    return (
      <main className="px-4 py-16 text-center text-[13px] text-ink-soft">Loading the model…</main>
    );
  }

  const template = meta.baselines[wineType];

  return (
    <div className="sandbox-page flex h-dvh flex-col overflow-hidden bg-white text-ink">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 opacity-10"
        style={{
          backgroundImage: `url(${paperTexture})`,
          backgroundSize: '1024px 1024px',
          backgroundRepeat: 'repeat',
        }}
      />

      <header className="relative z-50 flex h-14 shrink-0 items-center justify-between border-b border-black/5 bg-[#fffdf9]/90 px-4 backdrop-blur-sm sm:px-16">
        <a
          href="?"
          aria-label="Enolyzer home"
          className="block size-8 rounded-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy"
        >
          <img src={appIcon} alt="" className="block size-8" />
        </a>

        <nav
          aria-label="Primary"
          className="flex items-center gap-4 font-cal text-base tracking-[-0.02em]"
        >
          <a
            href="#about"
            className="transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy"
          >
            ABOUT
          </a>
          <a
            href={REPOSITORY_URL}
            target="_blank"
            rel="noreferrer"
            className="transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy"
          >
            GITHUB
          </a>
        </nav>
      </header>

      <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 flex-col overflow-y-auto px-4 pb-6 pt-4 sm:px-8 sm:pt-6 lg:flex-row lg:gap-12 lg:overflow-hidden lg:px-16 lg:pt-8">
        <MobileScoreBar result={result} pending={pending} error={simulationError} />

        <section
          aria-label="Parameters"
          className="min-w-0 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col"
        >
          <div className="mb-6 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-ink/10 pb-3">
            <WineTypeToggle value={wineType} onChange={setWineType} />
            <p className="order-2 w-full min-w-0 text-[13px] leading-5 text-ink-soft sm:w-auto sm:flex-1">
              <span className="font-medium text-ink">{template?.name ?? 'Typical wine'}</span> —
              adjust any parameter and watch the estimate move.
            </p>
            <button
              type="button"
              onClick={() => setValues({ ...baseline })}
              className="order-1 ml-auto rounded-[2px] border border-ink/20 px-3 py-1.5 text-[13px] font-medium text-ink transition-colors hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy sm:order-3"
            >
              Reset to baseline
            </button>
          </div>

          {/* The only scroll container on desktop: the parameters, not the page. */}
          <div className="scroll-area flex flex-col gap-8 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pb-4 lg:pr-2">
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
                  className="group"
                >
                  <summary
                    id={summaryId}
                    className="flex cursor-pointer list-none items-center justify-between gap-3 font-display text-xl font-bold leading-[26px] capitalize focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy [&::-webkit-details-marker]:hidden"
                  >
                    <span>{group.group}</span>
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

        <aside className="scroll-area mt-6 min-w-0 space-y-4 lg:mt-0 lg:w-[26rem] lg:shrink-0 lg:overflow-y-auto lg:pb-4">
          <ScorePanel
            result={result}
            labels={labels}
            pending={pending}
            error={simulationError}
            onExport={handleExport}
          />
          <AboutModel meta={meta} health={health} />
        </aside>
      </main>

      <footer className="relative z-10 mx-auto w-full max-w-[1600px] shrink-0 border-t border-black/5 px-4 pb-3 pt-2 text-[11px] leading-4 text-ink-soft sm:px-8 lg:px-16">
        {FORMULATION_NOTE_DISCLAIMER}
      </footer>
    </div>
  );
}
