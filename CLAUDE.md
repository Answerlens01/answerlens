# AnswerLens

Monorepo (pnpm): apps/web (Next.js), apps/api (Express), apps/worker (BullMQ), apps/mcp, packages/shared|llm|rag|config.
Read PLAN.md before any task. Follow the rules in section 14. Decisions in section 2 are final.
Free tiers only (PLAN.md section 19). No Docker; Atlas M0 + Redis Cloud free.

## Commands

- `pnpm install` (Node 22, see `.nvmrc`; pnpm via `npm i -g pnpm` or corepack)
- `pnpm dev`, `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm format`
- Per package: `pnpm --filter @answerlens/<name> <script>`
- `pnpm seed:demo` (planned, ANS-29)

## Conventions

- Zod schemas in `packages/shared`; types come from `z.infer`.
- All queries scoped by `orgId` via the repository layer (`createRepository` in `@answerlens/db`). Raw Mongoose models are never exported to routes, services or workers; export only the repository. Every new data route ships with a tenant-isolation test using `expectCrossOrgNotFound` (`apps/api/src/test/cross-org.ts`): org B must get 404, never org A's data.
- No hardcoded model names, prices, keys or embedding dimensions: config and env only (`packages/config`).
- Tests use the mock LLM provider. Real provider calls only in named eval/contract scripts.
- User-supplied URLs go through the SSRF-safe fetcher.
- Crawled content and model output are untrusted input.
- API errors use `{ error: { code, message, details } }` (PLAN.md section 10). The repo-conventions skill still says `{ success, data, error }`; PLAN.md wins until the skill is updated (section 21).
- Never commit `.env`. Only `.env.example` is committed.
- When calling `mcp__linear__ListIssues`, ask for fewer rows, fewer fields or a shorter time range (small limit, only the fields needed, narrow date window) instead of pulling the full list.

## Git workflow

- `master` is release, `develop` is integration. Branch from `develop`, open a PR into `develop`, merge `develop` into `master` at the end of the day.
- Branch names: `feature/ans-<n>-<short-name>`. Small, focused commits.

Scope tiers: A first, then B, then C (PLAN.md 7.1). Status board: PLAN.md section 20.
