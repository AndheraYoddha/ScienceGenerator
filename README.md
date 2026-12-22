# GraphAbstract (`Science-Generator`) — Local PoC

A clean, zero-config Proof of Concept that turns scientific manuscripts (`.pdf`, `.docx`, `.txt`) into structured `1200×1200` publication-style graphical abstracts.

Runs locally with **`npm install && npm run dev`** — **no database setup, no sign-up walls, no OpenAI API keys, and no `.env` file required**.

---

## Quick Start

```bash
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser:
- **Client (Vite + React + Tailwind v4)**: `http://localhost:5173` (proxies `/api/*` to `:8080`)
- **API Server (Express 5)**: `http://localhost:8080`

### What Works Out of the Box
1. **Anonymous Guest Access**: Clicking **"Continue Anonymously"** on the landing page opens `/workspace` immediately using a persistent `localStorage` guest ID (`anon-<uuid>`) sent via the `x-anon-id` header.
2. **4 Pre-Run Scientific Abstracts**: Seeded from `server/data/seed-sessions.json` covering CRISPR Prime Editing (with v1 + v2 history), Perovskite-Silicon Tandem Solar Cells, Marine PETase Bioremediation, and Clinical Sparse-Attention Transformers.
3. **Upload & Generate**: Drag and drop any `.pdf`, `.docx`, or `.txt` manuscript (up to 15 MB) on `/workspace` or inside a new session to extract metrics and render a `1200×1200` SVG graphical abstract.
4. **Iterative Refinement & Version History**: Enter refinement prompts (or use quick presets like *"Simplify layout"*, *"Dark slate theme"*, *"High contrast palette"*) to generate new versions and switch between iterations.
5. **Vector & Raster Export**: Download native `1200×1200` `.svg` files or export `1200×1200` `.png` images rendered client-side via HTML5 `<canvas>` (no native C++ `sharp` dependency).
6. **Reset Demo**: Click **Reset Demo** in the top bar at any time to restore `server/data/sessions.json` back to the 4 original seed sessions.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Runs Express API (`:8080`) and Vite dev server (`:5173`) concurrently |
| `npm run typecheck` | Typechecks `client/`, `server/`, and `shared/` |
| `npm run build` | Typechecks, builds `client/dist/`, and bundles `server/dist/index.js` |
| `npm run start` | Serves the production build (`NODE_ENV=production`) on `:8080` |

---

## Environment Variables (Optional)

The app boots cleanly with zero `.env` file using these defaults:

```env
PORT=8080
NODE_ENV=development
AUTH_MODE=anonymous
DB_MODE=json
AI_MODE=mock
```

See [`.env.example`](.env.example) for future production placeholders.

---

## Future Service Swap Guide

Each external concern is isolated behind a clean adapter interface so real infrastructure can be connected later without rewriting routes or UI flows:

| Layer | Current PoC Adapter | Interface / Extension Point | How to Swap in Production |
| --- | --- | --- | --- |
| **Database** | `JsonSessionRepository` (`server/src/repositories/jsonSessionRepo.ts`) | `ISessionRepository` (`server/src/repositories/sessionRepo.ts`) | Implement a PostgreSQL `PostgresSessionRepository` matching `ISessionRepository` and switch instantiation in `server/src/app.ts` when `DB_MODE=postgres`. |
| **Authentication** | Anonymous guest middleware (`server/src/middleware/requireAuth.ts`) | `requireAuth` / `optionalAuth` | Replace `resolveAnonymousId` with your custom session or token verifier when `AUTH_MODE=custom`. |
| **AI & Image Gen** | `MockAiService` + `svgRenderer.ts` (`server/src/services/mockAiService.ts`) | `IAiService` (`server/src/services/aiService.ts`) | Implement `OpenAiService` calling your LLM/image model in `createAiService("openai")` when `AI_MODE=openai`. |
