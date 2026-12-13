/**
 * The device gate from ADR-0005 §4 and spec 0002 §5.
 *
 * One module, one predicate: the homepage mounts the 3D hero only when every
 * condition holds, and otherwise keeps the SVG that is already in the DOM. The
 * conditions are deliberately boring — a media query each, two navigator hints,
 * and a WebGL2 probe — because a gate that is hard to read is a gate nobody
 * dares change.
 */

const LG_WIDTH = '(min-width: 1024px)';
const MOTION = '(prefers-reduced-motion: no-preference)';

interface NetworkInformation {
  saveData?: boolean;
  effectiveType?: string;
}

interface NavigatorHints extends Navigator {
  deviceMemory?: number;
  connection?: NetworkInformation;
}

/** WebGL2 is the oldest baseline we support (spec 0002 §5). */
function hasWebGL2(): boolean {
  try {
    const probe = document.createElement('canvas');
    const context = probe.getContext('webgl2');
    if (!context) return false;
    // Release the probe context immediately: some drivers cap live contexts,
    // and the real one is created a few milliseconds later.
    context.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** True only when the 3D bottle may replace the SVG for this visit. */
export function shouldMountBottle(): boolean {
  if (typeof window === 'undefined') return false;

  if (!window.matchMedia(LG_WIDTH).matches) return false;
  if (!window.matchMedia(MOTION).matches) return false;

  const navigatorHints = navigator as NavigatorHints;
  const connection = navigatorHints.connection;
  if (connection?.saveData) return false;
  if (connection?.effectiveType === 'slow-2g' || connection?.effectiveType === '2g') return false;

  // Four cores is the floor the spike measured; `deviceMemory` is Chrome-only,
  // so its absence is advisory rather than disqualifying.
  if (typeof navigatorHints.hardwareConcurrency === 'number') {
    if (navigatorHints.hardwareConcurrency < 4) return false;
  }
  if (typeof navigatorHints.deviceMemory === 'number' && navigatorHints.deviceMemory < 4) {
    return false;
  }

  return hasWebGL2();
}
