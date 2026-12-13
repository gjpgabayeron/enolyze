/**
 * Pin lengths, in multiples of the pinned section's own height.
 *
 * The pinned sections and the bottle's journey both read these: the bottle
 * measures where each pin starts from the DOM, and needs to know how far the
 * scroll travels before the section releases. One number, two readers.
 */
export const PROCESS_PIN = 1.6;
export const MODEL_PIN = 2.4;
