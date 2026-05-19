# Implementation Plan — Sales Agent Platform

Configurable AI sales agent. Persona + goal set in admin. Swap LLM provider per agent (OpenAI / Anthropic / Gemini). Each chat session keeps memory in Redis.

---

## Stack

| Layer | Pick |
|---|---|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript strict |
| Styling | Tailwind CSS |
| Validation | Zod |
| AI SDK | Vercel AI SDK v5 (`ai`, `@ai-sdk/react`) |
| Providers | `@ai-sdk/openai`, `@ai-sdk/anthropic`, `@ai-sdk/google` |
| Memory | Upstash Redis (HTTP, edge-safe) |
| Auth | None v1. Clerk later. |
| DB | Redis only v1. Postgres later if analytics. |

---

## Architecture (layer-based)

```
Client (ChatWidget, AgentForm)
        │
        ▼
Route handler  (app/api/.../route.ts)
        │
        ▼
Controller     (parse req, call service, format res)
        │
        ▼
Service        (business logic — chat orchestration, prompt compose)
        │
        ▼
Repository     (Redis I/O only)
        │
        ▼
Redis (Upstash)
```

No layer skip. Controller never touch Redis. Repo never touch HTTP.

---

## Redis key layout

| Key | Type | Purpose |
|---|---|---|
| `agent:{id}` | hash / JSON string | Agent config (name, persona, goal, provider, model, tools) |
| `agents:index` | set | All agent IDs |
| `session:{id}:meta` | JSON string | `{ agentId, createdAt }` |
| `session:{id}:messages` | list | Messages, newest LPUSH → LRANGE to read |
| `lead:{id}` | JSON string | Lead capture data |
| `agent:{id}:leads` | list | Lead IDs per agent |

TTL: sessions expire 30 days. Agents + leads no TTL.

---

## Environment variables

```
# Redis
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# Providers (set what you use)
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
GOOGLE_GENERATIVE_AI_API_KEY=

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

All env validated via `src/lib/env.ts` with Zod. Fail fast at boot.

---

## Phases

Small bites. Each phase one clear deliverable. Build bottom-up — schemas first, UI last. Each phase must run / typecheck before next.

---

### Phase 1 — Bootstrap

Project run. Tailwind work. Env validate. Redis ping return ok.

- [ ] Task 1.1 — Init Next.js — `npx create-next-app@latest` with TS, Tailwind, App Router, `src/` dir, `@/*` alias
- [ ] Task 1.2 — Strict TS — `tsconfig.json` enable `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`
- [ ] Task 1.3 — Install deps — `ai @ai-sdk/react @ai-sdk/openai @ai-sdk/anthropic @ai-sdk/google @upstash/redis zod nanoid`
- [ ] Task 1.4 — Install dev deps — `prettier eslint-config-prettier @types/node`
- [ ] Task 1.5 — Env schema — `src/schemas/env.ts` Zod schema for all env vars
- [ ] Task 1.6 — Env loader — `src/lib/env.ts` parse `process.env`, throw on miss, export typed object
- [ ] Task 1.7 — Redis client — `src/lib/redis.ts` Upstash Redis singleton from validated env
- [ ] Task 1.8 — Health route — `src/app/api/health/route.ts` ping Redis, return `{ ok: true }`
- [ ] Task 1.9 — `.env.example` — list all keys with placeholders
- [ ] Task 1.10 — Verify — `pnpm dev` runs, `/api/health` returns ok

**Exit:** App boots. Redis reachable. Env typed.

---

### Phase 2 — Domain schemas + types

All shapes defined in one place. Zod source of truth. Types inferred.

- [ ] Task 2.1 — Agent schema — `src/schemas/agent.ts`
  - Fields: `id`, `name`, `persona` (string, max 4000), `goal` (string, max 1000), `provider` (enum: `openai|anthropic|google`), `model` (string), `temperature` (0–2, default 0.7), `tools` (array of enum), `greeting` (string), `createdAt`, `updatedAt`
  - Export `AgentSchema`, `CreateAgentSchema` (omit id/timestamps), `UpdateAgentSchema` (partial)
  - Export `Agent = z.infer<typeof AgentSchema>`
- [ ] Task 2.2 — Message schema — `src/schemas/message.ts`
  - Fields: `id`, `role` (`user|assistant|tool`), `content` (string), `toolCalls` (optional), `createdAt`
- [ ] Task 2.3 — Session schema — `src/schemas/session.ts`
  - Fields: `id`, `agentId`, `createdAt`, `lastActiveAt`
- [ ] Task 2.4 — Lead schema — `src/schemas/lead.ts`
  - Fields: `id`, `agentId`, `sessionId`, `name`, `email`, `phone` (optional), `notes`, `createdAt`
- [ ] Task 2.5 — Chat request schema — `src/schemas/chat.ts`
  - Body shape for `/api/chat` — `{ agentId, sessionId, messages: UIMessage[] }`
- [ ] Task 2.6 — Provider/tool enums — `src/schemas/enums.ts`
  - `ProviderEnum = z.enum(['openai','anthropic','google'])`
  - `ToolEnum = z.enum(['capture_lead','book_meeting','escalate_to_human'])`

**Exit:** All schemas compile. Types inferred and exported.

---

### Phase 3 — Repository layer

Redis-only code. No business logic. Just read/write.

- [ ] Task 3.1 — Agent repo — `src/repositories/agentRepo.ts`
  - `create(input)` — generate id (nanoid), set `agent:{id}` JSON, SADD `agents:index`
  - `get(id)` — get + parse with `AgentSchema`
  - `list()` — SMEMBERS `agents:index` → MGET all → parse array
  - `update(id, patch)` — get → merge → set
  - `remove(id)` — DEL `agent:{id}`, SREM from index
- [ ] Task 3.2 — Session repo — `src/repositories/sessionRepo.ts`
  - `create(agentId)` — new session id, set `session:{id}:meta`, 30d TTL
  - `getMeta(id)` — get meta, parse
  - `appendMessage(sessionId, message)` — RPUSH to `session:{id}:messages`, bump TTL
  - `getMessages(sessionId, limit=50)` — LRANGE 0 to limit, parse each
  - `touch(sessionId)` — EXPIRE refresh TTL
- [ ] Task 3.3 — Lead repo — `src/repositories/leadRepo.ts`
  - `create(input)` — set `lead:{id}`, RPUSH to `agent:{agentId}:leads`
  - `listByAgent(agentId)` — LRANGE, MGET, parse
- [ ] Task 3.4 — Repo tests (manual) — script in `scripts/test-repos.ts`, run with `tsx` to verify Redis writes work

**Exit:** Can create/read agent + session + lead from Redis manually.

---

### Phase 4 — AI orchestration lib

Provider abstraction + prompt composer + tools. No HTTP yet.

- [ ] Task 4.1 — Provider factory — `src/lib/providers.ts`
  - `getModel(provider, model)` — switch on provider, return AI SDK model instance
  - Throw on unknown provider
  - Map default models per provider (e.g. `gpt-4o-mini`, `claude-sonnet-4-6`, `gemini-2.5-flash`) — verify current names against provider docs at build time
- [ ] Task 4.2 — Prompt composer — `src/services/promptService.ts`
  - `composeSystemPrompt(agent)` — returns string
  - Sections in order: identity (name + persona) → objective (goal) → tool guidance → guardrails (never deceive about being AI, always disclose if asked, never claim to be human, no medical/legal/financial advice, escalate edge cases)
  - Pure function, easy to test
- [ ] Task 4.3 — Tool definitions — `src/services/toolService.ts`
  - `buildTools(agent, ctx)` — returns AI SDK tool record
  - `capture_lead` — input Zod schema, execute calls `leadRepo.create`
  - `book_meeting` — placeholder, returns instructions (real cal integration v2)
  - `escalate_to_human` — sets session flag, returns handoff message
  - Filter by `agent.tools` so admin can disable per agent

**Exit:** Can call `getModel('anthropic', 'claude-sonnet-4-6')` and get a working model.

---

### Phase 5 — Service layer

Business logic. Glue repos + lib together.

- [ ] Task 5.1 — Agent service — `src/services/agentService.ts`
  - `createAgent(input)` — validate with `CreateAgentSchema`, call `agentRepo.create`
  - `listAgents()`, `getAgent(id)`, `updateAgent(id, patch)`, `deleteAgent(id)`
- [ ] Task 5.2 — Session service — `src/services/sessionService.ts`
  - `getOrCreateSession(sessionId, agentId)` — if id given and exists return it, else create
- [ ] Task 5.3 — Chat service — `src/services/chatService.ts`
  - `streamReply({ agentId, sessionId, uiMessages })`
  - Steps inside:
    1. `agentRepo.get(agentId)` → throw if missing
    2. `sessionService.getOrCreateSession`
    3. `promptService.composeSystemPrompt(agent)`
    4. `providers.getModel(agent.provider, agent.model)`
    5. `toolService.buildTools(agent, { sessionId, agentId })`
    6. `convertToModelMessages(uiMessages)` then `streamText({ model, system, messages, tools, temperature: agent.temperature })`
    7. `onFinish` callback → persist last user msg + assistant msg via `sessionRepo.appendMessage`
    8. Return `result.toUIMessageStreamResponse()`
- [ ] Task 5.4 — Lead service — `src/services/leadService.ts`
  - `captureLead(input)` — validate, call `leadRepo.create`
  - `listLeads(agentId)` — call `leadRepo.listByAgent`

**Exit:** Services tested in isolation via script. Stream comes back when called directly.

---

### Phase 6 — Controllers + API routes

HTTP edge. Parse request, call service, return response. Errors → status codes.

- [ ] Task 6.1 — Chat controller — `src/controllers/chatController.ts`
  - `stream(req)` — parse body with `ChatRequestSchema`, call `chatService.streamReply`, return stream response
- [ ] Task 6.2 — Chat route — `src/app/api/chat/route.ts`
  - `POST` → `chatController.stream(req)`
  - `export const runtime = 'edge'` if Upstash works edge (it does)
- [ ] Task 6.3 — Agent controller — `src/controllers/agentController.ts`
  - `list()`, `create(req)`, `get(id)`, `update(id, req)`, `remove(id)`
- [ ] Task 6.4 — Agent routes
  - `src/app/api/agents/route.ts` — `GET` list, `POST` create
  - `src/app/api/agents/[id]/route.ts` — `GET`, `PATCH`, `DELETE`
- [ ] Task 6.5 — Lead controller + routes
  - `src/controllers/leadController.ts` — `list(agentId)`, `create(req)`
  - `src/app/api/leads/route.ts` — `GET ?agentId=...`, `POST`
- [ ] Task 6.6 — Error helper — `src/lib/apiError.ts`
  - `handleError(err)` → maps `ZodError` → 400, custom `NotFoundError` → 404, else 500
  - Used in every controller catch block

**Exit:** All endpoints respond. Test via `curl` / Postman. Chat streams when posting valid body.

---

### Phase 7 — Admin UI

Manage agents. List + create + edit + delete + see leads.

- [ ] Task 7.1 — Root layout — `src/app/layout.tsx`
  - Inter font, Tailwind base, simple nav (Home / Admin / Chat)
- [ ] Task 7.2 — Landing — `src/app/page.tsx`
  - List agents, link to chat page per agent, link to admin
- [ ] Task 7.3 — `useAgents` hook — `src/hooks/useAgents.ts`
  - Fetch from `/api/agents`, return `{ data, isLoading, refetch }`
  - Plain fetch + useState v1 (no TanStack Query yet)
- [ ] Task 7.4 — Agent list component — `src/components/AgentList.tsx`
  - Table: name, provider, model, # leads, edit, chat, delete
- [ ] Task 7.5 — Agent form component — `src/components/AgentForm.tsx`
  - Fields per `AgentSchema`: name input, persona textarea (multiline, char count), goal textarea, provider select, model select (dependent on provider), temperature slider, tools checkboxes, greeting input
  - Client-side validate with `AgentSchema.safeParse`
  - Submit → POST or PATCH depending on mode
- [ ] Task 7.6 — Admin list page — `src/app/admin/page.tsx`
  - Renders `AgentList`, "New agent" button
- [ ] Task 7.7 — New agent page — `src/app/admin/agents/new/page.tsx`
  - `AgentForm` mode="create"
- [ ] Task 7.8 — Edit agent page — `src/app/admin/agents/[id]/page.tsx`
  - Fetch agent, `AgentForm` mode="edit", show leads list below

**Exit:** Admin can create agent → edit it → delete it → all persisted in Redis.

---

### Phase 8 — Chat UI

Visitor chat with agent. Streams. Persists.

- [ ] Task 8.1 — Chat widget — `src/components/ChatWidget.tsx`
  - `'use client'`
  - `useChat({ transport: new DefaultChatTransport({ api: '/api/chat', body: { agentId, sessionId } }) })`
  - Render messages, input, send button, AI-disclosure banner top
  - Auto-scroll to bottom on new message
  - Session id from `localStorage` keyed by agentId (so refresh keeps thread)
- [ ] Task 8.2 — Chat page — `src/app/chat/[agentId]/page.tsx`
  - Server component fetch agent (greeting + name)
  - Render `<ChatWidget agentId greeting agentName />`
  - Title with agent name + "AI assistant" suffix
- [ ] Task 8.3 — Empty state — when no messages yet, show greeting from agent config

**Exit:** End-to-end: open chat URL → type message → reply streams in → refresh page → history still there from Redis.

---

### Phase 9 — Polish + docs

Ship-ready.

- [ ] Task 9.1 — `README.md` — setup steps, env vars, deploy to Vercel notes
- [ ] Task 9.2 — Loading + error states — every async UI shows loading skeleton and error toast
- [ ] Task 9.3 — Rate limit — `src/lib/rateLimit.ts` simple Redis-based limiter on `/api/chat` (e.g. 30 msg/min per session)
- [ ] Task 9.4 — Content safety — system prompt guardrail audit; refuse to claim being human; AI disclosure when asked
- [ ] Task 9.5 — Logging — `src/lib/logger.ts` thin wrapper, log all tool calls + errors
- [ ] Task 9.6 — Lint pass — `pnpm lint && pnpm tsc --noEmit` clean
- [ ] Task 9.7 — Deploy — push to Vercel, set env, smoke-test prod URL

**Exit:** Deployed. Working. Documented.

---

## Out of scope v1 (note for v2)

- Auth (Clerk / NextAuth)
- Postgres for analytics + conversion funnel
- Embeddable widget script (iframe + script tag)
- RAG / product knowledge base (pgvector)
- Real calendar integration (Cal.com OAuth)
- CRM push (HubSpot / Salesforce)
- A/B test runner across providers
- Multi-tenant (org → users → agents)
- Streaming tool UI (show tool call animations)

---

## Progress tracker

Update after every task. `[x]` done, `[ ]` pending. Append modified files inline.

```
## Progress Tracker

### Phase 1: Bootstrap
- [ ] Task 1.1 — pending
- [ ] Task 1.2 — pending
...

**Files touched:**
(none yet)
```

---

**Confirm phases + tasks. Or change scope. Then build Phase 1.**
