/**
 * The rule that opens a section.
 *
 * A 2px ink line across the viewport with a short burgundy tick pinned to the
 * content column, so the rule bleeds but its mark still lines up with the copy
 * at every width. It is the landing's chapter mark: no number, no label.
 * Sections that change surface (the tinted model sheet, the burgundy closing
 * block) are their own boundary and do not take one.
 */
export function SectionRule() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0">
      <div className="h-0.5 bg-ink" />
      <div className="absolute inset-x-0 top-0 mx-auto max-w-[1440px] px-6 sm:px-16">
        <div className="h-0.5 w-16 bg-burgundy" />
      </div>
    </div>
  );
}
