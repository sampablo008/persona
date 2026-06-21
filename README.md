# Persona — Sales Agent Platform

Configurable AI sales agents with persona, goals, multi-provider LLM support, Redis-backed session memory, and admin UI.

## Stack

- Next.js 16 (App Router, Edge API routes)
- Vercel AI SDK v6
- Upstash Redis
- **Supabase** (Postgres, Auth, Realtime, Storage — WhatsApp module)
- Tailwind CSS v4
- Zod

## Prerequisites

- Node.js 20+
- pnpm 9+
- [Upstash Redis](https://upstash.com) database
- At least one LLM provider API key (OpenAI, Anthropic, or Google)

## Setup

1. **Install dependencies**

```bash
pnpm install
```

2. **Configure environment**

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
|----------|----------|-------------|
| `UPSTASH_REDIS_REST_URL` | Yes | Upstash REST URL |
| `UPSTASH_REDIS_REST_TOKEN` | Yes | Upstash REST token |
| `OPENAI_API_KEY` | If using OpenAI agents | OpenAI API key |
| `ANTHROPIC_API_KEY` | If using Anthropic agents | Anthropic API key |
| `GOOGLE_GENERATIVE_AI_API_KEY` | If using Google agents | Google AI API key |
| `NEXT_PUBLIC_APP_URL` | Yes | App URL (e.g. `http://localhost:3000`) |
| `NEXT_PUBLIC_SUPABASE_URL` | For WhatsApp | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For WhatsApp | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | For WhatsApp | Service role (server only, never expose to client) |
| `WA_WORKER_URL` | Phase 3+ | WhatsApp worker base URL |
| `WA_WORKER_SECRET` | Phase 3+ | Shared secret between app and worker |
| `WA_SESSION_ENCRYPTION_KEY` | Phase 3+ | 64-char hex key for Baileys cred encryption |

3. **Supabase (WhatsApp module)**

Create a project at [supabase.com](https://supabase.com), then:

```bash
# Install Supabase CLI (optional, for migrations)
npm i -g supabase

# Link and push migrations
supabase link --project-ref <your-ref>
supabase db push
```

Or run `supabase/migrations/20260521000000_enable_extensions.sql` in the SQL editor.

Verify connection:

```bash
curl http://localhost:3000/api/health/supabase
# → {"ok":true,"configured":true}
```

See [docs/whatsapp-architecture.md](docs/whatsapp-architecture.md) for the full phased plan. Role matrix: [docs/roles-and-permissions.md](docs/roles-and-permissions.md).

**Auth (Phase 1):** Enable Email provider in Supabase → Authentication → Providers. For Google OAuth, add Google credentials and set redirect URL to `http://localhost:3000/auth/callback` (and your production URL). Run the profiles migration (`20260521000001_profiles.sql`). `/admin` and `/settings` require sign-in when Supabase is configured.

**WhatsApp schema (Phase 2):** Run `20260521000002_whatsapp_schema.sql` (via `supabase db push`). See [docs/whatsapp-schema.md](docs/whatsapp-schema.md) for table reference.

**WhatsApp worker (Phase 3):** Run the worker separately (`cd worker && pnpm dev`). Set `WA_WORKER_URL`, `WA_WORKER_SECRET`, and `WA_SESSION_ENCRYPTION_KEY` (generate with `openssl rand -hex 32`) in both `.env.local` and `worker/.env`. Next.js proxies via `/api/wa/accounts/*`.

**Media (Phase 7):** Run migration `20260521000003_wa_media_storage.sql` to create the `wa-media` storage bucket. Add `OPENAI_API_KEY` to `worker/.env` for voice transcription (Whisper) and image descriptions.

**Persona (Phase 8):** Run `20260521000004_persona_integration.sql` for account/chat persona defaults.

**Safety (Phase 9):** Run `20260521000005_safety.sql` for archive, PII redaction settings, audit log, and rate limits.

**Deploy:** See [docs/whatsapp-deploy.md](docs/whatsapp-deploy.md) for Vercel + worker hosting.

4. **Run locally**

```bash
pnpm dev
```

5. **Verify**

```bash
curl http://localhost:3000/api/health
# → {"ok":true}

pnpm test:repos   # Redis read/write smoke test
```

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start dev server |
| `pnpm build` | Production build |
| `pnpm start` | Start production server |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript check |
| `pnpm test:repos` | Manual Redis repository test |
| `pnpm smoke:health` | Smoke-test Redis, Supabase, WA worker health |
| `pnpm seed:users` | Create dev users in Supabase Auth (requires service role key) |

## Architecture

Layered design — no layer skipping:

```
UI → API route → Controller → Service → Repository → Redis
```

## Features

- **Multi-provider LLM** — OpenAI, Anthropic, Google per agent
- **Communication style** — Admin controls tone, slang, emojis, reply length, pacing, and custom phrases per agent
- **Session memory** — Legacy web-chat sessions in Redis (optional)
- **WhatsApp inbox** — Chat-level AI reply suggestions (Redis cache, 7-day TTL)
- **Rate limiting** — Daily suggestion caps and per-user Redis counters
- **Content safety** — System prompt guardrails; AI disclosure required
- **Structured logging** — JSON logs for tool calls, errors, chat events

## Routes

### App (role-aware)

| Path | Who | Description |
|------|-----|-------------|
| `/` | All | Redirects admins → `/admin`, users → `/inbox` |
| `/admin` | Admin | Overview, usage, users |
| `/admin/personas` | Admin | Persona library (create / edit) |
| `/admin/users` | Admin | Promote / demote roles |
| `/admin/usage` | Admin | Per-user AI suggestion usage |
| `/admin/providers` | Admin | LLM provider keys |
| `/inbox` | All | WhatsApp inbox + chat-level AI reply suggestion |
| `/accounts` | All | Connect WhatsApp numbers (QR) |
| `/settings/profile` | All | Profile; users set default persona here |
| `/settings/ai` | Admin | Workspace AI defaults (model, caps, PII) |
| `/login`, `/signup`, `/forgot-password` | — | Auth |

First signed-up user becomes **admin** when no admin exists (`profiles.role`).

### API

| Path | Description |
|------|-------------|
| `/api/health` | Redis health check |
| `/api/health/supabase` | Supabase connectivity |
| `/api/health/wa-worker` | WhatsApp worker reachability |
| `/api/agents` | Persona list; create/update/delete (admin only for mutations) |
| `/api/agents/[id]` | Persona get / update / delete |
| `/api/admin/overview`, `/users`, `/usage` | Admin dashboards |
| `/api/profile` | Get / update profile (includes `role`) |
| `/api/wa/accounts` | List / create WhatsApp accounts |
| `/api/wa/chats/[chatId]/suggestions` | Chat-level reply suggestion (Redis cache) |
| `/api/wa/chats/[chatId]/settings` | AI toggle + persona per chat |
| `/api/wa/settings` | Default persona; full AI settings (admin only) |
| `/api/wa/usage` | Daily suggestion usage and limits |

## Deploy to Vercel

1. Push the repo to GitHub.
2. [Import the project](https://vercel.com/new) in Vercel.
3. Set **all** environment variables from `.env.example` in Project Settings → Environment Variables.
4. Deploy. Vercel auto-detects Next.js.
5. **Smoke test production:**

```bash
curl https://YOUR_APP.vercel.app/api/health
```

6. Sign in, open `/admin/personas` to create a persona, connect WhatsApp at `/accounts`, then use `/inbox`.

### Vercel notes

- Edge runtime is used for API routes (compatible with Upstash HTTP Redis).
- Add Upstash via the [Vercel Marketplace](https://vercel.com/marketplace/upstash) to auto-inject Redis env vars.
- Check **Functions → Logs** for structured JSON logs (tool calls, errors).

## Local production build

```bash
pnpm build
pnpm start
```

## License

Private — all rights reserved.
