/**
 * Prettier and Ruff as a commit gate, so formatting is identical for people who
 * do not have format-on-save configured.
 *
 * Generated files are deliberately out of scope: `openapi.json` and `schemas/`
 * are byte-stable output of scripts/export_contract.py, and a formatter that
 * rewrites them would make the contract-drift check fail on every commit.
 */
export default {
  'web/**/*.{ts,tsx,css,md}': ['prettier --write'],
  'web/**/*.json': ['prettier --write'],
  '.github/**/*.{yml,yaml,md}': ['prettier --write'],
  '{README,GLOSSARY,AGENTS}.md': ['prettier --write'],
  '*.py': ['uv run ruff check --fix --no-respect-gitignore', 'uv run ruff format'],
};
