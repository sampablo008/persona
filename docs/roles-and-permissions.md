# Roles and permissions

## Roles

| Role | Set via | Home redirect |
|------|---------|---------------|
| `admin` | First profile in DB, or promoted at `/admin/users` | `/admin` |
| `user` | Default for new signups | `/inbox` |

Stored on `profiles.role`. RLS helper `is_admin()` gates admin-only tables.

## Admin can

- Create, edit, delete personas (`/admin/personas`, `POST/PATCH/DELETE /api/agents`)
- Manage users and roles (`/admin/users`)
- View suggestion usage (`/admin/usage`)
- Configure LLM provider keys (`/admin/providers`)
- Set workspace AI defaults (`/settings/ai` — model, PII redaction, daily cap)
- Use inbox and WhatsApp like any operator

## Users can

- Connect WhatsApp (`/accounts`)
- Use inbox: pick persona per chat, AI reply suggestions, send messages
- Set profile and **default persona** (`/settings/profile#default-persona`)
- Read persona list (`GET /api/agents`) but not mutate

## API restrictions

| Endpoint | User | Admin |
|----------|------|-------|
| `POST/PATCH/DELETE /api/agents` | 403 | OK |
| `PATCH /api/wa/settings` | `default_persona_id` only | All fields |
| `/api/admin/*` | 403 | OK |

## Suggestions and usage

- Cached in Redis: `wa:suggestion:chat:{chatId}`
- Usage recorded in `usage_daily` via `increment_suggestion_usage()` on each generation
- Admins see all users’ totals at `/admin/usage`

## Environment

- **Upstash**: token needs `SET` / `INCR` for cache and rate limits (app fails open if read-only)
- **Worker**: must run for WhatsApp sync; see [whatsapp-deploy.md](./whatsapp-deploy.md)
