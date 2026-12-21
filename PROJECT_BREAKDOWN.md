# Science-Generator (`GraphAbstract`) — As-Is Project Breakdown

> **Copy-Paste Context Summary**
> - **Repo Layout**: Git root currently stores `Science-Generator-clean.zip` (335 files, unextracted) and `repomix-output-Science-Generator-clean.zip.md`. Inside the archive is a `pnpm` monorepo (`Node 24`, `TS ~5.9`) with: `artifacts/graphical-abstract` (React 19 + Vite 7 + Tailwind v4 + shadcn/ui + Wouter + React Query + Clerk, port `18520`), `artifacts/api-server` (Express 5 + Drizzle + OpenAI `gpt-5.2`/`gpt-image-1` + `sharp`/`pdf-parse`/`mammoth` + `@clerk/express`, port `8080`), `artifacts/mockup-sandbox` (Replit canvas preview server, port `8081`), `lib/api-spec` (OpenAPI 3.1 + Orval), `lib/api-client-react`, `lib/api-zod`, `lib/db` (PostgreSQL + Drizzle ORM), `lib/integrations-openai-ai-server`, and unused `lib/integrations-openai-ai-react` / `lib/integrations/`.
> - **Key Blockers (As-Is)**: (1) Codebase is still zipped (`Science-Generator-clean.zip`) with no root `.gitignore`, `.env`, or `.config/clerk/config.json`. (2) Both frontend (`VITE_CLERK_PUBLISHABLE_KEY`, `PORT`, `BASE_PATH`) and backend (`PORT`, `DATABASE_URL`, `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY`, Clerk keys) throw fatal startup errors if unset. (3) No root `dev`/`start` script and no Vite `/api` proxy in `vite.config.ts` for standalone localhost. (4) `Landing.tsx` advertises *"No Sign-up Required"* to `/workspace`, but `Workspace.tsx` redirects signed-out users back to `/`. (5) `pnpm`-only `preinstall` hook blocks `npm`/`yarn`; `.npmrc` sets `auto-install-peers=false` and `strict-peer-dependencies=false`.

---

## 1. Repository State & File Tree (As-Is)

### Git Root (`/`)
At the current commit, only two files are tracked in Git:
- `Science-Generator-clean.zip` — Clean archive of the entire workspace (335 entries, prebuilt `dist/` artifacts included, `.env` and `.config/clerk/` stripped).
- `repomix-output-Science-Generator-clean.zip.md` — Single-file Repomix text dump of the archive (`21,130` lines).

### Archive Contents (`Science-Generator-clean.zip`)
```text
.
├── .agents/                               # Agent metadata directory (empty placeholder)
├── .gitignore                             # Git ignore rules (missing .env* and .config/clerk/ exclusions)
├── .npmrc                                 # pnpm peer settings (auto-install-peers=false, strict-peer-dependencies=false)
├── .replit                                # Replit runtime config (nodejs-24, ports 8080/8081/18520->3000)
├── .replitignore                          # Deployment dockerignore (.local excluded)
├── package.json                           # Root workspace scripts (pnpm-only preinstall, typecheck, build)
├── pnpm-lock.yaml                         # pnpm v9 lockfile
├── pnpm-workspace.yaml                    # Workspace globs, dependency catalog, 1440m release age guard, overrides
├── replit.md                              # Original Replit project notes (contains minor doc/code drift)
├── tsconfig.base.json                     # Shared strict TypeScript compiler options
├── tsconfig.json                          # Composite TS project references for lib/*
├── attached_assets/
│   └── Pasted-Build-a-prototype-web-application-that-generates-scient_1775751854409.txt  # Original prompt spec (requested Streamlit/Python)
├── scripts/
│   ├── package.json                       # @workspace/scripts utility package
│   ├── post-merge.sh                      # Post-merge hook (frozen-lockfile install + db push)
│   ├── tsconfig.json
│   └── src/hello.ts                       # Placeholder script
├── artifacts/
│   ├── api-server/                        # @workspace/api-server — Express 5 backend (/api)
│   │   ├── .replit-artifact/artifact.toml # Replit service config (port 8080, /api)
│   │   ├── build.mjs                      # esbuild bundler -> dist/index.mjs (with pino-pretty plugin)
│   │   ├── dist/                          # Prebuilt server bundle & pino workers
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── src/
│   │       ├── index.ts                   # HTTP entrypoint (requires PORT env var)
│   │       ├── app.ts                     # Express app, pino-http, Clerk proxy, CORS, Clerk middleware, /api router
│   │       ├── lib/
│   │       │   ├── documentParser.ts      # PDF (pdf-parse) & DOCX (mammoth) raw text extractor
│   │       │   ├── logger.ts              # Pino logger with auth/cookie header redaction
│   │       │   ├── prompts.ts             # LLM JSON extraction prompt + 1200x1200 image/refine prompt builders
│   │       │   └── requireAuth.ts         # Clerk userId resolution + x-anonymous-user-id fallback
│   │       ├── middlewares/
│   │       │   └── clerkProxyMiddleware.ts # Production-only /api/__clerk proxy to frontend-api.clerk.dev
│   │       └── routes/
│   │           ├── index.ts               # Aggregates health + sessions routers
│   │           ├── health.ts              # GET /api/healthz
│   │           └── sessions/index.ts      # Session CRUD, upload, generate, refine, download endpoints
│   ├── graphical-abstract/                # @workspace/graphical-abstract — React + Vite frontend (/)
│   │   ├── .replit-artifact/artifact.toml # Replit service config (port 18520, BASE_PATH=/)
│   │   ├── components.json                # shadcn/ui config
│   │   ├── index.html                     # HTML shell (Inter Google Font, /favicon.svg)
│   │   ├── package.json
│   │   ├── public/                        # favicon.svg, opengraph.jpg
│   │   ├── tsconfig.json
│   │   ├── vite.config.ts                 # Vite 7 config (requires PORT & BASE_PATH; no /api proxy configured)
│   │   └── src/
│   │       ├── App.tsx                    # ClerkProvider, QueryClient, Wouter routes (throws if VITE_CLERK_PUBLISHABLE_KEY missing)
│   │       ├── main.tsx                   # Initializes localStorage anon UUID + mounts React root
│   │       ├── index.css                  # Tailwind CSS v4 theme variables
│   │       ├── components/
│   │       │   ├── layout/Navbar.tsx      # Top bar with Share Session link & Clerk User/Sign-in menu
│   │       │   └── ui/                    # 48 shadcn/ui Radix primitive components
│   │       ├── hooks/                     # use-mobile.tsx, use-toast.ts
│   │       ├── lib/utils.ts               # clsx + tailwind-merge helper
│   │       └── pages/
│   │           ├── Landing.tsx            # Marketing/hero page ("Get Started — No Sign-up Required" -> /workspace)
│   │           ├── Workspace.tsx          # Signed-in user session dashboard (redirects signed-out users to /)
│   │           ├── Session.tsx            # 3-pane workspace (version history, upload/preview/refine, export)
│   │           └── not-found.tsx          # 404 fallback
│   └── mockup-sandbox/                    # @workspace/mockup-sandbox — Replit component preview server (/__mockup, port 8081)
│       ├── .replit-artifact/artifact.toml
│       ├── mockupPreviewPlugin.ts         # Vite plugin scanning src/components/mockups/*.tsx
│       ├── vite.config.ts
│       └── src/                           # Gallery shell + shadcn/ui copies (no mockup components created)
└── lib/
    ├── api-spec/                          # @workspace/api-spec — OpenAPI 3.1.0 source of truth & Orval config
    │   ├── openapi.yaml
    │   ├── orval.config.ts
    │   └── package.json
    ├── api-client-react/                  # @workspace/api-client-react — Generated React Query hooks + customFetch
    │   ├── dist/                          # Prebuilt .d.ts declarations
    │   ├── package.json
    │   └── src/
    │       ├── index.ts
    │       ├── custom-fetch.ts            # Fetch wrapper with baseUrl, bearer token getter, X-Anonymous-User-Id
    │       └── generated/                 # api.ts, api.schemas.ts (generated by Orval)
    ├── api-zod/                           # @workspace/api-zod — Generated Zod v4 request/response validators
    │   ├── dist/                          # Prebuilt .d.ts declarations
    │   ├── package.json
    │   └── src/generated/                 # api.ts, types/*.ts (generated by Orval)
    ├── db/                                # @workspace/db — PostgreSQL + Drizzle ORM
    │   ├── dist/                          # Prebuilt .d.ts declarations
    │   ├── drizzle.config.ts              # Requires DATABASE_URL
    │   ├── package.json
    │   └── src/
    │       ├── index.ts                   # pg Pool + drizzle instance (throws if DATABASE_URL missing)
    │       └── schema/
    │           ├── index.ts               # Exports sessions only
    │           ├── sessions.ts            # sessions table (id, owner_user_id, document_name, document_text, parsed_summary, iterations JSONB, current_iteration, created_at)
    │           ├── conversations.ts       # Unused schema (not exported)
    │           └── messages.ts            # Unused schema (not exported)
    ├── integrations-openai-ai-server/     # @workspace/integrations-openai-ai-server — OpenAI client & helpers
    │   ├── package.json
    │   └── src/
    │       ├── index.ts
    │       ├── client.ts                  # Throws if AI_INTEGRATIONS_OPENAI_BASE_URL / API_KEY missing
    │       ├── image/client.ts            # generateImageBuffer (gpt-image-1), editImages
    │       ├── audio/client.ts            # Unused audio helpers
    │       └── batch/utils.ts             # Unused batch/SSE helpers
    ├── integrations-openai-ai-react/      # @workspace/integrations-openai-ai-react — Unused voice/audio hooks
    └── integrations/openai_ai_integrations/ # Duplicate/unmanaged integration template (no package.json)
```

---

## 2. Tech Stack, Workspace Layout & Scripts

### Tech Stack
| Layer | Technology |
| --- | --- |
| Runtime & Monorepo | Node.js 24, `pnpm` (`lockfileVersion: 9.0`, `pnpm-workspace.yaml` catalogs), TypeScript `~5.9.2` |
| Frontend (`@workspace/graphical-abstract`) | React `19.1.0`, Vite `^7.3.2`, Tailwind CSS `^4.1.14`, shadcn/ui (Radix), Wouter `^3.3.5`, TanStack Query `^5.90.21`, `@clerk/react ^6.6.2` |
| Backend (`@workspace/api-server`) | Express `^5`, `@clerk/express ^1.7.79`, `http-proxy-middleware ^3`, `multer ^2.1.1`, `pdf-parse ^1.1.1`, `mammoth ^1.8.0`, `sharp ^0.33.5`, `pino ^9` / `pino-http ^10`, `esbuild ^0.27.3` |
| Database (`@workspace/db`) | PostgreSQL (`pg ^8.20.0`), Drizzle ORM `^0.45.2`, `drizzle-zod ^0.8.3`, `drizzle-kit ^0.31.9` |
| API Contract & Codegen | OpenAPI 3.1.0 (`lib/api-spec/openapi.yaml`), Orval `^8.5.2`, Zod `^3.25.76` |
| AI Services (`@workspace/integrations-openai-ai-server`) | `openai ^6.27.0` (`gpt-5.2` for manuscript JSON analysis, `gpt-image-1` for 1024x1024 image generation) |

### Scripts Summary
| Scope | Script | Command | Notes |
| --- | --- | --- | --- |
| Root | `preinstall` | `rm -f package-lock.json yarn.lock; case "$npm_config_user_agent" in pnpm/*)...` | Blocks `npm` / `yarn`; enforces `pnpm` |
| Root | `typecheck` | `pnpm run typecheck:libs && pnpm -r --filter "./artifacts/**" --filter "./scripts" --if-present run typecheck` | Builds lib `.d.ts` via `tsc --build`, then checks apps |
| Root | `build` | `pnpm run typecheck && pnpm -r --if-present run build` | Typechecks + builds all packages |
| API Server | `dev` | `export NODE_ENV=development && pnpm run build && pnpm run start` | Rebuilds `dist/index.mjs` with `esbuild` and runs via `node` |
| API Server | `build` / `start` | `node ./build.mjs` / `node --enable-source-maps ./dist/index.mjs` | Requires `PORT`, `DATABASE_URL`, OpenAI & Clerk env vars |
| Frontend | `dev` | `vite --config vite.config.ts --host 0.0.0.0` | Requires `PORT`, `BASE_PATH`, `VITE_CLERK_PUBLISHABLE_KEY` |
| Frontend | `build` / `serve` | `vite build --config vite.config.ts` / `vite preview ...` | Outputs to `dist/public` |
| Mockup Sandbox | `dev` / `build` | `vite dev` / `vite build` | Requires `PORT`, `BASE_PATH` (default `8081`, `/__mockup`) |
| API Spec | `codegen` | `orval --config ./orval.config.ts` | Regenerates `lib/api-client-react` and `lib/api-zod` |
| DB | `push` | `drizzle-kit push --config ./drizzle.config.ts` | Pushes Drizzle schema to `DATABASE_URL` |

---

## 3. Architecture & Data-Flow Diagram

```mermaid
flowchart TB
    subgraph Client["Browser — @workspace/graphical-abstract (Vite :18520)"]
        Main["main.tsx\nGenerates graphabstract_anon_id\n-> setAnonymousUserId()"]
        App["App.tsx\nClerkProvider + QueryClient + Wouter"]
        Landing["Landing (/)\nCTA -> /workspace"]
        Workspace["Workspace (/workspace)\nClerk Show signed-in gate\n(redirects signed-out -> /)"]
        SessionUI["Session (/session/:id)\nOwner upload/generate\nCollaborator refine/download\n5s polling"]
        ApiClient["@workspace/api-client-react\nOrval React Query Hooks + customFetch\n(adds X-Anonymous-User-Id)"]

        Main --> App
        App --> Landing
        App --> Workspace
        App --> SessionUI
        Workspace --> ApiClient
        SessionUI --> ApiClient
    end

    subgraph Routing["Routing Layer"]
        ReplitProxy["Replit Path Router (.replit / artifact.toml)\n/ -> :18520 | /api -> :8080 | /__mockup -> :8081\n(NOTE: No Vite proxy on localhost!)"]
    end

    subgraph Backend["Express 5 API — @workspace/api-server (:8080)"]
        ClerkProxy["clerkProxyMiddleware (/api/__clerk)\nProd-only proxy to frontend-api.clerk.dev"]
        ClerkMW["@clerk/express clerkMiddleware()"]
        AuthGuard["requireAuth / optionalAuth\n1. Clerk userId\n2. Fallback X-Anonymous-User-Id"]
        Health["GET /api/healthz"]
        SessionsRouter["/api/sessions/*\nPOST / | GET /mine | GET /:id\nPOST /:id/upload | generate | refine\nGET /:id/iterations/:idx/download"]
        DocParser["documentParser.ts\npdf-parse (PDF) / mammoth (DOCX)"]
        Prompts["prompts.ts\nSummary JSON + 1200x1200 image prompts"]
        Sharp["sharp\n1200x1200 PNG/JPEG + 300 DPI\nor SVG wrapper"]
        ApiZod["@workspace/api-zod\nOrval Zod v4 Schemas"]

        ClerkProxy --> ClerkMW --> Health
        ClerkMW --> AuthGuard --> SessionsRouter
        SessionsRouter --> ApiZod
        SessionsRouter --> DocParser
        SessionsRouter --> Prompts
        SessionsRouter --> Sharp
    end

    subgraph External["External Services & Persistence"]
        ClerkAuth["Clerk Auth Service\n(VITE_CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY)"]
        OpenAI["OpenAI / Replit AI Proxy\n(AI_INTEGRATIONS_OPENAI_BASE_URL + API_KEY)\ngpt-5.2 (analysis) & gpt-image-1 (1024x1024)"]
        Postgres[("PostgreSQL (@workspace/db)\nsessions table (JSONB iterations)")]
    end

    ApiClient -- "/api/* HTTP + Cookie + X-Anonymous-User-Id" --> ReplitProxy
    ReplitProxy --> ClerkProxy
    App <-- "Auth UI / Session" --> ClerkAuth
    ClerkProxy <-- "Prod FAPI Proxy" --> ClerkAuth
    SessionsRouter -- "Manuscript text & prompts" --> OpenAI
    SessionsRouter <-- "Drizzle ORM (DATABASE_URL)" --> Postgres
```

### Endpoint Inventory (`artifacts/api-server/src/routes/`)
| Method & Path | Auth | Behavior |
| --- | --- | --- |
| `GET /api/healthz` | None | Returns `{ status: "ok" }` validated by `HealthCheckResponse` |
| `POST /api/sessions` | `requireAuth` | Creates UUID session in `sessions` owned by resolved `userId` |
| `GET /api/sessions/mine` | `requireAuth` | Lists sessions where `ownerUserId = userId` |
| `GET /api/sessions/:sessionId` | `optionalAuth` | Returns session metadata + `iterations` (strips `documentText` & `parsedSummary`) |
| `POST /api/sessions/:sessionId/upload` | `requireAuth` + Owner check | `multer` (500 MB memory limit) -> `pdf-parse`/`mammoth` -> `gpt-5.2` JSON extraction (`parsedSummary`) -> resets `iterations` |
| `POST /api/sessions/:sessionId/generate` | `requireAuth` (**no owner check**) | Builds prompt from `parsedSummary` -> `gpt-image-1` (`1024x1024`) -> `sharp` `1200x1200` PNG base64 appended to `iterations` |
| `POST /api/sessions/:sessionId/refine` | `requireAuth` (**no owner check**) | Builds refine prompt -> `gpt-image-1` (`1024x1024`, fresh generation) -> `sharp` `1200x1200` PNG base64 appended to `iterations` |
| `GET /api/sessions/:sessionId/iterations/:iterationIndex/download` | **None** | Query `format=png\|jpeg\|svg`; exports `1200x1200` at 300 DPI (or base64-embedded SVG) |

---

## 4. Environment Variables & Setup Requirements

### Required Environment Variables
| Variable | Used By | Required At | Purpose |
| --- | --- | --- | --- |
| `PORT` | `api-server`, `graphical-abstract`, `mockup-sandbox` | Boot (throws if missing) | HTTP listen port (`8080`, `18520`, `8081` in `.replit`) |
| `BASE_PATH` | `graphical-abstract`, `mockup-sandbox` | Vite config load (throws if missing) | Public base path (`/` for main app, `/__mockup` for canvas) |
| `DATABASE_URL` | `lib/db` (`index.ts`, `drizzle.config.ts`) | Import / DB push (throws if missing) | PostgreSQL connection string |
| `AI_INTEGRATIONS_OPENAI_BASE_URL` | `lib/integrations-openai-ai-server` | Import (throws if missing) | OpenAI-compatible API base URL |
| `AI_INTEGRATIONS_OPENAI_API_KEY` | `lib/integrations-openai-ai-server` | Import (throws if missing) | OpenAI API key / proxy token |
| `VITE_CLERK_PUBLISHABLE_KEY` | `graphical-abstract/src/App.tsx` | Module load (throws if missing) | Clerk frontend publishable key |
| `CLERK_SECRET_KEY` | `api-server` (`@clerk/express`, `clerkProxyMiddleware`) | Runtime auth / prod proxy | Clerk backend secret key |
| `CLERK_PUBLISHABLE_KEY` | `api-server` (`@clerk/express`) | Runtime auth | Clerk backend publishable key |
| `VITE_CLERK_PROXY_URL` | `graphical-abstract/src/App.tsx` | Optional | Frontend Clerk proxy URL (`/api/__clerk` in prod) |
| `NODE_ENV` / `LOG_LEVEL` | `api-server/src/lib/logger.ts` | Optional | Enables `pino-pretty` when `!== "production"` |

### Package Manager & Workspace Configuration
- **`.npmrc`**: `auto-install-peers=false`, `strict-peer-dependencies=false` (peer dependencies are neither auto-installed nor strictly enforced).
- **`package.json` `preinstall` guard**: Deletes `package-lock.json` and `yarn.lock`, then exits `1` (`"Use pnpm instead"`) unless `$npm_config_user_agent` starts with `pnpm/`.
- **`pnpm-workspace.yaml` `minimumReleaseAge: 1440`**: Blocks npm package versions published less than 24 hours ago (excluding `@replit/*` and `stripe-replit-sync`).

---

## 5. Known Issues, Warnings, Dead Configs & Blockers (As-Is)

1. **Repo Is Currently Archived (Not Unpacked)**: Git only tracks `Science-Generator-clean.zip` and `repomix-output-Science-Generator-clean.zip.md`. There is no root `.gitignore`, `package.json`, or unpacked source directory at the Git root.
2. **Sensitive Files & Missing Secret Exclusions**:
   - No `.env`, `.env.*`, or `.config/clerk/config.json` exists locally or in the archive.
   - However, `.gitignore` inside `Science-Generator-clean.zip` does **not** exclude `.env*` or `.config/clerk/`, posing a secret-leak risk once unpacked and configured.
3. **Missing Localhost API Proxy & Root Runner**:
   - `artifacts/graphical-abstract/vite.config.ts` has no `server.proxy` rule forwarding `/api` to `http://localhost:8080`. On standalone `localhost` (without Replit's path router), frontend API calls to `/api/*` hit the Vite dev server and fail unless proxied.
   - Root `package.json` has no `dev` or `start` script to boot frontend and backend concurrently.
4. **Hard Startup Crashes Without Env Vars**:
   - `api-server` crashes immediately on import/boot if `PORT`, `DATABASE_URL`, `AI_INTEGRATIONS_OPENAI_BASE_URL`, or `AI_INTEGRATIONS_OPENAI_API_KEY` are unset.
   - `graphical-abstract` crashes at `vite.config.ts` load if `PORT` or `BASE_PATH` is unset, and throws an uncaught runtime error in `App.tsx` if `VITE_CLERK_PUBLISHABLE_KEY` is missing.
5. **Broken "No Sign-up Required" Flow & Owner Mismatch**:
   - `Landing.tsx` displays `"Get Started — No Sign-up Required"` linking to `/workspace`, but `Workspace.tsx` wraps its view in `<Show when="signed-in">` and redirects signed-out users back to `/`.
   - `main.tsx` + `custom-fetch.ts` + `requireAuth.ts` implement an `X-Anonymous-User-Id` (`anon_<uuid>`) fallback that is unreachable from `/workspace`, and `Session.tsx` checks `session?.ownerUserId === user?.id` (Clerk ID), which evaluates `false` for anonymous owners.
6. **Authorization Gaps on Session Actions**:
   - `POST /api/sessions/:sessionId/generate` requires auth (`requireAuth`) but does not enforce `session.ownerUserId === userId` (unlike `upload`).
   - `GET /api/sessions/:sessionId/iterations/:iterationIndex/download` has no authentication middleware at all (relies on UUID knowledge).
7. **Refinement Regenerates From Scratch**:
   - `POST /api/sessions/:sessionId/refine` calls `generateImageBuffer` (`openai.images.generate`) instead of `editImages` (`openai.images.edit`), so refinements generate a new image from text rather than editing the previous iteration.
8. **Spec & Documentation Drift**:
   - `replit.md` states export dimensions are `1328x531px`, while `sessions/index.ts` and `Session.tsx` actually output `1200x1200px`.
   - `Session.tsx` Specifications sidebar states `"Max file size: 5 MB"`, while `Landing.tsx`, `Session.tsx` client validation, and `multer` accept `500 MB` (held via `multer.memoryStorage()`, risking server OOM on large uploads).
   - `attached_assets/Pasted-...txt` specifies Streamlit + Python, whereas the codebase is React + Express + Node.js.
9. **Dead Code & Broken Helper Script**:
   - `lib/db/src/schema/conversations.ts` and `messages.ts` are unused and unexported.
   - `lib/integrations-openai-ai-react/` and `lib/integrations/openai_ai_integrations/` are unused.
   - `scripts/post-merge.sh` calls `pnpm --filter db push`, which does not match package name `@workspace/db`.
   - `api-server` `dev` script (`export NODE_ENV=development && pnpm run build && pnpm run start`) performs a full `esbuild` bundle on every start and relies on Unix `export` syntax.
