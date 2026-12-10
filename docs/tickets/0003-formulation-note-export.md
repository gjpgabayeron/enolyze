---
id: 3
title: Export the formulation note as a download
status: done
blocks: []
---

# Export the formulation note as a download

**Why.** Spec §8.5 requires a client-side Markdown export, and definition-of-done
§10.7 requires the note to carry parameters, delta, band, warnings, disclaimer,
timestamp, and `model_version`. The button currently says "Not implemented yet".

**Does.** Clicking "Export formulation note" downloads
`formulation-note-<wineType>-<timestamp>.md`, assembled in the browser from the
live `SimulateResponse` and the committed feature metadata. No server call, no
contract change.

**Done when.**

- [x] The note has the §8.5 shape: title, generated/model line, the parameter
      table (only parameters that differ from baseline), expected score, band,
      notes with warnings, and the §8.4 disclaimer.
- [x] The filename matches `formulation-note-<wineType>-<timestamp>.md` and is
      safe on Windows (no `:` or `.` in the timestamp).
- [x] Clicking export issues no network request.
- [x] Precision comes from `SCORE_DECIMALS` and the API's per-feature `decimals`,
      not from constants in the export module.
- [x] With no parameters changed, the note says so instead of emitting an empty
      table.

**Verify.** `pnpm dev`, open `?view=simulator`, move one slider, click "Export
formulation note", open the downloaded file in `docs/`'s Markdown preview; compare
against §8.5. Filename and body must both name the wine type, and the body must
end with the disclaimer.
