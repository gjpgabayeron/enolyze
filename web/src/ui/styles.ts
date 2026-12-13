/**
 * The focus ring, once.
 *
 * Spec §8.6 requires every control to be keyboard visible; before this existed
 * the same sixty-character string was pasted into twelve call sites and had
 * drifted between `outline-offset-2` and `outline-offset-4`. Offsets that
 * differ on purpose (the two wordmark links sit in a 32px box) still pass
 * their own `outline-offset-*`.
 */
export const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy';

/** Wordmark links sit in a small box, so the ring is pushed out one step. */
export const WORDMARK_FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy';
