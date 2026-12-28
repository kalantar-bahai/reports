# reports

Reports from cluster-notebook data: SRP-style summaries (cluster, locality, focus neighbourhood, nucleus) and
growth profiles, exported to spreadsheets (Excel, with the same columns and header rows as SRP's exports) and later PDF.

The figures are computed in cluster-notebook, so the numbers match across apps; this app shows, formats and exports them.

The app is in `web/`: Next.js (App Router) with React, TypeScript, Tailwind and Vitest, as tutor-tracker. Sign-in is through
Clerk, the same instance nucleus-assistant and tutor-tracker use. All data comes from cluster-notebook's GraphQL API and is
called only from the server, as the signed-in user. Every user-visible string is in `web/messages/en.json` (next-intl).
Spreadsheets are written with write-excel-file (`web/src/lib/excel/`).

A place's summary (`/places/<id>/summary`, for a cluster, a locality or a nucleus) shows SRP's Summary Tables 1-5 with SRP's
own figure beside ours, and downloads as SRP's Excel export for its level (`/places/<id>/summary.xlsx`). A cluster also downloads with every
place in it, one sheet per layout (`/places/<id>/cluster.xlsx`). The growth profile
(`/places/<id>/growth`) follows (#2).

## Look at the screens with made-up data

`cd web && npm install && npm run dev:made-up`, then open http://localhost:3000. This needs no cluster-notebook and no
Clerk keys: you are signed in as the made-up "Sam Placeholder", with a made-up cluster, locality and nucleus to pick
(`/places/made-up-cluster/summary`, `made-up-locality`, `made-up-nucleus`). Some made-up figures are not recorded and some of
SRP's differ from ours, to show those states.

One switch (`MADE_UP_DATA=1`, `web/src/lib/madeUpSwitch.ts`) turns on both the made-up data and the sign-in bypass, and
cluster-notebook is never called while it is on. It does nothing in a production build; CI checks the build output for
it (`npm run check-build`).

## Run locally

Needs: Node 24, and cluster-notebook running locally with made-up data, as its README describes ("Made-up data, and an
app against the local API"), on port 8000, with `CLERK_ISSUER` set to a Clerk **development** instance's issuer and
your Clerk dev user linked to a made-up person.

1. Put the dev instance's keys in `web/.env.local` (gitignored):

   ```
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
   CLERK_SECRET_KEY=sk_test_...
   CLUSTER_NOTEBOOK_URL=http://localhost:8000/
   ```
2. `cd web && npm install && npm run dev`, then open http://localhost:3000 and sign in. The home page says who
   cluster-notebook thinks you are.

Checks: `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` (which runs `npm run check-build` after
`next build`). The tests check every GraphQL document the app sends against `../cluster-notebook/schema.graphql`; set
`CLUSTER_NOTEBOOK_SCHEMA` to point elsewhere. The check is skipped when there is no checkout (as in CI), because
cluster-notebook is private.

Deployment (Vercel, domain, Clerk) is the owner's step and not set up yet. `GET /api/health` returns the deployed commit.

Setup of the commit vetting and the change rules: [CONTRIBUTING.md](CONTRIBUTING.md).
