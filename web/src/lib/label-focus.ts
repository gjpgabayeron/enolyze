type Listener = (focused: boolean) => void;

const listeners = new Set<Listener>();
let focused = false;

/**
 * "The label is open" is a landing-page idea, not a scene argument: the pinned
 * section owns the beat, and the canvas may mount (or remount) later. This one
 * module-level signal lets the section tell whichever scene exists to square up,
 * and tells a late scene where the section currently is.
 */
export function setLabelFocus(next: boolean): void {
  if (next === focused) return;
  focused = next;
  for (const listener of listeners) listener(focused);
}

export function subscribeLabelFocus(listener: Listener): () => void {
  listeners.add(listener);
  listener(focused);
  return () => {
    listeners.delete(listener);
  };
}
