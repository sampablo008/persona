-- Phase 8: persona defaults per account + track persona on suggestions

alter table public.wa_accounts
  add column if not exists default_persona_id text;

alter table public.ai_suggestions
  add column if not exists persona_id text,
  add column if not exists persona_name text;
