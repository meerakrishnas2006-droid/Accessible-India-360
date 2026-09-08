# Accessible India 360

Accessible India 360 is a mobile-first civic accessibility platform for India. It helps people discover accessible public places, document barriers, contribute lived experience, verify changing conditions, and turn reports into practical recommendations.

## Working MVP

- Public landing experience with live civic metrics
- Searchable coordinate-based accessibility map
- Twenty clearly labelled demo places in the imaginary city of Navanagar
- Disability-specific mobility, visual, hearing, cognitive, and communication scores
- Rich place profiles with evidence, observations, recommendations, and freshness dates
- Multi-step barrier report flow with persistent report IDs and App Storage photo uploads
- Community verification with confidence updates
- Civic dashboard and recent activity
- Audit-grounded accessibility knowledge base
- Branded Clerk sign-in and sign-up

Community reports and AI-assisted text are never presented as legal certification. Where professional judgement or measurement is needed, the interface says so explicitly.

## Architecture

This repository is a pnpm workspace:

- `artifacts/accessible-india-360` — React, TypeScript, Vite, Tailwind CSS, shadcn-based components, Wouter, React Query, Clerk
- `artifacts/api-server` — Express 5 API with Zod validation, Clerk middleware, and object-storage routes
- `lib/api-spec` — OpenAPI contract
- `lib/api-client-react` — generated React Query client
- `lib/api-zod` — generated server validators
- `lib/db` — PostgreSQL schema through Drizzle ORM

## Database and seed data

The database stores places, reports, verification state, accessibility evidence, score components, and knowledge articles. Schema changes are defined in `lib/db/src/schema` and applied in development with:

```bash
pnpm --filter @workspace/db run push
```

The current development database is seeded with 20 imaginary places, six community reports, and six knowledge articles. Every seeded record is marked as demo data.

## Authentication

Clerk is provisioned and managed by Replit. The app includes themed `/sign-in` and `/sign-up` routes. Development and production user stores are intentionally separate.

## Photo uploads

Uploads use Replit App Storage. The browser requests a presigned URL from the API and then uploads the image directly to storage. PostgreSQL stores only the returned object path.

## Accessibility scoring

Scores are intentionally multidimensional. A place may work well for one person and still present a serious barrier to another. Place pages explain the evidence behind the scores and include when the information was last verified.

## AI integration

The current MVP returns a safe AI-assisted assessment label and recommendation. The API contract keeps this output separate from human/community verification. Future providers can be added behind a dedicated service without changing user-facing language.

## Map integration

The MVP uses a responsive coordinate-based map canvas that plots real latitude/longitude-style demo data without requiring a commercial map key. It can later be replaced by an OpenStreetMap-compatible renderer while preserving the place API.

## Run on Replit

Use the managed workflows:

- `artifacts/api-server: API Server`
- `artifacts/accessible-india-360: web`

Useful checks:

```bash
pnpm --filter @workspace/api-spec run codegen
pnpm run typecheck
```

Environment variable names are documented in `artifacts/accessible-india-360/.env.example`. Replit supplies the real values; never commit credentials.

## Roadmap

Next phases include the structured auditor workflow, institution response and evidence, government intervention management, multilingual content, OpenStreetMap routing, and personalised accessible journey planning.