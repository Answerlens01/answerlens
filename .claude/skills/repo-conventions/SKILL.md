---
name: repo-conventions
description: Use when creating, moving, or naming files, components, hooks, API routes, or when writing any new code in this repo. Defines folder layout, naming, TypeScript, React/Next, data fetching, styling, import, backend, and code-quality rules.
---

# Repo Conventions

Stack: TypeScript (strict), Next.js + React, Tailwind, React Query, Node/Express + MongoDB.

## 1. Folder structure (planned; create only when needed)
- `src/app/` — Next.js routes, layouts, pages
- `src/components/` — shared UI components
- `src/features/<name>/` — feature-specific components, hooks, api, types
- `src/hooks/` — shared hooks
- `src/lib/` — shared utilities, API client, query client
- `src/types/` — shared types
- `src/styles/` — global CSS, design tokens
- `server/src/routes/` — Express route definitions
- `server/src/controllers/` — HTTP request/response handling
- `server/src/services/` — business logic, DB access
- `server/src/models/` — Mongo models
- `server/src/schemas/` — Zod schemas
- `server/src/middleware/` — Express middleware

## 2. Naming
- Component files: `PascalCase.tsx`. All other files: `kebab-case.ts`.
- Components/types: `PascalCase`. Variables/functions: `camelCase`.
- Hooks: `useThing`, file `use-thing.ts`.
- Constants: `SCREAMING_SNAKE_CASE`.
- Env vars: `SCREAMING_SNAKE_CASE`; client-exposed ones start with `NEXT_PUBLIC_`.
- API routes: plural kebab-case nouns, `/api/v1/user-profiles`. Verbs come from HTTP methods.

## 3. TypeScript
- `strict: true`. No `any`; use `unknown` and narrow.
- Use `type`, not `interface`.
- Explicit return types on exported functions.
- Infer types from Zod schemas (`z.infer`); do not duplicate.

## 4. React / Next
- Function components only.
- Server Components by default. Add `"use client"` only for state, effects, or browser APIs; keep it at the smallest leaf.
- One component per file. Colocate small helpers in the same file or folder.

## 5. Data fetching
- React Query for all server state. No raw `fetch`/`axios` in components or effects.
- Wrap each query/mutation in a custom hook in `features/<name>/`.
- Query keys: array, broad to specific: `["users"]`, `["users", id]`, `["users", { filters }]`. Define via a per-feature key factory.
- Invalidate by key after mutations.

## 6. Styling
- Tailwind only. No inline `style`, no CSS modules.
- Class order: layout, box model, typography, color, effects, state variants. Use the Prettier Tailwind plugin.
- Design tokens (colors, spacing, fonts) live only in the Tailwind config / `styles/`. No hardcoded hex values.

## 7. Imports
- Use the `@/` alias for `src/`. No `../../` beyond one level.
- Order: node/external, `@/` internal, relative, type imports last. Blank line between groups.

## 8. Backend
- Route → controller → service. Routes wire, controllers handle HTTP, services hold logic and DB calls.
- Response shape always `{ success: boolean, data: T | null, error: { code, message } | null }`.
- Validate every request body, query, and param with Zod in middleware.
- Central error-handling middleware; never send raw errors.

## 9. Code rules
- Small, single-purpose functions.
- No dead code, no commented-out code.
- No `console.log` in commits.
- Comments explain why, never what.

## 10. Open decisions
- Package manager
- Monorepo vs separate `client`/`server` packages
- Auth approach
- Mongo ODM (Mongoose vs native driver)
- Test framework and test file location
- Linter/formatter config
- Form library
- API versioning policy
- Git branch and commit message format

When a convention changes, update this file in the same PR.
