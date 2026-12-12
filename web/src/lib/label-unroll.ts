import { clamp01 } from './clamp';

type Listener = (amount: number) => void;

const listeners = new Set<Listener>();
let amount = 0;

/**
 * How far the label has unrolled, 0 to 1, is a landing-page idea rather than a
 * scene argument: the pinned section owns the beat and the scroll, and the
 * canvas may mount (or remount) later. This one module-level signal lets the
 * section drive whichever scene exists — the bottle recedes as the sheet opens —
 * and tells a late scene where the section currently is.
 */
export function setLabelUnroll(next: number): void {
  const clamped = clamp01(next);
  if (Math.abs(clamped - amount) < 0.001) return;
  amount = clamped;
  for (const listener of listeners) listener(amount);
}

export function subscribeLabelUnroll(listener: Listener): () => void {
  listeners.add(listener);
  listener(amount);
  return () => {
    listeners.delete(listener);
  };
}
