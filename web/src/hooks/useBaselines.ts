import { useEffect, useState } from 'react';

import { getBaselines } from '../api/client';
import type { BaselinesResponse } from '../types';

/**
 * One baselines request per page load.
 *
 * The plate needs the same feature metadata the simulator uses, and spec §8.1
 * says that metadata comes from `/api/baselines` and nowhere else. The hook is
 * deliberately silent on failure: the landing must read as it did before the
 * plate existed, not as an error state.
 */
let cached: Promise<BaselinesResponse> | null = null;

function load(): Promise<BaselinesResponse> {
  if (!cached) {
    cached = getBaselines().catch((cause: unknown) => {
      cached = null;
      throw cause;
    });
  }
  return cached;
}

export function useBaselines(): BaselinesResponse | null {
  const [meta, setMeta] = useState<BaselinesResponse | null>(null);

  useEffect(() => {
    let cancelled = false;
    load()
      .then((value) => {
        if (!cancelled) setMeta(value);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  return meta;
}
