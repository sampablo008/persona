# WhatsApp AI Reply Assistant — Architecture

## System diagram

```
┌─────────────────────┐       ┌──────────────────────────┐
│  Next.js (Vercel)   │◄─────►│  Supabase                │
│  - Auth UI          │       │  - Postgres + RLS        │
│  - Chat inbox       │       │  - Auth                  │
│  - AI suggestions   │       │  - Realtime              │
│  - Persona settings │       │  - Storage (media)       │
└──────────┬──────────┘       │  - Edge Functions        │
           │                  └────────────┬─────────────┘
           │                               │
           │         ┌─────────────────────┘
           │         │
           ▼         ▼
┌──────────────────────────────────────────┐
│  WA Worker (Railway / Fly.io / VPS)      │
│  - Baileys multi-session                 │
│  - QR login, send/receive                │
│  - Writes messages via service role      │
└──────────────────────────────────────────┘
           │
           ▼
    WhatsApp servers
```

## What Supabase replaces

| Before | After |
|--------|-------|
| PostgreSQL (self-hosted) | Supabase Postgres |
| pgvector | Supabase `vector` extension |
| Clerk / NextAuth | Supabase Auth |
| S3 / R2 | Supabase Storage |
| Socket.IO (UI updates) | Supabase Realtime |
| Cron | `pg_cron` (Supabase) |

## What stays separate

| Component | Why |
|-----------|-----|
| WA Worker | Long-lived WebSocket to WhatsApp |
| Upstash Redis | Existing agent chat sessions (until migrated) |
| LLM APIs | Reply generation |

## Deployment split

| Service | Host | Notes |
|---------|------|-------|
| Next.js app | Vercel | Edge API routes + SSR |
| Supabase | Supabase Cloud | DB, auth, storage, realtime |
| WA Worker | Fly.io / Railway / VPS | Must stay running 24/7 |

## Environment variables

See root `.env.example` (Next.js) and `worker/.env.example` (worker).

## Phases

| Phase | Scope |
|-------|-------|
| 0 | Foundation (this doc, Supabase clients, worker scaffold) |
| 1 | Auth + profiles ✅ |
| 2 | DB schema (wa_* tables) ✅ |
| 3 | Baileys worker ✅ |
| 4 | Account management UI ✅ |
| 5 | Chat UI ✅ |
| 6 | AI reply suggestions ✅ |
| 7 | Voice/media (Whisper + vision) ✅ |
| 8 | Persona integration (RAG, defaults, preview) ✅ |
| 9 | Safety, limits, compliance ✅ |
| 10 | Polish, deploy docs, mobile UI, health checks ✅ |
