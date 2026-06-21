# WhatsApp module — deployment guide

## Architecture recap

| Component | Host | Must run 24/7? |
|-----------|------|----------------|
| Next.js app | Vercel | No (serverless) |
| Supabase | Supabase Cloud | Yes (managed) |
| WA Worker | Fly.io / Railway / VPS | **Yes** |

The worker holds Baileys WebSocket sessions. If it stops, WhatsApp disconnects until restart.

---

## 1. Supabase

1. Create a project and run all migrations:

```bash
supabase link --project-ref <ref>
supabase db push
```

Migrations (in order):

- `20260521000000_enable_extensions.sql`
- `20260521000001_profiles.sql`
- `20260521000002_whatsapp_schema.sql`
- `20260521000003_wa_media_storage.sql`
- `20260521000004_persona_integration.sql`
- `20260521000005_safety.sql`
- `20260521000006_ai_suggestions_insert_policy.sql` (legacy; suggestions now use Redis)
- `20260521000007_roles_and_usage.sql` (admin/user roles, `usage_daily`)

2. **Auth** — Enable Email and/or Google. Redirect URLs:
   - `https://YOUR_APP/auth/callback`
   - `http://localhost:3000/auth/callback` (dev)

3. **Realtime** — Enabled by default; ensure `wa_messages` and `wa_chats` are in the publication (migration handles schema).

4. **Storage** — `wa-media` bucket is created by migration `20260521000003`.

---

## 2. Next.js (Vercel)

Set environment variables (Production + Preview):

| Variable | Required for WA |
|----------|-----------------|
| `UPSTASH_REDIS_REST_URL` | Yes (rate limits + agents) |
| `UPSTASH_REDIS_REST_TOKEN` | Yes |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes |
| `WA_WORKER_URL` | Yes — public URL of worker |
| `WA_WORKER_SECRET` | Yes — same as worker |
| `OPENAI_API_KEY` | For suggestions + enrich API |
| LLM keys | Per agent provider |

Deploy, then verify:

```bash
pnpm smoke:health -- https://YOUR_APP.vercel.app
```

---

## 3. WA Worker

### Generate secrets

```bash
openssl rand -hex 32   # WA_SESSION_ENCRYPTION_KEY (64 hex chars)
openssl rand -base64 32   # WA_WORKER_SECRET
```

### Environment (`worker/.env`)

```
WA_WORKER_PORT=4001
WA_WORKER_SECRET=<same as Vercel>
SUPABASE_URL=<project url>
SUPABASE_SERVICE_ROLE_KEY=<service role>
WA_SESSION_ENCRYPTION_KEY=<64 hex>
OPENAI_API_KEY=<for Whisper/vision>
```

### Docker (Fly.io / Railway)

```bash
cd worker
docker build -t persona-wa-worker .
docker run -p 4001:4001 --env-file .env persona-wa-worker
```

**Fly.io example:**

```bash
fly launch --name persona-wa-worker --internal-port 4001
fly secrets set WA_WORKER_SECRET=... SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... WA_SESSION_ENCRYPTION_KEY=... OPENAI_API_KEY=...
fly deploy
```

Set `WA_WORKER_URL=https://persona-wa-worker.fly.dev` on Vercel.

### Health check

```bash
curl https://YOUR_WORKER/health
# → {"ok":true,"service":"persona-wa-worker"}

curl https://YOUR_APP/api/health/wa-worker
# → {"ok":true,"configured":true,"worker":{...}}
```

---

## 4. Post-deploy smoke test

1. Sign up / log in at `/login`
2. `/accounts` — accept ToS, add account, scan QR
3. Send a test message to the linked number from another phone
4. `/inbox` — message appears; AI suggestions generate
5. Send a reply from the composer

---

## 5. Operations

- **Worker restarts** — Baileys sessions persist in `wa_sessions` (encrypted). Worker reconnects on boot.
- **Rate limits** — 20 sends/min/account; daily AI cap per user (see `/settings/ai`)
- **Logs** — Vercel function logs (Next.js); worker stdout (Fly/Railway)
- **Backups** — Supabase point-in-time recovery on paid plans

---

## Troubleshooting

| Symptom | Check |
|---------|--------|
| QR never appears | Worker running? `WA_WORKER_URL` correct? Secret matches? |
| Messages not syncing | Worker logs; Supabase service role key |
| Suggestions fail | LLM API keys in Vercel; daily cap in `/api/wa/usage` |
| Media stuck | `OPENAI_API_KEY` on worker; `wa-media` bucket exists |
| 429 on send | Rate limit — wait 60s or lower volume |
