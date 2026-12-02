# MoveOn (formerly Namaku Chalikkam)

A mobile-first civic platform for discovering, reporting, verifying, and improving accessibility in Indian public spaces.
Tagline: **Build for Inclusion.**

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/accessible-india-360 run dev` — run the web app through its managed workflow
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Auth and uploads use Replit-managed Clerk and App Storage environment variables.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/accessible-india-360` — React/Vite web app
- `artifacts/api-server/src/routes/accessibility.ts` — domain API
- `lib/api-spec/openapi.yaml` — API contract
- `lib/db/src/schema` — Drizzle schema
- `artifacts/accessible-india-360/src/index.css` — design tokens and global styles

## Architecture decisions

- Accessibility is represented by disability-specific scores, never only one binary label.
- Community and AI outputs are clearly separated from formal legal certification.
- The map uses Leaflet with OpenStreetMap tiles and needs no external map key.
- Demo records are explicitly labelled and use the imaginary city of Navanagar.

## Product

Users can explore mapped places, compare mobility/visual/hearing/cognitive/communication scores, inspect evidence, submit reports with images, verify reports, view civic metrics, and search audit-grounded guidance.

## User preferences

- Design around the lived experience and agency of persons with disabilities.
- Do not rely on colour alone for status.
- Never present AI output as official accessibility certification.

## Gotchas

- Change `lib/api-spec/openapi.yaml` first, then run codegen before changing API consumers.
- Keep Clerk proxy middleware before JSON body parsing.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
