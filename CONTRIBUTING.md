# Contributing

## Setup

Once per clone, enable the commit vetting hooks:

```sh
brew install gitleaks pre-commit && pre-commit install --allow-missing-config
cd web && npm install   # the eslint hook uses web/'s eslint
```

The place name check reads its list of real place names from
`~/.config/kalantar-bahai/place-names.txt` (one per line; the owner provides it, and it is never
committed). Without it the check warns and skips place names; CI uses the `PLACE_NAMES` secret.

Running the app: [README.md](README.md).

The tests of the personal data check: `pipx run pytest -q tests/test_check_pii.py`.

## Changes

- Every change goes through a branch and a pull request that links an issue. Never commit to `main`.
- Commit subjects are `area: what changed`, with a body saying why.
- No credentials or personal data (names, emails, phones, addresses, SRP identifiers) in code,
  tests, commits, issues or pull requests. Use obviously made-up values.
- No real place names (clusters, localities, nuclei, regions) in any of those either: use
  placeholders such as "Locality A". `bin/check_pii.py --all` checks every tracked file, and
  `--files` checks issue or pull request text saved to a file.
- The pre-commit hooks (`.pre-commit-config.yaml`) and CI (`.github/workflows/vetting.yml`) catch
  secrets (gitleaks) and emails, phone numbers, uuids and listed place names (`bin/check_pii.py`), in
  added lines and commit messages. They do not catch people's names or addresses, so read your diff.
  Never bypass the hooks. For a false positive, mark the line `pii-allow`.
- The hooks and CI also lint `web/` with eslint. CI (`.github/workflows/web.yml`) runs lint, typecheck,
  tests and build on every pull request.
- No user-visible text in code: add it to `web/messages/en.json` and use next-intl.
- cluster-notebook is called only from the server, through `web/src/lib/clusterNotebook/`. Register
  each GraphQL document with `gql()` so the schema test checks it. Report figures come from
  cluster-notebook; the app never computes them.
- Made-up data lives only in `web/src/lib/clusterNotebook/madeUp.ts`, with every id starting `made-up-`:
  the build check looks for that. Never loosen `web/src/lib/madeUpSwitch.ts`; it also bypasses sign-in.
- Exports (spreadsheets, PDF) carry counts only until the owner's export rules are written down.
