# AnswerLens: AI Visibility (GEO/AEO) Platform with RAG Fix Engine

> Formerly the working name "Citeable". The rename is cosmetic; nothing else changed. Check domain and trademark before public launch.
> This file is the single source of truth for the project. Read it fully before writing code. Contributors and Claude Code both start here.
> Version: v4 (v3 plan + AnswerLens rename + free-tier-only constraint + 15-day delivery schedule + project status).

## 0. How to use this file (read first)

- Work one phase at a time, starting with Phase 0. Before each phase, propose a short task list and wait for confirmation.
- Section 2 lists decisions that are already made. Do not reopen them. If something is genuinely ambiguous and not covered, ask.
- If this plan conflicts with reality (an API changed, a library is deprecated, a free tier disappeared, a requirement is impossible), do not silently deviate. Stop, explain, propose a specific edit to PLAN.md, and continue after approval. Record accepted changes in section 18.
- Scope is deliberately large for one developer. Nothing is removed from scope. Section 7.1 defines build order (what is built first, and what lands last if time runs short).
- Section 19 describes the free-tier-only constraint and overrides any paid service named elsewhere in this file.
- Section 20 is the live status board. Update it at the end of every work session.

## 1. What we are building

People increasingly ask ChatGPT, Gemini, Perplexity and Claude instead of using Google. If an AI answer names your competitor and not you, you lose a customer without ever seeing it in analytics. AnswerLens shows brands where they stand in those answers and helps them fix it.

A SaaS platform that:
1. **Tracks** how brands appear in AI answers by running a brand's prompt set on a schedule against the providers' official APIs.
2. **Measures** mention rate, share of voice vs competitors, position, sentiment, and which sources the AIs cite.
3. **Fixes** gaps: a RAG engine over the brand's own website generates grounded content briefs, FAQ additions and JSON-LD schema, each citing the brand's real pages, with human review.

**First customers:** small digital agencies managing 5 to 30 clients (e-commerce and SaaS). Needs: multi-client dashboards, white-label reports.

**Why this project exists (owner's goal):** a learning project and portfolio piece. The owner wants hands-on depth in RAG systems, LLM integration, evals, agents, MCP, queues, multi-tenant SaaS and production concerns, and a real resume-ready product. Real revenue is secondary, so every service must run on a free tier (section 19).

**Quality bar:** model-agnostic, structured outputs, tool-calling agent, MCP server, evals, observability, cost controls, prompt-injection defense, human-in-the-loop.

### 1.1 Known limits of the product
State these in the UI and in reports. They protect credibility.
- **API answers are not identical to what consumers see in the chat apps.** Models behave differently with and without web search, system prompts, personalization and location. Enable each provider's search/grounding tool where available and record whether it was on. Never claim to measure "exactly what users see".
- **Answers are non-deterministic.** Sample several times and report rates with a sample size, never single answers.
- **Official APIs only.** Scraping consumer chat UIs violates provider terms. Do not build it.
- **Recommendations are hypotheses.** Whether schema/FAQ/content changes raise AI visibility is not guaranteed. Phrase output as "suggested" and measure before/after.

### 1.2 Metric definitions
Define once in `packages/shared`, use everywhere. All are computed per brand, per provider, per day.
- **Mention rate** = samples where the brand is mentioned / total valid samples.
- **Share of voice** = brand mentions / (brand mentions + all tracked competitor mentions).
- **Average position** = mean rank of the brand among entities named in the answer, over samples where it is mentioned.
- **Citation rate** = samples where a brand-owned domain appears in the citations / total samples.
- **Sentiment score** = mean judged sentiment (-1 to 1) over mentioned samples.
- Always store numerator and denominator so the UI can show confidence ("12 of 15 samples").
- **Branded vs non-branded prompts:** a prompt that names the brand ("Is Acme any good?") is branded and always "mentions" the brand. Every prompt has an `isBranded` flag. Headline visibility metrics (mention rate, share of voice) use non-branded prompts only. Branded prompts are reported separately (sentiment, accuracy of what AIs say about the brand).
- **Brand disambiguation:** brands can share names with common words or other companies. Brands carry `aliases` and `excludeTerms`, and the deterministic matcher uses word boundaries and context hints. Ambiguous matches go to the LLM judge.

## 2. Decisions already made

| Topic | Decision |
|---|---|
| Product name | **AnswerLens** (rename of "Citeable"; cosmetic only). |
| Cost constraint | **Free tiers only. No paid service anywhere** (section 19). |
| Scope | **Nothing is trimmed.** The full plan is delivered in a 15-day schedule (section 7.2). Order follows the tiers. |
| Provider keys | Platform-owned keys for the MVP, strict request/budget caps. Bring-your-own-key is a later option, not built now. |
| Providers | The adapter interface is implemented for all four (OpenAI, Anthropic, Gemini, Perplexity). Providers actually run in v1 are the free ones (section 19). The paid adapters are built from official docs and verified by contract tests and the mock provider, ready for when a key exists. |
| LLM libraries | Thin adapters over official SDKs or plain HTTP. No LangChain or LlamaIndex. The agent is a simple tool-calling loop we own. |
| Embeddings | Model and dimension come from config. Vector index dimension must match. Changing the model means re-embedding. |
| Password hashing | argon2id. |
| Extraction | Deterministic matching first, LLM judge only for position, sentiment and ambiguous matches. |
| Pricing metric | Tracked prompts per month plus number of brands/clients. Limits exist as config from Phase 1; Stripe (test mode) only attaches money to them. |
| Multi-tenancy | Every collection carries `orgId`. All data access goes through a repository layer that requires it. |
| Tests | Mock LLM provider for everything except named eval/contract scripts. |
| Raw HTML | Never rendered from model output or crawled content. |
| Local infra | No Docker (not installed on the owner's machine). Use Atlas M0 and a hosted free Redis (section 19). |

## 3. Tech stack

| Layer | Choice |
|---|---|
| Runtime | Node.js current LTS, pinned in `.nvmrc` and `engines` |
| Monorepo | pnpm workspaces |
| Web | Next.js (App Router), TypeScript, Tailwind, React Query, Recharts, Zod |
| API | Node.js, Express, TypeScript, Zod validation |
| Worker | Node.js + BullMQ (separate long-running process; cannot run on Vercel) |
| DB | MongoDB Atlas **M0 free** (Mongoose), Atlas Vector Search + Atlas Search (hybrid) |
| Queue/cache | **Redis Cloud free** (fixed-size database). Avoid Upstash: its request-based quota is eaten by BullMQ polling. |
| Auth | Email/password, argon2id, JWT access + rotating refresh tokens in httpOnly cookies (Google OAuth later) |
| Email | Console/file transport in dev; Resend free tier or Gmail SMTP when a real email must be sent |
| Billing | Stripe (**test mode only**) |
| LLM | Provider adapters: OpenAI, Anthropic, Google Gemini, Perplexity (plus Groq/OpenRouter for free tracking, see section 19) |
| PDF | Headless Chromium (Playwright) in the worker for white-label reports |
| Observability | Langfuse Cloud Hobby (LLM traces, cost, latency), pino logs, Sentry free, bull-board for queues |
| Testing | Vitest (unit), Supertest (API), Playwright (few e2e), mocked LLM provider |
| Deploy | Web on Vercel Hobby; API + worker on a free host (section 19); Atlas M0; Redis Cloud free |

Rules:
- Never hardcode model names, prices or embedding dimensions. Use config.
- Check each provider's current docs before implementing an adapter.
- The stack above is pre-approved. "Ask before adding a dependency" applies to anything not listed.

## 4. Repo structure

```
answerlens/
  apps/
    web/          # Next.js frontend
    api/          # Express REST API + public API
    worker/       # BullMQ workers (tracking, extraction, crawl, RAG, reports, alerts)
    mcp/          # MCP server (read-only tools over the public API)
  packages/
    shared/       # Zod schemas, types, constants, metric definitions
    llm/          # Provider adapters, cost tracking, structured output helpers, mock provider
    rag/          # Chunking, embedding, hybrid retrieval, generation, verifier
    config/       # Zod-validated env/config loader used by every app
    db/           # Mongo connection, Redis connection, BullMQ queue factory (shared by api and worker)
  scripts/        # seed:demo, eval, contract tests
  .claude/skills/repo-conventions/SKILL.md   # coding conventions (see section 21)
  PLAN.md
  CLAUDE.md
  .env.example
  .nvmrc
```

`docker-compose.yml` is optional and not part of the default setup (no Docker). Add it later only if someone wants fully local infra.

## 5. Architecture overview

```
Next.js web  --REST-->  Express API  --enqueue-->  Redis/BullMQ  -->  Worker
                           |                                            |
                           +------------- MongoDB Atlas <---------------+
                                   (data + vector + text search)
Worker --> LLM providers (tracking, judging, generation)
Worker --> Crawler --> chunk --> embed --> Atlas Vector Search
MCP server --> public API (API key, read-only)
```

Integration rules:
- Frontend only talks to the API. Never to LLM providers or the DB.
- The API never runs long jobs. It validates, writes, enqueues, returns a job id.
- Workers do all LLM calls, crawling and embeddings. Progress is stored in the DB; the frontend polls via React Query, or uses SSE connected directly to the API host for run progress.
- Shared Zod schemas in `packages/shared` define every request/response; API and web both import them.
- One worker process hosts several queues (tracking, extraction, crawl, rag, reports, alerts), with per-provider concurrency and rate limits.
- **Cookies across hosts:** web (Vercel) and API (separate host) are on different hosts. Serve both under one parent domain with `SameSite=Lax` cookies, or proxy API calls through Next.js rewrites (the free-tier-friendly option). Add CSRF protection for cookie-authenticated state-changing requests and a strict CORS allowlist.
- Next.js route protection only checks cookie presence for redirects. The API is the real authority on every request.

## 6. Data model (MongoDB collections)

**Tenancy rule:** every collection below carries a denormalized `orgId` (except global lookups), and all access goes through a repository layer that requires it.

- `users`: email (unique), passwordHash, orgId, role (owner/admin/member/viewer), emailVerifiedAt
- `organizations`: name, plan, stripeCustomerId, limits, branding (logo, colors), timezone
- `invitations`: orgId, email, role, tokenHash, expiresAt
- `refresh_tokens`: userId, tokenHash, family, expiresAt, revokedAt (rotation + reuse detection)
- `api_keys`: orgId, name, keyHash, scopes (read/write), lastUsedAt
- `brands`: orgId, name, domain, aliases[], excludeTerms[], description, industry, country, language
- `competitors`: orgId, brandId, name, domain, aliases[]
- `prompts`: orgId, brandId, text, category, intent, isBranded, active, source (manual/ai-suggested), version
- `runs`: orgId, promptId, promptVersion, brandId, provider, model, searchEnabled, sampleIndex, scheduledFor, status (queued/running/done/failed), error, rawResponse, citations[], inputTokens, outputTokens, costUsd, latencyMs, createdAt
- `extractions`: orgId, runId, brandMentioned, position, sentiment, competitorsMentioned[], citedUrls[], method (deterministic/llm), judgeModel, extractorVersion, confidence
- `metrics_daily`: orgId, brandId, date, provider, mentionRate, shareOfVoice, avgPosition, sentimentScore, sampleCount (+ numerators)
- `sources`: orgId, brandId, domain, url, citationCount, lastSeen
- `crawl_jobs`: orgId, brandId, status, pagesFound, pagesDone, error
- `pages`: orgId, brandId, url, title, contentHash, fetchedAt
- `chunks`: orgId, pageId, brandId, text, headingPath, embedding[], embeddingModel, embeddingDim, metadata
- `gaps`: orgId, brandId, promptId, reason, competitorsWinning[], citedSources[], status
- `recommendations`: orgId, gapId, type (content_brief/faq/schema), content, evidenceChunkIds[], verifierResult, status (draft/approved/rejected/published), reviewerId
- `alert_rules` and `alerts`: thresholds, channel (email/Slack), lastFiredAt
- `reports`: orgId, brandId, period, status, fileUrl
- `webhooks`: orgId, url, secret, events[]
- `eval_sets` and `eval_results`: labeled cases, scores per run, prompt/model version
- `usage`: orgId, month, tokens, costUsd, requests, reservedUsd, reservedRequests, promptRuns (atomic `$inc`)
- `audit_logs`: who did what, for approvals and agent actions

Indexes:
- Compound `(orgId, brandId, createdAt)` on high-volume collections.
- Unique `(orgId, domain)` on brands; unique `(brandId, domain)` on competitors.
- Unique run key `(promptId, provider, model, sampleIndex, scheduledFor)` so retries cannot double-count.
- Unique `(brandId, date, provider)` on `metrics_daily`.
- Atlas vector index on `chunks.embedding` with `brandId` declared as a filter field. (M0 allows only a few search indexes; plan index count accordingly.)
- TTL or archival on `runs.rawResponse` (configurable retention) so storage does not grow without bound. M0 has about 512 MB, so retention matters from day one.

## 7. Features by phase

### 7.1 Scope tiers (build order)
Nothing is cut. The tiers define order, and what lands last if time runs short.
- **Tier A (core, resume-ready):** Phase 0, Phase 1, and the Phase 2 core (crawler, RAG, verifier, review workflow), plus the eval harness.
- **Tier B (high AI-industry signal, built next):** evals dashboard, MCP server, audit agent, Langfuse tracing, Stripe test billing.
- **Tier C (built last):** alerts, white-label PDF reports, viewer portal role, public API + webhooks, `llms.txt` generator, headless rendering for JS-heavy sites.

### 7.2 Delivery schedule: 15 days
The original plan spans about 18 weeks. It is compressed into 15 working days. Tests are written alongside each module, not at the end.

| Days | Work |
|---|---|
| 1 | Phase 0: foundation |
| 2-3 | Auth, orgs, roles, invitations, brands, competitors, prompts |
| 4-6 | Provider adapters, runs, extractor, eval harness, daily metrics, budget caps |
| 7-8 | Dashboard, run explorer, demo seed data |
| 9-11 | Crawler (SSRF-safe), chunking, embeddings, hybrid retrieval, gaps, recommendations, verifier, review workflow |
| 12-13 | Tier B: evals dashboard, audit agent, MCP server, Langfuse, Stripe test billing |
| 14 | Tier C: alerts, PDF reports, viewer role, public API + webhooks, `llms.txt` |
| 15 | Deploy, landing page, README with diagram, demo video, published eval numbers |

Slippage is reported as soon as it is visible. If a day overruns, Tier C items are the ones that move last.

### Phase 0: Foundation
- Monorepo, lint, TS strict, CI (lint, typecheck, test), `.env.example`, `.nvmrc`
- `packages/config`: Zod-validated env loader; apps refuse to boot on bad config
- Atlas M0 and Redis Cloud connection setup (no Docker)
- Express skeleton: one error format, request validation, rate limiting, pino logging, request ids, graceful shutdown
- Mongo connection, BullMQ setup, health and readiness endpoints
- Mock LLM provider and fixtures so tests never spend real tokens
- Tenancy repository layer and a test helper proving cross-org access fails
- Next.js shell with auth layout

### Phase 1: Tracker MVP
- Signup/login/logout, refresh rotation, email verification, password reset, organizations, roles, team invitations
- Brand + competitor setup (aliases, excludeTerms, country/language)
- Prompt library: manual add, CSV import, AI-suggested prompts from the brand description (suggest both branded and non-branded; flag each)
- LLM provider adapter interface, free providers shipped first, search/grounding on where supported, per-call token and request tracking, per-provider rate-limit and concurrency control
- Scheduled runs (daily/weekly, org timezone), 3-5 samples per prompt per provider, idempotent via the unique run key
- **Two-step extractor:** deterministic matching first (brand/competitor names, aliases, domains in citations); LLM judge only for position, sentiment and ambiguous matches, returning strict JSON via structured output validated with Zod
- **Eval harness:** hand-labeled set (target 100+ cases) measuring extractor precision/recall from the start
- Daily metrics aggregation job (idempotent recompute)
- Dashboard: mention rate, share of voice, trend line, per-model breakdown, sample sizes shown
- Run explorer: raw answers (plain text or sanitized markdown, never raw HTML) and extracted fields
- Per-plan limits and budget caps: reserve estimated cost and requests atomically (conditional `findOneAndUpdate` with `$inc` on `usage`) before each call, reconcile after, hard stop when exceeded. A plain "check then call" is racy with concurrent workers. Because free tiers are request-capped, the cap covers requests per minute/day as well as dollars.
- Cost model doc: calls/day = prompts x providers x samples x frequency. Show estimated monthly usage when a user adds prompts.
- `pnpm seed:demo`: generates realistic demo data (brands, runs, metrics, gaps) with no LLM spend, for development, screenshots and the demo video

### Phase 2: Fix engine
- Source analysis: top cited domains and pages, which competitor pages get cited
- Site crawler: respects robots.txt, rate-limited, identifies itself with a user agent, dedupes by `contentHash`, incremental recrawl. **SSRF protection is mandatory:** resolve DNS and block private, loopback, link-local and cloud-metadata IPs, allow only http/https, cap response size, redirects and time (and re-check IPs after redirects)
- Clean text extraction, heading-aware chunking, embeddings (model and dimension from config)
- Hybrid retrieval (vector + keyword, reciprocal rank fusion)
- Gap detection: prompts where the brand is absent but competitors appear, with a minimum-samples threshold so one unlucky sample is not a gap
- Recommendation generation: content brief, FAQ block, JSON-LD schema. Every item cites evidence chunks. JSON-LD is syntax-validated and checked against schema.org types
- Review workflow: approve/reject/edit recommendations, audit log
- (Tier C) Email/Slack alerts on visibility drops: configurable rules, de-duplicated, cooldown
- (Tier C) White-label PDF reports
- (Tier C) Read-only `viewer` role scoped to specific brands for agency clients

### Phase 3: Differentiators
- **Evals dashboard:** extend the Phase 1 harness to recommendation quality; run evals on every prompt/model change; show scores in the UI. Use a judge model different from the model being judged where possible.
- **Audit agent:** tool-calling agent that fetches a page (same SSRF-safe fetcher), validates schema, compares against cited competitor pages, proposes a prioritized fix plan. Read-only tools; any write requires human approval. Hard caps on steps, tokens and time per run.
- **MCP server (`apps/mcp`):** read-only MCP tools for brand visibility data and recommendations, authenticated with scoped API keys
- **Langfuse** traces on all LLM calls, cost-per-org view
- **Stripe billing (test mode):** free tier + paid tiers, usage metering, webhook idempotency
- (Tier C) Public API + signed webhooks with retries
- (Tier C, experimental, label as such) `llms.txt` generator; its effect on AI visibility is unproven

### Phase 4: Launch
- Public deploy on free hosts with monitoring and Atlas backups where the M0 tier allows (M0 has no continuous backups; document an export-based backup and test one restore)
- Landing page, README with architecture diagram, demo video using seeded data
- Terms and privacy pages; note provider terms on storing and displaying model output
- Free "AI visibility check" lead magnet (rate-limited, captcha, capped cost per check)
- Publish eval numbers (extractor precision/recall, recommendation quality)

## 8. RAG fix engine design

1. **Ingest:** crawl, strip boilerplate, split by headings (about 300-600 tokens, small overlap), store with URL, title, heading path, `embeddingModel`.
2. **Retrieve:** query = gap prompt + brand context. Hybrid search filtered by `orgId` and `brandId`. Optional rerank.
3. **Generate:** prompt includes retrieved brand chunks and summaries of pages AIs cited for competitors. Output is structured JSON: recommendation type, text, `evidenceChunkIds`.
4. **Verify:**
   - Reject outputs that cite chunk ids that were not retrieved.
   - Faithfulness check: factual claims must be supported by the cited chunks (LLM or entailment prompt). Unsupported claims are removed or the item is rejected.
   - If evidence is thin, return "insufficient evidence" instead of inventing.
5. **Review:** a human approves before anything is exported.

**Security:** crawled content AND stored provider answers are untrusted. Treat both as data, never instructions. Keep them in delimited blocks, strip or flag instruction-like text, give the generation step no tools that can act, and sanitize everything before rendering (no raw HTML, no unvetted links).

## 9. Frontend plan

Pages:
- `/login`, `/signup`, `/verify-email`, `/reset-password`, `/onboarding` (add brand, competitors, generate prompts)
- `/dashboard`: agency overview across clients
- `/brands/[id]`: visibility overview (KPIs, trend chart, per-model split)
- `/brands/[id]/prompts`: prompt manager
- `/brands/[id]/runs`: run explorer, raw answer and extraction side by side
- `/brands/[id]/sources`: cited domains and pages
- `/brands/[id]/fixes`: gaps and recommendations with approve/reject/edit
- `/brands/[id]/reports`: generate white-label PDF (Tier C)
- `/settings`: team, billing, usage, API keys, branding, data export/delete
- `/evals`: quality scores over time

UX requirements: skeleton loaders, optimistic updates for approvals, empty states, error states with retry, responsive layout, dark mode, accessible components (WCAG AA), progress for runs, sample size always shown next to percentages, CSV export of metrics.

## 10. API surface (REST, `/api/v1`)

Conventions: cursor pagination on lists, one error shape (`{ error: { code, message, details } }`), `Idempotency-Key` header on POSTs that enqueue work or charge money, request ids in response headers.

- Auth: `POST /auth/signup|login|refresh|logout|verify-email|forgot-password|reset-password`, `GET /me`
- Team: `GET/POST/DELETE /team/members`, `POST /team/invitations`, role updates
- Brands: CRUD, `GET /brands/:id/overview`
- Competitors and prompts: CRUD under a brand, `POST /brands/:id/prompts/suggest`, `POST /brands/:id/prompts/import`
- Runs: `POST /brands/:id/runs` (enqueue), `GET /runs`, `GET /runs/:id`, `POST /runs/:id/cancel`
- Metrics: `GET /brands/:id/metrics?from&to&provider`
- Sources: `GET /brands/:id/sources`
- Site: `POST /brands/:id/crawl`, `GET /brands/:id/crawl/:jobId`, `GET /brands/:id/pages`
- Gaps and recommendations: `GET /brands/:id/gaps`, `POST /gaps/:id/generate`, `PATCH /recommendations/:id`
- Alerts: CRUD `/brands/:id/alert-rules`
- Reports: `POST /brands/:id/reports`, `GET /reports/:id`
- API keys and webhooks: CRUD
- Usage: `GET /usage`
- Org data: `POST /org/export`, `DELETE /org` (cascades to chunks/vectors, traces, files)
- Billing: `POST /billing/checkout`, `POST /billing/webhook` (signature verified, idempotent)
- Evals: `POST /evals/run`, `GET /evals/results`
- Ops: `GET /health`, `GET /ready`

All inputs validated with shared Zod schemas. All data queries scoped by `orgId`.

## 11. Non-functional requirements

- Tenant isolation tests on every data route (org A user gets 404, never org B's data)
- Idempotent jobs with retries, exponential backoff, dead-letter handling and an alert on DLQ growth
- Per-org and per-plan cost and request caps reserved atomically before every LLM call
- Response caching for identical prompt + model + search setting + day (also protects free-tier quotas)
- Provider outage handling: circuit breaker per provider; a failed provider does not fail the whole run set; runs are marked failed, never silently skipped. Free-tier rate-limit responses (HTTP 429) are handled as retryable, not as failures.
- Secrets only in env, validated at boot; never log keys or full user content at info level
- Passwords hashed, tokens stored hashed, login and signup rate-limited, security headers (helmet)
- Backups: export-based backup plus Atlas features available on the free tier; restore tested once before launch
- Data retention policy for raw answers and crawled pages; export and delete per org including vectors and traces
- Performance: dashboard trend queries use `metrics_daily`, never raw runs

## 12. Definition of done per phase

- **Phase 0:** `pnpm dev` starts web, api and worker locally against Atlas M0 and Redis Cloud; CI green; cross-tenant test helper exists.
- **Phase 1:** a user can sign up, add a brand with 10 prompts, run across 2 providers, and see mention rate and share of voice trends with sample sizes. Extractor precision/recall are measured on the labeled set and meet an agreed target (set after the first run, e.g. 90%+). Budget/request cap provably stops spend. Demo seed works. Tests pass.
- **Phase 2:** for a real website, the system finds gaps and produces cited recommendations a human can approve. Hallucinated citations and unsupported claims are rejected by the verifier. Crawler passes SSRF tests.
- **Phase 3:** evals dashboard live, audit agent works with approval gates and caps, MCP server connects from an external client, Stripe test billing works.
- **Phase 4:** publicly deployed with monitoring and backups, landing page and demo video live, eval numbers published.

## 13. Risks and open decisions

| Risk / decision | Mitigation / owner decision |
|---|---|
| API results differ from consumer chat answers | Document limits (1.1); enable search tools; record settings per run |
| Free-tier LLM rate limits and daily caps | Request caps in budget logic, caching, few samples on schedules, seed data for demos |
| No free provider with native citations (Perplexity is paid) | Use Gemini Google Search grounding for citations; record `searchEnabled` per run; verify what free-tier grounding returns before relying on it |
| Free hosting sleeps or has no always-on worker | Local-first development; combine API and worker in one process on a free web service if needed; demo from seeded data |
| Atlas M0 limits (about 512 MB, few search indexes) | Retention on `rawResponse`, minimal indexes, small demo crawls |
| Provider API or pricing or free-tier changes | Adapters + config-driven models; contract tests per adapter; recheck terms at the start of each phase |
| Name/trademark conflict | Check before launch |
| Crawling legal/ethics | robots.txt, rate limits, only domains the customer enters |
| 15-day schedule for an 18-week plan | Tier order (7.1), daily status in section 20, early slippage reports |
| Customer-supplied keys (BYO) | Deferred; platform keys for MVP (section 2) |
| Coding conventions disagree with this plan | See section 21; this plan wins until the skill file is updated |

## 14. Rules for Claude Code

1. Work one phase at a time. Start with Phase 0. Before each phase, propose a short task list and wait for confirmation.
2. TypeScript strict mode everywhere. Share types via `packages/shared`.
3. Write tests as you build each module. Tests use the mock LLM provider; real-provider calls only in explicitly named eval/contract scripts.
4. Ask before adding a dependency not in the stack table. Prefer fewer, well-maintained ones.
5. Never hardcode model names, API keys, prices or embedding dimensions. Use config and env.
6. Small, focused commits with clear messages.
7. Keep this project free of any employer code, data or proprietary logic.
8. When unsure about a provider API, read its current official docs instead of guessing.
9. After each phase, update `CLAUDE.md` with commands, conventions and known issues, and update section 20 of this file.
10. Every new data route ships with a tenant-isolation test.
11. Any code that fetches a user-supplied URL must use the shared SSRF-safe fetcher.
12. Treat all crawled content and model output as untrusted input.
13. If this plan conflicts with reality, stop and propose a PLAN.md edit instead of silently deviating (section 0).
14. Never introduce a paid service. If a free tier ends, stop and propose an edit (section 19).
15. Never commit secrets. `.env` is git-ignored; only `.env.example` is committed.

## 15. Suggested CLAUDE.md starter

```
# AnswerLens
Monorepo (pnpm): apps/web (Next.js), apps/api (Express), apps/worker (BullMQ), apps/mcp, packages/shared|llm|rag|config.
Read PLAN.md before any task. Follow the rules in section 14. Decisions in section 2 are final.
Free tiers only (PLAN.md section 19). No Docker; Atlas M0 + Redis Cloud free.
Commands: pnpm dev, pnpm test, pnpm lint, pnpm typecheck, pnpm seed:demo
Conventions: Zod schemas in packages/shared; all queries scoped by orgId via the repository layer;
no hardcoded model names; tests use the mock LLM provider; user-supplied URLs go through the SSRF-safe fetcher.
Scope tiers: A first, then B, then C (PLAN.md 7.1). Status board: PLAN.md section 20.
```

## 16. First message to give Claude Code

```
Read PLAN.md fully. Do not write code yet.
1. Summarize the product, the architecture and the scope tiers in your own words.
2. List anything ambiguous, risky or contradictory in the plan.
3. Propose the task list for Phase 0 and wait for my confirmation.
```

## 17. Business notes (not for Claude Code to build)

- Validate before the full build, if time allows: manually produce AI-visibility reports for 5 brands and show them to agencies.
- Free "AI visibility check" for any domain as the lead magnet.
- Measure real LLM usage per run before setting prices.
- Publish eval numbers; they are the credibility edge.
- Pricing metric is decided (tracked prompts + brands); set actual numbers after usage is measured.

## 18. Revision history

- v1: original plan.
- v2: Claude Code refinement added tenancy on all collections, auth/refresh/invitation collections, SSRF protection, atomic budget reservation, two-step extractor, eval harness moved to Phase 1, MCP app, config package, mock provider, metric definitions, known-limits section, cross-host cookie guidance, backups and retention.
- v3: merged v1 and v2; resolved open decisions (platform keys, providers, no LangChain, argon2id, pricing metric); added scope tiers, branded vs non-branded prompts, brand disambiguation, demo seed data, Phase 4 launch, deviation protocol and the first message for Claude Code.
- v4 (this file):
  - Renamed Citeable to AnswerLens (cosmetic only).
  - Added the free-tier-only constraint (section 19) and replaced Docker, Railway/Render workers and paid LLM providers with free alternatives.
  - Changed "scope tiers decide what gets cut" to "nothing is cut; tiers decide build order", and added the 15-day schedule (7.2).
  - Budget caps now cover request counts as well as dollars, because free tiers are request-limited.
  - Added the status board (section 20) and conventions note (section 21).
  - Pending verification, to be done at the start of Phase 0: current free-tier terms for Gemini, Groq, Atlas M0 and Redis Cloud. First pass recorded in section 19.1 (2026-12-21); items marked unconfirmed remain open.
  - Added `packages/db` (Mongo connection, Redis connection, BullMQ queue factory, placeholder job model) because the API and the worker both need them and ANS-7 asks for a shared helper. Section 4 updated. Needs owner confirmation.

## 19. Free-tier-only policy

**Rule:** no paid service at any point. The project is a learning and portfolio build. If a free tier changes or disappears, stop and propose a PLAN.md edit (rule 13 and 14).

Terms change often. Verify each item against the provider's current page before depending on it.

| Need | Free option | Notes |
|---|---|---|
| Database | MongoDB Atlas **M0** | About 512 MB. Supports Atlas Vector Search and Atlas Search with a small index limit. No continuous backups: use exports. |
| Queue | **Redis Cloud** free database | Fixed size. Not Upstash (BullMQ polling burns request quotas). |
| Tracking provider (search + citations) | **Google Gemini API** free tier with Google Search grounding | Rate-limited and daily-capped. Verify grounding availability and the citation format on the free tier. |
| Tracking provider (second) | **Groq** or **OpenRouter** free models | Likely no native web search; record `searchEnabled=false`. |
| LLM judge / RAG generation | Gemini Flash or a Groq model from config | Prefer a different model family from the one being judged. |
| Embeddings | Gemini embeddings (free), dimension from config | |
| Paid-provider adapters | OpenAI, Anthropic, Perplexity adapters are built from official docs and verified with the mock provider and contract scripts | They run for real only if the owner later adds a key. |
| Web hosting | Vercel Hobby | |
| API + worker hosting | A free web-service host (e.g. Render free; it sleeps when idle) | Always-on background workers are usually not free. Local-first, then deploy API and worker together as one process if needed. |
| LLM traces | Langfuse Cloud Hobby | |
| Errors | Sentry free | |
| Billing | Stripe test mode | No real money, ever. |
| Email | Console/file transport in dev; Resend free (about 100/day) or Gmail SMTP for real sends | Needed for verification, password reset, invitations, alerts. |
| PDF | Playwright (local Chromium) | |
| Package manager | pnpm via `corepack enable` or `npm i -g pnpm` | Node already includes npm. |
| Local infra | No Docker. Atlas M0 + Redis Cloud used for dev as well | |

### 19.1 Terms verified on 2026-12-21 (ANS-5)

Checked against web sources, not against live dashboards. Items marked *unconfirmed* must be re-checked on the provider's own page before they are relied on.

| Item | What was found | Effect on the plan |
|---|---|---|
| Atlas M0 search indexes | Free clusters allow **3 indexes in total, counting Atlas Search and Vector Search indexes together**. | One vector index on `chunks.embedding` and one text index leaves one spare. Plan index count now. |
| Atlas M0 storage | About 512 MB per the plan; one source said 500 MB. *Unconfirmed* on the official limits page. | Keep the retention on `runs.rawResponse`. |
| Atlas Vector Search | Available on the free cluster. | No change. |
| Redis Cloud free | One 30 MB database, about **30 connections**, one free database per account. Throughput and bandwidth caps (about 100 ops/s, 5 GB per month) are *unconfirmed*. | Connections are limited, so each app shares one Redis connection per role (`packages/db`). Keep queue payloads small. |
| Gemini free tier and Google Search grounding | Sources conflict. Grounding is reported usable on the free tier, with a daily quota for 2.5 models and a **monthly** allowance (about 5,000 requests) for 3.x models. A 429 was reported when the grounding quota ran out while token quota remained. *Unconfirmed.* | Contract script ANS-19 must record the real quota and what grounding returns. Treat 429 as retryable. Budget caps count grounded requests separately. |
| Groq free tier | Per-model per-minute and per-day limits, 429 on excess. Commonly cited daily caps are 1,000 requests for most models and 14,400 for the smallest. One source claims a cut to about 100 requests per model per day from mid-December 2026. *Unconfirmed.* | Keep the per-provider request cap configurable and low by default. |
| OpenRouter free models | `:free` models: about 20 requests per minute and **50 requests per day**, rising to about 1,000 per day after a qualifying credit purchase (not allowed here). | OpenRouter alone cannot carry daily tracking. Prefer Groq as the second provider, and use OpenRouter only as a fallback. |

Plan impact: none of these contradicts a decision in section 2. The tight points are the 3-index limit, the 30 Redis connections, and the Gemini and OpenRouter daily caps.

Consequences baked into the design: request-count caps in the budget logic, response caching, few samples per scheduled run, seeded demo data, and tolerance for HTTP 429 from providers.

## 20. Status board (update every session)

**As of 2026-12-18**

- Done: plan read and reviewed; decisions recorded (rename, free tiers only, nothing trimmed, 15-day schedule); this PLAN.md created; `repo-conventions` skill added to the repo.
- Phase 0 progress (as of PRs #1 to #4, in review): workspace, config loader, shared schemas, API skeleton, worker and queues, tenancy layer, LLM package with mock provider, web shell and design system, CI. Not yet done: ANS-5 (needs the owner's Atlas M0 and Redis Cloud accounts, so the Phase 0 definition of done is not yet verified against live services) and auth (ANS-13).
- Machine: Node 22.12 present. pnpm not installed. Docker not installed (not needed).
- Owner actions pending: create accounts and keys for Atlas M0, Redis Cloud, Gemini API, Groq (or OpenRouter). Secrets go only in a local `.env`, never in chat or git.
- Next: Phase 0, Day 1 (section 7.2). First step is to propose the Phase 0 task list and verify free-tier terms.

Phase 0 task list (proposed, awaiting confirmation):
1. Init pnpm workspace, `.nvmrc`, `engines`, strict TS base, ESLint, Prettier, `.env.example`, `CLAUDE.md`.
2. `packages/config`: Zod env loader that fails fast.
3. `packages/shared`: error shape, metric definitions, first Zod schemas.
4. Atlas M0 and Redis Cloud connectivity checks (no docker-compose).
5. `apps/api` skeleton: error format, validation, rate limiting, helmet, pino, request ids, `/health`, `/ready`, graceful shutdown.
6. Mongo connection, BullMQ setup, `apps/worker` with a placeholder queue.
7. Tenancy repository layer and cross-org test helper.
8. `packages/llm`: adapter interface, mock provider, fixtures.
9. `apps/web`: Next.js shell with Tailwind, React Query, auth layout.
10. Root `pnpm dev` for web, api, worker; Vitest; GitHub Actions CI.

## 21. Coding conventions (`.claude/skills/repo-conventions/SKILL.md`)

The skill file defines naming, TypeScript, React/Next, data fetching, styling, imports, backend layering and code-quality rules. It was written before this plan was merged, so two parts disagree with it. Until the skill is updated in the same change that resolves them, this plan wins on:

- **Folder layout:** the skill describes `src/` and `server/src/`. This plan uses the pnpm monorepo in section 4 (`apps/*`, `packages/*`). Apply the skill's inner structure (routes, controllers, services, models, schemas, middleware; `features/<name>`) inside `apps/api` and `apps/web`.
- **Response shape:** the skill says `{ success, data, error }`. This plan's API error shape is `{ error: { code, message, details } }` (section 10). Pick one in Phase 0 and update the skill.
- **Open decisions listed in the skill** are resolved here: pnpm workspaces monorepo, Mongoose, Vitest + Supertest + Playwright, argon2id auth with JWT. Still open: form library, API versioning is `/api/v1`, commit message format (small, focused commits with clear messages).

## 22. For contributors

1. Read this file top to bottom, then `CLAUDE.md` (once it exists) and the repo-conventions skill.
2. Check section 20 for the current status and section 7.2 for the day plan.
3. Never commit `.env` or any key. Use `.env.example` for the variable list.
4. Do not add a paid service or an unlisted dependency without approval (section 14).
5. Each data route needs a tenant-isolation test. Each LLM-touching test uses the mock provider.
6. Record any plan change in section 18 and update section 20 at the end of your session.
