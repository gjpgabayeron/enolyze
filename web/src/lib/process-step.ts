type State = {
  /** True while the How It Works pin holds the section at the top of the viewport. */
  active: boolean;
  /** Which beat is showing, 0–3. */
  step: number;
};

type Listener = (state: State) => void;

let state: State = { active: false, step: 0 };
const listeners = new Set<Listener>();

/**
 * The pinned How It Works section and the support cards that annotate the bottle
 * cannot live in the same subtree: ScrollTrigger parks the section with a
 * transform, and a transformed ancestor is a stacking context, so nothing inside
 * it can be lifted above the 3D canvas. This module-level signal is the seam
 * between them — the section publishes which beat is showing, and the overlay
 * (a sibling of the canvas, at a higher level) draws the matching card.
 */
export function setProcessStep(next: Partial<State>): void {
  const merged = { ...state, ...next };
  if (merged.active === state.active && merged.step === state.step) return;
  state = merged;
  for (const listener of listeners) listener(state);
}

export function subscribeProcessStep(listener: Listener): () => void {
  listeners.add(listener);
  listener(state);
  return () => {
    listeners.delete(listener);
  };
}
