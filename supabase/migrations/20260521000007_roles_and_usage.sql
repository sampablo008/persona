-- Roles (admin / user) + daily suggestion usage rollup

alter table public.profiles
  add column if not exists role text not null default 'user'
  check (role in ('admin', 'user'));

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- First profile becomes admin if none exists yet
update public.profiles
set role = 'admin'
where id = (
  select id from public.profiles
  order by created_at asc
  limit 1
)
and not exists (select 1 from public.profiles where role = 'admin');

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_role text := 'user';
begin
  if not exists (select 1 from public.profiles where role = 'admin') then
    new_role := 'admin';
  end if;

  insert into public.profiles (id, email, full_name, avatar_url, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url',
    new_role
  );
  return new;
end;
$$;

create policy "Admins read all profiles"
  on public.profiles
  for select
  using (public.is_admin());

create policy "Admins update profiles"
  on public.profiles
  for update
  using (public.is_admin())
  with check (public.is_admin());

-- Daily suggestion usage per user
create table public.usage_daily (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default (current_date),
  suggestions_count integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

create index usage_daily_day_idx on public.usage_daily (day desc);

alter table public.usage_daily enable row level security;

create policy "Users read own usage"
  on public.usage_daily
  for select
  using (auth.uid() = user_id);

create policy "Admins read all usage"
  on public.usage_daily
  for select
  using (public.is_admin());

create or replace function public.increment_suggestion_usage(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user_id is distinct from auth.uid() and not public.is_admin() then
    raise exception 'forbidden';
  end if;

  insert into public.usage_daily (user_id, day, suggestions_count)
  values (p_user_id, current_date, 1)
  on conflict (user_id, day)
  do update set
    suggestions_count = public.usage_daily.suggestions_count + 1,
    updated_at = now();
end;
$$;

grant execute on function public.increment_suggestion_usage(uuid) to authenticated;

create policy "Admins read all audit log"
  on public.wa_audit_log
  for select
  using (public.is_admin());
