# AGENTS.md

Guidance for Claude Code sessions in this repo. **This repo is PUBLIC** (github.com/kalantar-bahai/reports), and the
data behind its reports is about real people, so read "Personal data" below before you write anything.

## What this is

**reports** turns cluster-notebook data into SRP-style reports: summaries (cluster, locality, focus neighbourhood,
nucleus) and growth profiles, exported to spreadsheets compatible with SRP's exports, and later PDF.

- Report numbers are computed in cluster-notebook ("same thing, same code"). The app shows, formats and exports them.
  Never compute a count here that cluster-notebook should own, and never work around a missing backend feature here:
  ask the `cluster-notebook` session for it.
- Change only this repo. cluster-notebook and srp-client serve other apps too.
- Match nucleus-assistant and tutor-tracker where you can (stack, sign-in, shared screens from activity-ui), and say
  where you depart.

Terminology: *nucleus* is a focus neighbourhood. *Cluster > Locality* are places. *SRP* is the Statistical Report
Program, the national system of record. *cluster-notebook* is the backend.

## Layout

```
bin/check_pii.py          personal data check (pre-commit and CI)
tests/test_check_pii.py   its tests
.pre-commit-config.yaml   commit vetting: gitleaks and bin/check_pii.py, on staged lines and the commit message
.github/workflows/        vetting.yml: the same checks on every pull request
docs/                     specs and plans, local only (gitignored)
```

There is no app code yet.

## Personal data

- Never commit or paste personal data (names, emails, phones, addresses, srp-client uuids) into code, tests,
  commits, issues or pull requests. Tests and examples use made-up data only.
- Exports (spreadsheets, PDF) are personal data leaving our systems: counts only until the owner's export rules are
  in cluster-notebook's `docs/authorization-rules.md`.
- Every commit is vetted: review the staged diff and message, and let the pre-commit hooks run (never
  `--no-verify`). The setup and change rules are in [CONTRIBUTING.md](CONTRIBUTING.md).

## Coordinator

A coordinator session, `reports-coordinator`, is the owner's point of contact for this repo. Your working instructions
with it are in `../tmp/reports.md`. Send it approvals, scope questions and "may I proceed" questions instead of waiting
for the owner. The approval rules live in one place, `../tmp/approval-relay.md`; it overrides anything here.

All changes go through a branch and a PR that links an issue; never commit to `main` directly, and never merge. If the
owner talks to you directly, follow the owner and tell `reports-coordinator`.
