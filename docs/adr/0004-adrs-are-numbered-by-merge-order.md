# ADRs are numbered by merge order and indexed from git

An ADR's number is the position of the merge that implements it: the file is the first
commit of its PR, so numbering always ascends with `git log` on `main`.
`docs/adr/INDEX.md` is generated from the files and their history instead of being
maintained by hand, and the ADR-to-commit link lives there rather than in a commit
trailer, because commitlint forbids footers.

**Status:** accepted (2026-12-02)

## Considered options

- **An `ADR: NNNN` trailer in the commit.** The obvious way to link the two, and it
  contradicts the one-line commit rule in `commitlint.config.mjs`.
- **Numbering ADRs by commit hash after the fact.** Impossible for a decision that has
  to be written *before* the code it describes exists.
- **A hand-maintained index.** It drifts silently; a generated one can be checked.

## Consequences

- A superseded decision keeps its number. A new ADR is appended and the old one's status
  becomes `superseded by ADR-NNNN`.
- Numbers are never reused, even if an ADR is deleted before merge.
- `pnpm docs:index` runs whenever an ADR's title or status changes. CI fails on a stale
  index, which is the only maintenance this adds.
