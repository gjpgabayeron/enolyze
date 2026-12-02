import type { components } from './api/schema';

/**
 * Every type here is generated from the committed `openapi.json` (ADR 0002).
 * Never hand-write a response shape: run `pnpm gen:api` after changing
 * `api/schemas.py`, and let the compiler point at what broke.
 */
type Schemas = components['schemas'];

export type BaselinesResponse = Schemas['BaselinesResponse'];
export type SimulateRequest = Schemas['SimulateRequest'];
export type SimulateResponse = Schemas['SimulateResponse'];
export type FeatureOut = Schemas['FeatureOut'];
export type FeatureRange = Schemas['FeatureRange'];
export type TemplateOut = Schemas['TemplateOut'];
export type Contribution = Schemas['Contribution'];
export type WarningOut = Schemas['WarningOut'];
export type HealthResponse = Schemas['HealthResponse'];

export type WineType = 'red' | 'white';

/** The 11 canonical keys, keyed exactly as the API spells them. */
export type FeatureValues = Record<string, number>;

export const WINE_TYPES: readonly WineType[] = ['red', 'white'];

export const WINE_LABELS: Record<WineType, string> = {
  red: 'Red',
  white: 'White',
};
