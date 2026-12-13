export type ClassValue = string | false | null | undefined;

/**
 * Join class strings, dropping the falsy branch of a conditional.
 *
 * Three lines rather than a dependency: `clsx` and `tailwind-merge` would both
 * be a new package in a bundle that has no component library to justify one.
 * Keep conflict-free by composing, not by merging — the lint rule
 * `better-tailwindcss/no-conflicting-classes` catches the cases this cannot.
 */
export function cx(...values: ClassValue[]): string {
  return values.filter(Boolean).join(' ');
}
