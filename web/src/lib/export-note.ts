import type { BaselinesResponse, FeatureValues, SimulateResponse, WineType } from '../types';
import { formatFeature, formatScore, formatSigned, formatUnit } from './format';

/**
 * The formulation note (spec §8.5) and definition-of-done §10.7.
 *
 * Built from the response the panel is already showing, so the note can never
 * describe a different run than the screen. Client-side only: no endpoint, no
 * schema. Precision comes from `SCORE_DECIMALS` and the API's per-feature
 * `decimals` — nothing here invents a digit.
 */

const DISCLAIMER =
  'Patterns in observational lab data, not causal effects. Not a replacement for bench trials.';

export type NoteInput = {
  wineType: WineType;
  wineLabel: string;
  meta: BaselinesResponse;
  baseline: FeatureValues;
  values: FeatureValues;
  result: SimulateResponse;
  now?: Date;
};

export type FormulationNote = {
  filename: string;
  content: string;
};

/** Filesystem-safe, second-precision timestamp: `2026-12-10T08-15-32Z`. */
function stamp(date: Date): string {
  return date
    .toISOString()
    .replace(/\.\d{3}Z$/, 'Z')
    .replace(/:/g, '-');
}

/** `Alcohol (% vol)`, or just the label when the unit is the contract's dash. */
function parameterName(label: string, unit: string): string {
  const suffix = formatUnit(unit);
  return suffix ? `${label} (${suffix})` : label;
}

export function buildFormulationNote({
  wineType,
  wineLabel,
  meta,
  baseline,
  values,
  result,
  now = new Date(),
}: NoteInput): FormulationNote {
  const generated = now.toISOString();
  const rows = meta.features
    .filter((feature) => feature.modeled)
    .map((feature) => {
      const from = baseline[feature.key];
      const to = values[feature.key];
      if (from === undefined || to === undefined) return null;
      if (Math.abs(to - from) < 1e-9) return null;
      return `| ${parameterName(feature.label, feature.unit)} | ${formatFeature(from, feature.decimals)} | ${formatFeature(to, feature.decimals)} | ${formatSigned(to - from, feature.decimals)} |`;
    })
    .filter((row): row is string => row !== null);

  const table =
    rows.length > 0
      ? ['| Parameter | Baseline | Adjusted | Change |', '| --- | --- | --- | --- |', ...rows].join(
          '\n',
        )
      : `_No parameter differs from the ${wineLabel} baseline._`;

  const notes =
    result.warnings.length > 0
      ? result.warnings.map((warning) => `- ${warning.message}`).join('\n')
      : '- No realism warnings.';

  const content = [
    `# Formulation Note — ${wineLabel}`,
    '',
    `Generated: ${generated} · Model: ${meta.meta.variant} / ${meta.meta.model_version}`,
    '',
    table,
    '',
    `Expected score: ${formatScore(result.baseline_score)} → ${formatScore(result.simulated_score)} (Δ ${formatSigned(result.delta)})`,
    `Typical model error: ±${formatScore(result.uncertainty.band_90)} (90%)`,
    '',
    '## Notes',
    notes,
    '',
    `> ${DISCLAIMER}`,
    '',
  ].join('\n');

  return {
    filename: `formulation-note-${wineType}-${stamp(now)}.md`,
    content,
  };
}

/**
 * Hands the note to the browser. Returns the filename so a caller can tell the
 * user what was written; throws only if the document is unavailable (never in
 * the app).
 */
export function downloadFormulationNote(input: NoteInput): string {
  const { filename, content } = buildFormulationNote(input);
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  // Revoke on the next task: Safari has not always taken the URL synchronously.
  setTimeout(() => URL.revokeObjectURL(url), 0);
  return filename;
}

export { DISCLAIMER as FORMULATION_NOTE_DISCLAIMER };
