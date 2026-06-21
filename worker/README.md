# WhatsApp Worker

Long-running Node process for Baileys WhatsApp sessions. Supabase cannot host persistent WebSocket connections, so this runs separately from the Next.js app.

## Phase 3 (current)

- Multi-account Baileys sessions (encrypted creds in Supabase)
- QR connect via `POST /accounts/:id/connect` + `GET /accounts/:id/qr`
- Auto-reconnect on disconnect
- Sync messages, contacts, chats → Supabase
- Send messages + mark chats read

### HTTP API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check (no auth) |
| POST | `/accounts/:id/connect` | Start / restore session |
| GET | `/accounts/:id/qr` | QR data URL when pairing |
| GET | `/accounts/:id/status` | Connection status |
| POST | `/accounts/:id/disconnect` | Logout |
| POST | `/accounts/:id/send` | `{ jid, text }` |
| POST | `/accounts/:id/read` | `{ jid }` — clear unread |

Auth: `Authorization: Bearer $WA_WORKER_SECRET` (if set).

## Setup

```bash
cd worker
cp .env.example .env
pnpm install
pnpm dev
```

## Hosting

Deploy to **Railway**, **Fly.io**, or a **VPS** with:

- Always-on process (not serverless)
- Persistent disk optional (session creds live in Supabase)
- Outbound HTTPS to Supabase + WhatsApp servers

Recommended: Fly.io `fly deploy` with `min_machines_running = 1`.
