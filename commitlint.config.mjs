/**
 * Commit messages are one line: `type(scope): subject`.
 *
 * No body, no footer, no bullet list, no trailers. The why lives in the PR
 * description and in docs/adr/, where it can be found later; the log stays a
 * scannable index of what changed and where.
 */
export default {
  extends: ['@commitlint/config-conventional'],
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
