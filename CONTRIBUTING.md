# Contributing

## Setup

Once per clone, enable the commit vetting hooks:

```sh
brew install gitleaks pre-commit && pre-commit install --allow-missing-config
```

The tests of the personal data check: `pipx run pytest -q tests/test_check_pii.py`.

## Changes

- Every change goes through a branch and a pull request that links an issue. Never commit to `main`.
- Commit subjects are `area: what changed`, with a body saying why.
- No credentials or personal data (names, emails, phones, addresses, SRP identifiers) in code,
  tests, commits, issues or pull requests. Use obviously made-up values.
- The pre-commit hooks (`.pre-commit-config.yaml`) and CI (`.github/workflows/vetting.yml`) catch
  secrets (gitleaks) and emails, phone numbers and uuids (`bin/check_pii.py`), in added lines and
  commit messages. They do not catch names or addresses, so read your diff. Never bypass the hooks.
  For a false positive, mark the line `pii-allow`.
- Exports (spreadsheets, PDF) carry counts only until the owner's export rules are written down.
