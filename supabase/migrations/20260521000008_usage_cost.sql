-- Track estimated AI spend per user per day (USD)

alter table public.usage_daily
  add column if not exists cost_usd numeric(12, 6) not null default 0;

create or replace function public.increment_suggestion_usage(
  p_user_id uuid,
  p_cost_usd numeric default 0
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user_id is distinct from auth.uid() and not public.is_admin() then
    raise exception 'forbidden';
  end if;

  insert into public.usage_daily (user_id, day, suggestions_count, cost_usd)
  values (p_user_id, current_date, 1, coalesce(p_cost_usd, 0))
  on conflict (user_id, day)
  do update set
    suggestions_count = public.usage_daily.suggestions_count + 1,
    cost_usd = public.usage_daily.cost_usd + coalesce(p_cost_usd, 0),
    updated_at = now();
end;
$$;
