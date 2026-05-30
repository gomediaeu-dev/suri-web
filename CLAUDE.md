# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Dev server on http://localhost:3200
npm run build    # Production build
npm run lint     # ESLint check
npm start        # Start production server
```

No test runner is configured — there are no automated tests.

## Environment

Copy `.env.local` and set:
```
ANTHROPIC_API_KEY=sk-ant-...
CLAUDE_MODEL=claude-opus-4-7   # optional override
```

The app will start without the key but the chat widget will return a 500 error.

## Architecture

**Next.js 14 App Router** — all pages use the file-system router under `app/`.

### Landing page (`app/page.tsx`)

One file exports `Home()` which composes ~12 section components defined in the same file (`Hero`, `Manifesto`, `FreeTools`, etc.). Static content (project list, stats, capabilities) lives in **`lib/data.ts`** — edit that file to change landing page content, not the component itself.

### Free tools (`app/orodja/`)

Each tool is a `"use client"` page that wraps its UI in `<ToolShell>` from `components/ToolShell.tsx`. ToolShell handles the back-link, title block, and footer disclaimer. To add a new tool:
1. Create `app/orodja/[slug]/page.tsx`
2. Add an entry to the `items` array inside `FreeTools()` in `app/page.tsx`
3. If a new icon is needed, add it to `components/Icon.tsx`

### Chat (`app/api/chat/route.ts`)

Server-Sent Events streaming endpoint using `@anthropic-ai/sdk`. The `ChatWidget` component (floating button, bottom-right) reads from `/api/chat` and parses `event: text / event: done / event: error` SSE frames. The widget can be opened programmatically via `window.dispatchEvent(new Event('suri-open-chat'))`.

### Icon system (`components/Icon.tsx`)

All icons are hand-drawn inline SVGs registered in a `PATHS` record with typed `IconName`. Always use `<Icon name="..." />` — never add raw `<svg>` elements in page code. Add new icons to the `PATHS` record and `IconName` union together.

## Design system

**Vault dark theme** — CSS variables defined in `app/globals.css`, mirrored into Tailwind tokens in `tailwind.config.ts`.

| Token | Value |
|-------|-------|
| `bg-bg` / `bg-card` / `bg-elev` | `#0A0A0E` / `#14141A` / `#1A1A22` |
| `accent-emerald` | `#10B981` |
| `accent-violet` | `#8B5CF6` |
| `text-primary` / `text-secondary` / `text-muted` | `#F5F5F7` / `#A1A1AA` / `#71717A` |

Key utility classes (defined in `globals.css @layer components`):
- `surface` — card background with border
- `surface-elev` — elevated card (slightly lighter)
- `surface-glass` — glass morphism (backdrop-blur)
- `container-narrow` — max-width 1200px centered
- `btn-primary` / `btn-ghost`
- `text-gradient-emerald` / `text-gradient-violet` / `text-gradient-hero`

## Content rules

- **All text is in Slovenian** — maintain correct grammar and declension throughout.
- **SURI is female** — always use feminine verb forms when writing system prompts or UI copy about SURI: *"sem naredila"*, *"pripravljena sem"*, not masculine forms.
- **Never reference "GO MEDIA" or "gomedia"** in any form.
- Sebastjan Groznik = *"Multi AI agents system developing engineer"* (not tied to any company).
- Contact email: `info@suriagent.com`.
- Production domain: `suriagent.com`.
