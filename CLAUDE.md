# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # dev server on http://localhost:3200 (port is hard-coded)
npm run build    # production build
npm run start    # serve the production build (also on 3200 via `npm run dev` style; Dockerfile overrides to 3000)
npm run lint     # next lint
```

No test framework is configured. `DEV.bat` / `BUILD.bat` are Windows convenience wrappers that auto-`npm install`, copy `.env.example` → `.env.local` if missing, and then call the npm scripts.

Required env (in `.env.local`): `ANTHROPIC_API_KEY`. Optional: `CLAUDE_MODEL` (defaults to `claude-opus-4-7`).

## Architecture

Single-page Next.js 14 App Router marketing site for **SURI**, the AI-agent persona of Sebastjan Groznik. The whole landing experience is one server component (`app/page.tsx`) composed of ~15 inline section components that read all their content from `lib/data.ts`. Adding a new product, capability, tool, or stat is a `lib/data.ts` edit, not a new component.

- **`app/page.tsx`** — landing page, all sections (Hero, StatsBand, Manifesto, Products, Capabilities, Toolset, FreeTools, Investors, Contact, …) live here as local functions. `lib/data.ts` exports the typed arrays they consume.
- **`app/orodja/{ddv,iban,regres}/page.tsx`** — three standalone client-side calculator/validator tools. All wrapped in `components/ToolShell.tsx`, which provides the "Nazaj na SURI" back link and surface chrome. Tools run fully in-browser; no API calls.
- **`app/api/chat/route.ts`** — only backend route. Node runtime, `maxDuration = 60`. Streams Anthropic responses as SSE (`event: text` / `event: done` / `event: error`). The `SYSTEM_PROMPT` constant defines SURI's identity and is **load-bearing** — see "Brand & content rules" below before editing it.
- **`components/ChatWidget.tsx`** — floating chat panel mounted once in `app/page.tsx`. Parses the SSE stream by hand (splits on `\n\n`, then `event:`/`data:` lines). Opens when it receives the `suri-open-chat` `CustomEvent` on `window`.
- **`components/ChatTrigger.tsx`** — any "open chat" button anywhere on the page dispatches `new CustomEvent("suri-open-chat")` rather than lifting state. Use this pattern, don't thread props.
- **`app/globals.css`** — design system lives here, not in Tailwind config. Defines CSS variables (`--bg`, `--accent-emerald`, `--accent-violet`, etc.) plus component utility classes (`.surface`, `.surface-elev`, `.surface-glass`, `.container-narrow`, `.text-gradient-*`, `.btn-ghost`, …). Reach for these classes before inventing new Tailwind combos.
- **`components/Icon.tsx`** — central SVG icon set. `IconName` is exported and used as a typed field in `lib/data.ts` entries; new icons must be added here first.

### Path alias

`@/*` resolves to the repo root (`tsconfig.json` paths + `next.config.mjs` webpack alias — both are needed, keep them in sync).

### SEO / metadata

`app/layout.tsx` sets `metadataBase: https://suriagent.com` and `lang="sl"`. `app/{icon,apple-icon,opengraph-image,twitter-image}.tsx` are Next.js dynamic image routes — do not replace with static files unless you also remove these.

## Brand & content rules

All user-facing copy is **Slovenian** and must remain grammatically correct (sklanjatve, pravopis). The chat system prompt enforces strict invariants that any edit to `app/api/chat/route.ts` must preserve:

- SURI speaks of herself in the **feminine** grammatical form ("sem bila", "naredila sem", "pripravljena sem"). User (Sebastjan) is referred to in masculine form.
- **Never** mention "GO MEDIA" / "gomedia" — Sebastjan is positioned as an independent "Multi AI agents system developing engineer", not as a company.
- Business inquiries are redirected to `info@suriagent.com`.
- SURI must not identify as Claude/Anthropic.

The same persona constraints apply to any new static copy you add to `lib/data.ts` or `app/page.tsx`.

## Deploy

Targets Vercel (free tier suffices). The `Dockerfile` is an alternative single-stage build that exposes port 3000 — note the mismatch with the dev port 3200.
