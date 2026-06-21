-- Phase 0: required Postgres extensions for WhatsApp + AI features
-- Run via Supabase CLI (`supabase db push`) or SQL editor in the dashboard.

create extension if not exists "uuid-ossp" with schema extensions;
create extension if not exists "pgcrypto" with schema extensions;
create extension if not exists "vector" with schema extensions;

-- pg_cron: enable in Dashboard → Database → Extensions if this fails on your plan.
-- Used later for worker health checks and scheduled jobs.
create extension if not exists "pg_cron" with schema extensions;
