# Nuestra Historia

A private, Spanish-language family history space for one administrator and up to 14 family members.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/nuestra-historia` — public home, sign-in, protected family area, module placeholders, and administrator account management
- `lib/api-spec/openapi.yaml` — source of truth for the authentication and account-management API
- `artifacts/api-server/src/routes/auth.ts` — first-admin setup, sign-in, sign-out, and current-session routes
- `artifacts/api-server/src/routes/familyAccounts.ts` — administrator-only family account management
- `artifacts/api-server/src/middlewares/familyAuth.ts` — password hashing, sessions, rate limiting, and server-side role checks
- `lib/db/src/schema/family.ts` — family accounts, sessions, and login-attempt records

## Architecture decisions

- Use individual username/password accounts; do not require email addresses or public registration.
- Create the only administrator through a one-time, owner-controlled setup token. Family account management cannot grant or change roles.
- Enforce one administrator and a maximum of 14 member accounts; keep password hashes and sessions server-side.
- Do not seed or invent family members, stories, photos, dates, or credentials.

## Product

The public home leads to a private family dashboard. Stories, photos, important dates, and the family tree are currently marked as future modules. The administrator can create, edit, pause, and remove up to 14 member accounts.

## User preferences

- Keep all user-facing text in Spanish.
- Preserve the staged scope: build the foundation first and leave content modules clearly marked for later work.
- Never invent or prepopulate real family content or credentials.

## Gotchas

- Before first use, the owner must add a random `ADMIN_SETUP_TOKEN` of at least 32 characters as a Replit Secret, restart the API server, then create the administrator once at `/configurar`.
- Keep the one-time setup token out of frontend build variables and source control.
- `SESSION_SECRET` and the configured database are required for server authentication.
- Push schema changes to the development database with `pnpm --filter @workspace/db run push`; managed production schema changes are applied through Replit Publish.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
