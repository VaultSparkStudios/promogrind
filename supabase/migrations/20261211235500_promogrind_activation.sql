-- Project membership events for a Supabase Auth project shared with other sites.
create table if not exists public.promogrind_activation (
  account_id uuid primary key references auth.users(id) on delete cascade,
  first_seen_at timestamptz not null default now(),
  signup_confirmed_observed_at timestamptz,
  first_cloud_save_at timestamptz,
  first_source text not null check (first_source in ('direct', 'search', 'organic', 'referral', 'email', 'social', 'seo', 'promo', 'beta', 'google', 'bing', 'newsletter'))
);

alter table public.promogrind_activation enable row level security;
revoke all on table public.promogrind_activation from public, anon, authenticated;

create or replace function public.record_promogrind_activation(p_event text, p_source text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  account uuid := auth.uid();
  confirmed_at timestamptz;
  signup_source text;
  source_label text;
begin
  if account is null or p_event is null or p_event not in ('confirmed_signup', 'first_cloud_save') then
    return false;
  end if;

  select email_confirmed_at, raw_user_meta_data ->> 'signup_source'
    into confirmed_at, signup_source from auth.users where id = account and not is_anonymous;
  if confirmed_at is null then
    return false;
  end if;

  if p_event = 'confirmed_signup' and signup_source is distinct from 'promogrind' then
    return false;
  end if;
  if p_event = 'first_cloud_save' and not exists (
    select from public.promogrind_data where user_id = account
  ) then
    return false;
  end if;

  source_label := case when p_source in ('direct', 'search', 'organic', 'referral', 'email', 'social', 'seo', 'promo', 'beta', 'google', 'bing', 'newsletter')
    then p_source else 'direct' end;

  -- An account-supplied signup source is a self-attributed observation.
  -- It does not establish enrollment authority, unique visitors, or acquisition origin.
  insert into public.promogrind_activation (account_id, signup_confirmed_observed_at, first_cloud_save_at, first_source)
  values (account, case when p_event = 'confirmed_signup' then now() end,
    case when p_event = 'first_cloud_save' then now() end, source_label)
  on conflict (account_id) do update
    set signup_confirmed_observed_at = coalesce(promogrind_activation.signup_confirmed_observed_at, excluded.signup_confirmed_observed_at),
        first_cloud_save_at = coalesce(promogrind_activation.first_cloud_save_at, excluded.first_cloud_save_at);

  return true;
end;
$$;

revoke all on function public.record_promogrind_activation(text, text) from public, anon;
grant execute on function public.record_promogrind_activation(text, text) to authenticated;
