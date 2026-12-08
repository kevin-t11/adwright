<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Adwright

AI marketing agent: brand kit, images, designed graphics, voiceovers and ad copy, served three ways from one core: the dashboard chat (`/api/chat`), the REST API (`/api/v1`) and the MCP server (`/api/mcp`).

## Layout

- `src/modules/<domain>` holds all server logic. Route handlers stay thin and call modules.
- `src/modules/tools/registry.ts` is the single tool list. The MCP server and the chat agent both read it; add a capability there once.
- `src/modules/assets` owns generation, credits charging/refunds, revisions and webhooks for every asset kind. New kinds plug into `generators.ts` and `CREDITS`.
- `src/modules/ai` owns model choice and provider fallback (OpenAI first, OpenRouter when it fails).
- `src/db/schema.ts` is the Postgres schema; start local services with `bun run services:up`, apply with `bun run db:push`.
- Files go through `src/modules/storage` (S3 or disk); never write files elsewhere.
- Headings use Quicksand (`text-display` for page titles: 40/44, 700, -1px); body is Inter; mono is Geist Mono.

## Rules

- Use bun for everything (`bun install`, `bun run dev`, `bun run check`).
- Every API response is `{ success, data }` or `{ success: false, error: { code, message } }`; throw `AppError` for expected failures.
- Never show upstream provider errors to customers; log them and return a plain message.
- UI follows the Clerk bento design system in `docs/design-system/`: semantic tokens only (`bg-card shadow-card`, `bg-surface shadow-raised`, `bg-inset shadow-inset`, `text-glow-foreground`), no raw hex in components.
- Tailwind **v4** utilities only. Mobile-first. Fewest classes that achieve the design.
- Cache Components is on: wrap request-bound reads (params, Clerk hooks) in `<Suspense>`.
- Run `bun run check && bun run build` before calling work done.
