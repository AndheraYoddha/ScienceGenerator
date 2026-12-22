# GraphAbstract (`Science-Generator`) — Architecture Breakdown

> **Copy-Paste Context Summary**
> - **Stack**: Single-root `npm` TypeScript project (`shared/`, `client/`, `server/`). No `pnpm`, no workspaces, no `sharp`, no `.env` required.
> - **Client (`:5173`)**: React 19 + Vite 7 + Tailwind CSS v4 + shadcn/ui + Wouter (`/`, `/workspace`, `/session/:id`) + TanStack Query + persistent anonymous guest ID (`localStorage` + `x-anon-id` header) + HTML5 `<canvas>` `1200×1200` PNG/SVG export (`client/src/lib/exportImage.ts`), proxying `/api/*` to `:8080`.
> - **Server (`:8080`)**: Express 5 (`server/src/app.ts`) with safe defaults (`AUTH_MODE=anonymous`, `DB_MODE=json`, `AI_MODE=mock`), `multer` 15 MB upload, `pdf-parse`/`mammoth`/`.txt` parser, deterministic `MockAiService` + `1200×1200` `svgRenderer.ts`, local JSON store (`server/data/sessions.json`), and 4 pre-run seed sessions (`server/data/seed-sessions.json`).

---

## 1. Directory Structure

```text
ScienceGenerator/
├── .env.example                    # Safe PoC defaults & future service placeholders
├── .gitignore                      # Ignores node_modules, dist, .env*, and runtime sessions.json
├── package.json                    # Single root package.json (standard npm)
├── tsconfig.json                   # Base TypeScript configuration
├── README.md                       # Quick start + future service swap guide
├── PROJECT_BREAKDOWN.md            # Architecture & codebase reference (this file)
├── shared/
│   └── types.ts                    # Shared Zod schemas & TypeScript types (Session, Iteration, ParsedSummary)
├── client/
│   ├── index.html                  # App HTML shell
│   ├── vite.config.ts              # Vite 7 + React + Tailwind v4 + /api proxy -> localhost:8080
│   ├── tsconfig.json               # Client TS config (@/* and @shared/* aliases)
│   ├── public/                     # favicon.svg, opengraph.jpg
│   └── src/
│       ├── main.tsx                # React 19 root mount
│       ├── App.tsx                 # QueryClient + TooltipProvider + Wouter routes (/, /workspace, /session/:id, 404)
│       ├── index.css               # Preserved Tailwind v4 theme tokens & utilities
│       ├── hooks/                  # use-mobile.tsx, use-toast.ts
│       ├── lib/
│       │   ├── api.ts              # Typed fetch wrapper for /api/* with persistent x-anon-id header
│       │   ├── exportImage.ts      # Direct SVG download + client-side HTML5 <canvas> 1200x1200 PNG exporter
│       │   └── utils.ts            # clsx + tailwind-merge helper
│       ├── components/
│       │   ├── layout/Navbar.tsx   # Brand link, "Demo Mode (Mock AI)" badge, "Anonymous Guest" badge, Reset Demo
│       │   └── ui/                 # Preserved shadcn/ui Radix primitives
│       └── pages/
│           ├── Landing.tsx         # Hero + 4 feature cards + "Continue Anonymously" CTA to /workspace
│           ├── Workspace.tsx       # Manuscript upload dropzone + pre-run & user session grid
│           ├── Session.tsx         # 3-pane workspace: version history, SVG preview + refine, SVG/PNG export
│           └── not-found.tsx       # 404 page
└── server/
    ├── tsconfig.json               # Server TS config (@shared/* alias)
    ├── data/
    │   ├── seed-sessions.json      # Tracked in Git: 4 pre-run scientific graphical abstract sessions
    │   └── sessions.json           # Runtime local store (auto-initialized from seed; gitignored)
    └── src/
        ├── index.ts                # Boots Express 5 on PORT (default 8080)
        ├── app.ts                  # Express app, CORS, JSON, /api routes, prod static fallback, error handler
        ├── config.ts               # Safe env defaults (never crashes if .env is absent)
        ├── middleware/
        │   └── requireAuth.ts      # Anonymous guest auth adapter (x-anon-id -> req.user = { id, isAnonymous: true })
        ├── repositories/
        │   ├── sessionRepo.ts      # ISessionRepository interface + toPublicSession sanitizer
        │   └── jsonSessionRepo.ts  # Atomic local JSON file repository (sessions.json)
        ├── services/
        │   ├── documentParser.ts   # Safe .pdf (pdf-parse), .docx (mammoth), .txt parser (15 MB max)
        │   ├── aiService.ts        # Swappable IAiService interface + factory
        │   ├── mockAiService.ts    # Deterministic manuscript analyzer + refinement handler
        │   └── svgRenderer.ts      # High-craft 1200x1200 SVG graphical abstract renderer
        └── routes/
            ├── health.ts           # GET /api/health
            ├── demo.ts             # POST /api/demo/reset
            └── sessions.ts         # CRUD + upload + generate + refine + SVG download (owner check on user sessions)
```

---

## 2. Architecture & Data-Flow Diagram

```mermaid
flowchart TB
    subgraph Client["Frontend — Vite + React 19 (:5173)"]
        Landing["Landing (/)\nContinue Anonymously -> /workspace"]
        Workspace["Workspace (/workspace)\nUpload dropzone + Demo/User cards"]
        SessionPage["Session (/session/:id)\nVersion history + SVG preview\nRefine prompts + SVG/PNG export"]
        Navbar["Navbar\nDemo Mode + Anonymous Guest + Reset Demo"]
        ApiClient["client/src/lib/api.ts\nFetch client + localStorage x-anon-id"]
        CanvasExport["client/src/lib/exportImage.ts\nSVG Blob + HTML5 Canvas 1200x1200 PNG"]

        Landing --> Workspace
        Workspace --> SessionPage
        Navbar --> ApiClient
        Workspace --> ApiClient
        SessionPage --> ApiClient
        SessionPage --> CanvasExport
    end

    subgraph Proxy["Vite Dev Proxy / Prod Static"]
        ViteProxy["/api/* -> http://localhost:8080"]
    end

    subgraph Server["Backend — Express 5 (:8080)"]
        Config["config.ts\nPORT=8080, AUTH_MODE=anonymous\nDB_MODE=json, AI_MODE=mock"]
        AuthMW["requireAuth.ts\nReads x-anon-id -> req.user (isAnonymous: true)"]
        Routes["routes/\n/api/health | /api/demo/reset\n/api/sessions/*"]
        Parser["documentParser.ts\npdf-parse / mammoth / txt (15 MB)"]
        AiInterface["aiService.ts (IAiService)"]
        MockAI["mockAiService.ts + svgRenderer.ts\nDeterministic parser + 1200x1200 SVG"]
        RepoInterface["sessionRepo.ts (ISessionRepository)"]
        JsonRepo["jsonSessionRepo.ts\nserver/data/sessions.json"]
        SeedData[("server/data/seed-sessions.json\n4 pre-run scientific abstracts")]

        Config --> Routes
        AuthMW --> Routes
        Routes --> Parser
        Routes --> AiInterface --> MockAI
        Routes --> RepoInterface --> JsonRepo
        SeedData -. "Auto-seed & Reset Demo" .-> JsonRepo
    end

    ApiClient -- "HTTP JSON / Multipart + x-anon-id" --> ViteProxy --> Routes
```

---

## 3. API Endpoints

| Method & Path | Description |
| --- | --- |
| `GET /api/health` | Returns `{ status: "ok", authMode, dbMode, aiMode, timestamp }` |
| `POST /api/demo/reset` | Restores `server/data/sessions.json` from `server/data/seed-sessions.json` |
| `GET /api/sessions` / `GET /api/sessions/mine` | Lists 4 seeded sessions + sessions owned by current `x-anon-id` |
| `POST /api/sessions` | Creates a new empty session owned by current `x-anon-id` |
| `GET /api/sessions/:sessionId` | Returns a single sanitized session with all `iterations` |
| `DELETE /api/sessions/:sessionId` | Deletes a session (owner check on user-created sessions) |
| `POST /api/sessions/:sessionId/upload` | Accepts `.pdf`/`.docx`/`.txt` (≤15 MB), parses text, extracts `ParsedSummary` (owner check on user-created sessions) |
| `POST /api/sessions/:sessionId/generate` | Generates a `1200×1200` SVG graphical abstract (`Iteration`) |
| `POST /api/sessions/:sessionId/refine` | Validates `{ prompt }`, generates a refined `1200×1200` SVG iteration |
| `GET /api/sessions/:sessionId/iterations/:idx/download` | Downloads the iteration as `image/svg+xml` |

---

## 4. Swappable Adapter Boundaries

1. **Auth (`server/src/middleware/requireAuth.ts`)**: `AUTH_MODE=anonymous` attaches `{ id, isAnonymous: true }` from `x-anon-id` (with a safe guest fallback). Swap `requireAuth` when introducing a custom account provider under `AUTH_MODE=custom`.
2. **Persistence (`server/src/repositories/sessionRepo.ts`)**: Routes depend solely on `ISessionRepository`. Replace `JsonSessionRepository` with a PostgreSQL repository when `DB_MODE=postgres`.
3. **AI Generation (`server/src/services/aiService.ts`)**: Routes depend solely on `IAiService`. Replace `MockAiService` with a live model adapter when `AI_MODE=openai`.
