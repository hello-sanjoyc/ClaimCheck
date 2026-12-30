# ClaimCheck

A web UI for validating hospital bills against medical records, built for medical officers at a health insurer in India. This is a **frontend-only demo**: there is no backend, database, real authentication or AI. All people, hospitals and policies are fictional.

## Setup

Requires Node 22.12 or later and [pnpm](https://pnpm.io). Use pnpm only; do not use npm or yarn.

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

No environment variables or external services are needed.

| Script | What it does |
|---|---|
| `pnpm dev` | Development server |
| `pnpm build` / `pnpm start` | Production build and server |
| `pnpm typecheck` | Generate route types and run `tsc` |
| `pnpm lint` | ESLint |
| `pnpm test` | Vitest and React Testing Library |
| `pnpm check` | Type check, lint, tests and build |

Optional mock settings, in `.env` (see `.env.example`):

- `NEXT_PUBLIC_MOCK_DELAY_MS`: fixed response delay. Empty means 300 to 800 ms.
- `NEXT_PUBLIC_MOCK_FORCE_ERRORS`: `true` makes every data request fail. In development the top bar also has a **Force errors** checkbox.

## Try it

1. Sign in as **Reviewer**.
2. **Upload claim**: attach any PDF or image, fill in the form and wait for the checks.
3. Open the claim. Use **J** / **K** to move between flags, **U** to uphold and **D** to dismiss.
4. Submit, then open the **Dashboard** to see the totals change.

Data lives in memory, so **a page reload resets it**. Move around with the sidebar to keep your changes. The sign-in survives a reload (it is kept in `sessionStorage`).

## Roles

| | Reviewer | Audit lead | Admin |
|---|:-:|:-:|:-:|
| Upload claims, decide flags, submit | Yes | Yes | No |
| Resolve appeals | No | Yes | No |
| Reports and audit log | No | Yes | Yes |
| Rules, tariffs, users and roles | No | No | Yes |

The role checks live in `src/lib/utils/permissions.ts`. The UI and the mock adapter both use them. They are a demonstration only: a real backend must enforce access itself.

## How figures are calculated

- **No automatic rejection.** Nothing is deducted until a person upholds a flag.
- **Flagged**: excess on flags that are not dismissed.
- **Proposed payable**: claimed, less upheld amounts, less amounts on hold pending a hospital query.
- Deductions are capped at the value of the bill line, even when two flags point at it.
- **Excess identified**: everything the checks found, whatever was decided later.
- **Verified savings** ("excess upheld"): upheld flags on submitted claims that were not reversed on appeal.
- A flag with confidence below 60% is labelled **Needs manual check**.
- Claims with a query raised stay open for decisions and can be submitted again.

## Structure

```
src/
  api/          Axios instance, interceptors, typed request functions, API types
  app/          App Router routes (thin page.tsx files), providers, auth, role guard
  components/   Shared UI and chart components
  features/     Screens, hooks and query key factories, per domain
  lib/
    schemas/    zod schemas, the source of truth for every entity
    mock/       Seed data, in-memory store, route handlers, Axios adapter
    utils/      Totals, formatting, permissions, CSV, session
  styles/       Tailwind entry and theme tokens
  test/         Test setup and helpers
```

Request flow: component → React Query hook → `api.*` in `src/api/endpoints.ts` → Axios → mock adapter. Each response is parsed with its zod schema, so a shape mismatch fails loudly.

## Replacing the mock adapter with a real API

1. In `src/api/client.ts`, delete the `adapter: mockAdapter` line and its import.
2. Point `baseURL` at your server, for example `process.env.NEXT_PUBLIC_API_URL ?? "/api"`.
3. In `src/api/interceptors.ts`, send the real token. Replace `api.login` with your sign-in flow (the mock accepts a role and no password).
4. Implement the endpoints listed in `paths` in `src/api/endpoints.ts`. Request and response shapes are in `src/lib/schemas/`. Return errors as `{ message, fieldErrors? }` with status 401, 403, 404 or 422.
5. Move file upload to the server. `POST /claims` currently receives file **names** only; the files never leave the browser.
6. Replace `useRunPipeline` with polling (or server events) on claim status, because a real pipeline advances on the server.
7. Remove the **Force errors** toggle from `src/components/AppShell.tsx` and delete `src/lib/mock/`. The API tests use the mock, so give them a test server such as MSW.

## Notes

- ESLint is held at 9 and jsdom at 26. Newer versions did not work with the Next.js lint plugins or with Node 22.13 respectively.
- Next.js `cacheComponents` is left off: every screen reads client-side data.
- Chart colours are slightly stepped from the brand teal and amber so that they stay distinguishable and meet 3:1 contrast. Every chart also has a table view.
