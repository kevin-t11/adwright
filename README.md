# Adwright

An AI marketing agent in the style of tryrender.ai, without video. Paste a website and it saves the brand; then ask for on-brand images, graphics with exact text, voiceovers and ad copy for Meta, Google, TikTok, social posts and cold email. Everything the chat does is also a REST API and an MCP server for Claude, ChatGPT and Cursor.

## Run it

```bash
bun install
cp .env.example .env.local        # add ANTHROPIC_API_KEY, OPENAI_API_KEY, OPENROUTER_API_KEY
bunx clerk@latest init --accountless --framework next   # writes temporary Clerk dev keys
bun run services:up                # Postgres on 5433 + S3 mock on 9090 (Docker)
bun run db:push
bun run dev                        # http://localhost:3000
```

`bun run key:create <user> <name>` makes an API key from the terminal for local testing.

## How it works

| Piece      | Where                              | Notes                                                                                                                                                   |
| ---------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chat agent | `src/modules/agent`                | Claude Sonnet with the shared tool registry, streamed to `useChat`                                                                                      |
| Tools      | `src/modules/tools/registry.ts`    | 18 tools, used by both the chat and MCP                                                                                                                 |
| MCP server | `src/app/api/mcp`                  | Streamable HTTP via `mcp-handler`, Bearer API key auth                                                                                                  |
| REST API   | `src/app/api/v1`                   | `{ success, data }`, Idempotency-Key, OpenAPI at `/api/v1/openapi.json`                                                                                 |
| Brand kit  | `src/modules/brands`               | Reads the site (direct fetch, r.jina.ai fallback) and extracts the profile with Claude Haiku                                                            |
| Graphics   | `src/modules/assets/generators.ts` | Claude writes Satori HTML, rendered to PNG with resvg; overflow is measured in pixels and a vision check catches clipped or wrong text, then it retries |
| Images     | `src/modules/ai/media.ts`          | gpt-image-2, falls back to Gemini image via OpenRouter                                                                                                  |
| Voiceovers | `src/modules/ai/media.ts`          | gpt-4o-mini-tts, falls back to gpt-audio-mini via OpenRouter                                                                                            |
| Ad copy    | `generators.ts`                    | Platform schemas with character limits enforced                                                                                                         |
| Credits    | `src/modules/accounts`             | Ledger with atomic spend, auto refund on failure                                                                                                        |
| Webhooks   | `src/modules/webhooks`             | `asset.ready`, `asset.failed`, `brand.created`, HMAC-SHA256 signed                                                                                      |
| Auth       | Clerk + API keys                   | Keys are hashed (sha256), dashboard-only management                                                                                                     |
| Storage    | `src/modules/storage`              | S3 when `S3_BUCKET` is set (S3 mock locally), local disk otherwise                                                                                      |
| DB         | Drizzle + Postgres                 | Docker locally, AWS RDS / Aurora in production                                                                                                          |

## Not built yet

Running ads (Meta, Google, TikTok, streaming TV), social posting, cold email and direct mail need platform accounts and app reviews. OAuth 2.1 for one-click MCP connectors in claude.ai and ChatGPT is next (Clerk can act as the OAuth server). For AWS production: RDS Postgres, an S3 bucket (with CloudFront for public file URLs), the app on ECS Fargate or App Runner with an IAM role, and SQS for generation jobs so they survive restarts.
