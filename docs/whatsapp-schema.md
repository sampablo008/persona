# WhatsApp Database Schema (Phase 2)

## Tables

| Table | Purpose |
|-------|---------|
| `wa_accounts` | Linked WhatsApp numbers per user |
| `wa_sessions` | Encrypted Baileys creds (service role only) |
| `wa_contacts` | Synced contact list per account |
| `wa_chats` | Conversations (1:1 or group) |
| `wa_messages` | Message history |
| `ai_suggestions` | *(deprecated — stored in Redis)* |
| `ai_settings` | Per-user defaults (persona, model, tone) |

## Entity relationships

```
auth.users
  ├── profiles
  ├── wa_accounts
  │     ├── wa_sessions (1:1, encrypted)
  │     ├── wa_contacts
  │     └── wa_chats
  │           └── wa_messages
  │                 └── Redis: wa:suggestion:chat:{chatId}
  └── ai_settings
```

## RLS summary

- Users can only access rows tied to their `wa_accounts.user_id`.
- `wa_sessions` has **no user policies** — worker uses service role.
- `wa_messages` inserts are **worker-only** (no user insert policy).
- **AI suggestions** — one reply per chat in Redis (`wa:suggestion:chat:{chatId}`, 7-day TTL); summarizes context + latest inbound message.

## Realtime (enabled)

- `wa_chats` — inbox updates
- `wa_messages` — live messages
- Reply suggestion loads via `/api/wa/chats/:id/suggestions` when the latest inbound message changes

## Apply migration

```bash
supabase db push
# or run supabase/migrations/20260521000002_whatsapp_schema.sql in SQL editor
```
