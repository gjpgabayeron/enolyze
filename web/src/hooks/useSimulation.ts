import { useEffect, useState } from 'react';

import { ApiError, simulate } from '../api/client';
import type { FeatureValues, SimulateResponse, WineType } from '../types';

const DEBOUNCE_MS = 150;

export type SimulationState = {
  result: SimulateResponse | null;
  pending: boolean;
  error: string | null;
};

/**
 * Debounced, abortable simulation request (spec §8.3).
 *
 * The in-flight request is aborted on every new keystroke, and a late response
 * is ignored by checking the signal — never by comparing timestamps.
 */
export function useSimulation(
  wineType: WineType,
  baseline: FeatureValues | null,
  values: FeatureValues | null,
): SimulationState {
  const [result, setResult] = useState<SimulateResponse | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!baseline || !values) return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setPending(true);
      void simulate({ wine_type: wineType, baseline, features: values }, controller.signal)
        .then((body) => {
          if (controller.signal.aborted) return;
          setResult(body);
          setError(null);
        })
        .catch((cause: unknown) => {
          if (controller.signal.aborted) return;
          setError(
            cause instanceof ApiError
              ? cause.message
              : 'The model could not be reached. Check that the API is running, then retry.',
          );
        })
        .finally(() => {
          if (controller.signal.aborted) return;
          setPending(false);
        });
    }, DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [wineType, baseline, values]);

  return { result, pending, error };
}
