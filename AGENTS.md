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

Terminology: a *focus neighbourhood* is one kind of *nucleus* (there are several kinds). *Cluster > Locality* are
places. *SRP* is the Statistical Report Program, the national system of record. *cluster-notebook* is the backend.

## Layout

```
web/                            the app: Next.js App Router, React, TypeScript, Tailwind, Vitest (as tutor-tracker)
  messages/en.json              every user-visible string (next-intl)
  scripts/check-build.mjs       fails if a production build holds made-up data or its switch
  src/app/                      pages: / (place picker), places/[id]/[report] (a report from the side list: summary,
                                the header and Tables 1-5 with SRP's beside ours, or one table: institute,
                                core-activities, expansion, population, community-development, concentric-circles),
                                places/[id]/[report]/download.xlsx (that report in SRP's layout for the level),
                                places/[id]/summary.xlsx (SRP's export for the level), places/[id]/cluster.xlsx (a
                                cluster and every place in it, a sheet per layout), places/[id]/growth (the growth
                                profile: the current cycle and its buttons, server actions in actions.ts; each table a
                                row per cycle), places/[id]/growth/download.xlsx (SRP's Cluster Growth Profile layout),
                                sign-in, signout, api/health; places/[id]/loading.tsx answers a tap at once (#29)
  e2e/                          phone tests (Playwright, *.e2e.ts; playwright.config.ts)
  src/proxy.ts                  Clerk on every request (off only in made-up mode)
  src/components/growth/        the growth profile: GrowthTable (a table over the cycles), CyclePanel (a cycle's status and
                                buttons, the next cycle, the comments), CycleControls (the buttons, client side)
  src/components/report/        one component per SRP table (ReportTable picks it): Table1 (tabs 1a-1d), Table2 (ours
                                and SRP's columns), CirclesTable (our concentric circles), FigureList (the header facts,
                                Tables 3-5); ReportFrame and ReportList: the wide report page and its side list
  src/lib/clusterNotebook/      the server-only cluster-notebook client: request.ts (gql(), request as the signed-in
                                user), api.ts (the documents), madeUp.ts (made-up data), index.ts (what screens import)
  src/lib/excel/                spreadsheets with write-excel-file: merged multi-row headers in SRP's export shape
  src/lib/reports/              exports.ts: a column spec per SRP export (SRP's exact headers -> figure keys);
                                summary.ts: which rows a level shows, Table 1's parts; reports.ts: the side list's
                                reports and the levels each is for (from cluster-notebook's keys); growth.ts: the
                                growth profile's rows, tables and panels;
                                srpHeaders.fixture.json: SRP's sample headers and merges
  src/lib/madeUpSwitch.ts       the one switch for made-up data and the sign-in bypass (development only)
bin/check_pii.py                personal data check (pre-commit and CI); tests/test_check_pii.py its tests
.pre-commit-config.yaml         gitleaks, bin/check_pii.py (staged lines and commit message), eslint on web/
.github/workflows/              vetting.yml (job `scan`) and web.yml (jobs `check`: lint, typecheck, test, build; `phone`)
docs/                           specs and plans, local only (gitignored)
```

## Run and test

In `web/`: `npm run dev:made-up` (no Clerk, no cluster-notebook), or `npm run dev` with Clerk dev keys and a local
cluster-notebook (README). Checks: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`. The schema test
validates every `gql()` document against `../cluster-notebook/schema.graphql` when that checkout is there. Check real exit
codes; don't pipe them through `grep`. Phone tests: `npm run e2e` (Playwright, WebKit on an iPhone, against the
made-up dev server, `web/e2e/*.e2e.ts`; `npx playwright install webkit` once). tutor-tracker and nucleus-assistant
have none: ours since #29, where a slow page seemed dead on a phone. The personal data check's tests:
`pipx run pytest -q tests/test_check_pii.py`.

- Report figures come from cluster-notebook. Add a query to `api.ts` (with `gql()`), the same shape to `madeUp.ts`, and
  export it from `index.ts`; screens import only from `@/lib/clusterNotebook`.
- Null from cluster-notebook means "not recorded": never show it as 0.
- Spreadsheets: describe the header as rows of cells with `cols`/`rows` spans (`lib/excel`), and test by reading the
  file back. SRP exports keep SRP's exact header texts and merges (checked against `srpHeaders.fixture.json`), our
  figures only, numbers as numbers, dates as dates, Yes/No, not recorded as an empty cell. The one exception: Region
  and National Community, which only SRP holds, come from SRP's text (`SRP_ONLY_TEXTS`), on the page too, as the value,
  never compared. A report of one table is the level's layout cut to its header columns and that table's
  (`tableSpec`); the concentric circles, ours alone, take the nucleus layout's header columns and a circle over its
  Estimate and Named. A nucleus whose type is
  "Neighborhood" gets the Focus Neighbourhood layout; any other, the Nucleus Summary (owner).
- The growth profile (#18): cluster-notebook's cycles (`reportCycles`), frozen once final. Its `can*` flags decide which
  buttons show; its refusals come back as codes (`growth.error` in the messages). The page shows ours only, a row per
  cycle, oldest at the top. The Excel is SRP's Cluster Growth Profile (sheets Latest Cycle and All Cycles, checked
  against the fixture) plus a Status column of ours; a locality's or a nucleus's takes its summary's place columns.
  The current cycle is the newest that has begun, stored or not (cluster-notebook #803): its figures are worked out
  afresh on each read until final, so there is no Refresh; a write on one not stored yet sends no id and its first day
  (`cycleStart`), and cluster-notebook stores it.
  Made-up cycles live in memory (`resetMadeUpCycles` for tests), so the buttons work in dev.
- Timing (#30): the growth page logs one line once it is sent, `timing growth: total=… auth=… data=… render=…
  cn.GrowthProfile=…(token=…) cycles=… live=… final=… imported=… up=…` (`lib/timing.ts`), and every answer carries
  `Server-Timing: clerk;dur=…`. Fixed labels, counts and ms only: never an id, a name, a path or a variable.
- Times are shown in the cluster's time zone (`lib/reports/timeZone.ts`, America/New_York, as tutor-tracker).
- The page's words: "Attendance (total)" and "Friends of the faith" (owner); the Excel files keep SRP's own headers.
- Activity screens and the place picker come from activity-ui (`@kalantar-bahai/activity-ui`, pinned to the tag
  tutor-tracker uses).

## Personal data

- Never commit or paste personal data (names, emails, phones, addresses, srp-client uuids) into code, tests,
  commits, issues or pull requests. Tests and examples use made-up data only.
- No real place names either (clusters, localities, nuclei, regions) in any repository text: issues, pull requests,
  commits, docs, tests. Use placeholders, as for people (owner, 2026-12-28). There is no automatic check, no list
  of names and no secret: scans happen on request, run by cluster-notebook against its local database, and report
  file:line only.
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
