-- Phase 9: safety, limits, compliance

alter table public.wa_chats
  add column if not exists is_archived boolean not null default false;

alter table public.ai_settings
  add column if not exists redact_pii boolean not null default true,
  add column if not exists daily_suggestion_cap integer not null default 200;

create table public.wa_audit_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  action text not null,
  resource_type text,
  resource_id text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index wa_audit_log_user_created_idx
  on public.wa_audit_log (user_id, created_at desc);

alter table public.wa_audit_log enable row level security;

create policy "Users read own audit log"
  on public.wa_audit_log
  for select
  using (auth.uid() = user_id);

-- Inserts via service role / security definer only
create policy "Users insert own audit log"
  on public.wa_audit_log
  for insert
  with check (auth.uid() = user_id);
