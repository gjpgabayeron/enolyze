/**
 * Commit messages are one line: `type(scope): subject`.
 *
 * No body, no footer, no bullet list, no trailers. The why lives in the PR
 * description and in docs/adr/, where it can be found later; the log stays a
 * scannable index of what changed and where.
 *
 * The explicit ignores below are the five commits that predate this convention
 * (the `data`, `ml`, and bare `docs` commits from the first week). They are
 * grandfathered so the first `dev` -> `main` merge can be checked; do not add to
 * this list. A new non-conforming commit must be fixed, not ignored.
 */
const LEGACY = [
  /^docs: add IMRAD modeling report(?:\n|$)/,
  /^feat\(ml\): add stratified evaluation split design(?:\n|$)/,
  /^ml: add wine cleaning and baseline artifacts(?:\n|$)/,
  /^add data inspection notebook(?:\n|$)/,
  /^data: add wine quality dataset(?:\n|$)/,
];

export default {
  extends: ['@commitlint/config-conventional'],
  ignores: [(message) => LEGACY.some((pattern) => pattern.test(message))],
  rules: {
    'body-empty': [2, 'always'],
    'footer-empty': [2, 'always'],
    'header-max-length': [2, 'always', 100],
    'scope-empty': [2, 'never'],
    'scope-enum': [
      2,
      'always',
      ['api', 'web', 'ml', 'contract', 'tests', 'docs', 'adr', 'ci', 'deps', 'repo'],
    ],
  },
};
