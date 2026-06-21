-- Phase 2: WhatsApp + AI suggestion schema

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.wa_session_status as enum (
  'disconnected',
  'connecting',
  'qr_pending',
  'connected'
);

create type public.wa_message_type as enum (
  'text',
  'image',
  'audio',
  'video',
  'document',
  'sticker',
  'reaction',
  'other'
);

create type public.wa_message_status as enum (
  'pending',
  'sent',
  'delivered',
  'read',
  'failed'
);

-- ---------------------------------------------------------------------------
-- wa_accounts
-- ---------------------------------------------------------------------------

create table public.wa_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  phone text,
  display_name text,
  session_status public.wa_session_status not null default 'disconnected',
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index wa_accounts_user_id_idx on public.wa_accounts (user_id);

create or replace function public.user_owns_wa_account(account_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.wa_accounts
    where id = account_id
      and user_id = auth.uid()
  );
$$;

alter table public.wa_accounts enable row level security;

create policy "Users manage own wa_accounts"
  on public.wa_accounts
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- wa_sessions (Baileys creds — service role only, no user policies)
-- ---------------------------------------------------------------------------

create table public.wa_sessions (
  id uuid primary key default gen_random_uuid(),
  wa_account_id uuid not null unique references public.wa_accounts (id) on delete cascade,
  creds_encrypted text not null,
  keys_encrypted text,
  updated_at timestamptz not null default now()
);

alter table public.wa_sessions enable row level security;

-- No policies: only service role (bypasses RLS) can read/write session secrets.

-- ---------------------------------------------------------------------------
-- wa_contacts
-- ---------------------------------------------------------------------------

create table public.wa_contacts (
  id uuid primary key default gen_random_uuid(),
  wa_account_id uuid not null references public.wa_accounts (id) on delete cascade,
  jid text not null,
  name text,
  push_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (wa_account_id, jid)
);

create index wa_contacts_account_idx on public.wa_contacts (wa_account_id);

alter table public.wa_contacts enable row level security;

create policy "Users read own wa_contacts"
  on public.wa_contacts
  for select
  using (public.user_owns_wa_account(wa_account_id));

create policy "Users insert own wa_contacts"
  on public.wa_contacts
  for insert
  with check (public.user_owns_wa_account(wa_account_id));

create policy "Users update own wa_contacts"
  on public.wa_contacts
  for update
  using (public.user_owns_wa_account(wa_account_id))
  with check (public.user_owns_wa_account(wa_account_id));

create policy "Users delete own wa_contacts"
  on public.wa_contacts
  for delete
  using (public.user_owns_wa_account(wa_account_id));

-- ---------------------------------------------------------------------------
-- wa_chats
-- ---------------------------------------------------------------------------

create table public.wa_chats (
  id uuid primary key default gen_random_uuid(),
  wa_account_id uuid not null references public.wa_accounts (id) on delete cascade,
  jid text not null,
  is_group boolean not null default false,
  title text,
  unread_count integer not null default 0,
  last_message_at timestamptz,
  last_message_preview text,
  persona_id text,
  ai_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (wa_account_id, jid)
);

create index wa_chats_account_last_msg_idx
  on public.wa_chats (wa_account_id, last_message_at desc nulls last);

create or replace function public.user_owns_wa_chat(chat_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.wa_chats c
    join public.wa_accounts a on a.id = c.wa_account_id
    where c.id = chat_id
      and a.user_id = auth.uid()
  );
$$;

alter table public.wa_chats enable row level security;

create policy "Users manage own wa_chats"
  on public.wa_chats
  for all
  using (public.user_owns_wa_account(wa_account_id))
  with check (public.user_owns_wa_account(wa_account_id));

-- ---------------------------------------------------------------------------
-- wa_messages
-- ---------------------------------------------------------------------------

create table public.wa_messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.wa_chats (id) on delete cascade,
  wa_message_id text not null,
  from_me boolean not null default false,
  body text,
  media_url text,
  media_mime text,
  message_type public.wa_message_type not null default 'text',
  quoted_wa_message_id text,
  timestamp timestamptz not null,
  status public.wa_message_status not null default 'sent',
  transcript text,
  created_at timestamptz not null default now(),
  unique (chat_id, wa_message_id)
);

create index wa_messages_chat_timestamp_idx
  on public.wa_messages (chat_id, timestamp desc);

create index wa_messages_wa_id_idx on public.wa_messages (wa_message_id);

alter table public.wa_messages enable row level security;

create policy "Users read own wa_messages"
  on public.wa_messages
  for select
  using (public.user_owns_wa_chat(chat_id));

create policy "Users update own wa_messages"
  on public.wa_messages
  for update
  using (public.user_owns_wa_chat(chat_id))
  with check (public.user_owns_wa_chat(chat_id));

-- Inserts/deletes: worker via service role only (no user insert policy).

-- ---------------------------------------------------------------------------
-- ai_suggestions
-- ---------------------------------------------------------------------------

create table public.ai_suggestions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null unique references public.wa_messages (id) on delete cascade,
  suggestions jsonb not null default '[]'::jsonb,
  model text,
  selected_index integer,
  created_at timestamptz not null default now()
);

create index ai_suggestions_message_idx on public.ai_suggestions (message_id);

alter table public.ai_suggestions enable row level security;

create policy "Users read own ai_suggestions"
  on public.ai_suggestions
  for select
  using (
    exists (
      select 1
      from public.wa_messages m
      where m.id = message_id
        and public.user_owns_wa_chat(m.chat_id)
    )
  );

create policy "Users update own ai_suggestions"
  on public.ai_suggestions
  for update
  using (
    exists (
      select 1
      from public.wa_messages m
      where m.id = message_id
        and public.user_owns_wa_chat(m.chat_id)
    )
  )
  with check (
    exists (
      select 1
      from public.wa_messages m
      where m.id = message_id
        and public.user_owns_wa_chat(m.chat_id)
    )
  );

-- ---------------------------------------------------------------------------
-- ai_settings (per-user defaults for reply generation)
-- ---------------------------------------------------------------------------

create table public.ai_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  default_persona_id text,
  model text,
  temperature real,
  language text default 'en',
  tone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.ai_settings enable row level security;

create policy "Users manage own ai_settings"
  on public.ai_settings
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger wa_accounts_updated_at
  before update on public.wa_accounts
  for each row execute function public.set_updated_at();

create trigger wa_contacts_updated_at
  before update on public.wa_contacts
  for each row execute function public.set_updated_at();

create trigger wa_chats_updated_at
  before update on public.wa_chats
  for each row execute function public.set_updated_at();

create trigger wa_sessions_updated_at
  before update on public.wa_sessions
  for each row execute function public.set_updated_at();

create trigger ai_settings_updated_at
  before update on public.ai_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

alter table public.wa_chats replica identity full;
alter table public.wa_messages replica identity full;
alter table public.ai_suggestions replica identity full;

alter publication supabase_realtime add table public.wa_chats;
alter publication supabase_realtime add table public.wa_messages;
alter publication supabase_realtime add table public.ai_suggestions;
