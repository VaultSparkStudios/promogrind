-- Commit the workspace and its reporting mirrors together under the caller's RLS policies.
-- Null acknowledges a revision conflict, which the caller must resolve by reading and merging.
create or replace function public.save_promogrind_workspace(
  p_account uuid, p_expected timestamptz, p_ledger jsonb, p_tracker jsonb,
  p_workflows jsonb, p_history jsonb
)
returns timestamptz
language plpgsql security invoker set search_path = ''
as $$
declare
  revision timestamptz;
  next_revision timestamptz := greatest(clock_timestamp(), p_expected + interval '1 microsecond');
  snapshot jsonb;
begin
  if auth.uid() is null or p_account is distinct from auth.uid() then
    raise exception 'Workspace owner mismatch' using errcode = '42501';
  end if;
  if jsonb_typeof(p_ledger) is distinct from 'array' or jsonb_typeof(p_tracker) is distinct from 'object'
    or jsonb_typeof(p_workflows) is distinct from 'array' or jsonb_typeof(p_history) is distinct from 'array' then
    raise exception 'Invalid workspace snapshot' using errcode = '22023';
  end if;

  perform set_config('promogrind.workspace_transaction', p_account::text, true);
  snapshot := p_tracker || '{"_compat":{"snapshotVersion":1}}'::jsonb;
  if p_expected is null then
    insert into public.promogrind_data (user_id, ledger, tracker, updated_at)
    values (p_account, p_ledger, snapshot, next_revision)
    on conflict (user_id) do nothing returning updated_at into revision;
  else
    update public.promogrind_data
    set ledger = p_ledger, tracker = snapshot, updated_at = next_revision
    where user_id = p_account and updated_at = p_expected
    returning updated_at into revision;
  end if;
  if revision is null then
    perform set_config('promogrind.workspace_transaction', '', true);
    return null;
  end if;

  insert into public.ledger_state (user_id, ledger, updated_at) values (p_account, p_ledger, revision)
  on conflict (user_id) do update set ledger = excluded.ledger, updated_at = excluded.updated_at;
  insert into public.tracker_state (user_id, tracker, updated_at)
  values (p_account, p_tracker - array['workflowInbox', 'workflowHistory'], revision)
  on conflict (user_id) do update set tracker = excluded.tracker, updated_at = excluded.updated_at;

  insert into public.workflow_state as saved
  select entry.* from jsonb_array_elements(p_workflows) as item(value)
    cross join lateral jsonb_populate_record(null::public.workflow_state,
      item.value || jsonb_build_object('id', gen_random_uuid(), 'user_id', p_account)) as entry
  on conflict (user_id, workflow_id) do update set
    (calculator_key, calculator_slug, calculator_label, title, summary, promo_type, status,
     expected_profit, actual_profit, calculator_accurate, book, skip_reason, friction_reason,
     execution_minutes, would_repeat, confidence, opportunity_score, advisor_posture,
     advisor_confidence_receipt, actionability, next_step, note, source, updated_at) =
    (excluded.calculator_key, excluded.calculator_slug, excluded.calculator_label, excluded.title,
     excluded.summary, excluded.promo_type, excluded.status, excluded.expected_profit,
     excluded.actual_profit, excluded.calculator_accurate, excluded.book, excluded.skip_reason,
     excluded.friction_reason, excluded.execution_minutes, excluded.would_repeat, excluded.confidence,
     excluded.opportunity_score, excluded.advisor_posture, excluded.advisor_confidence_receipt,
     excluded.actionability, excluded.next_step, excluded.note, excluded.source, excluded.updated_at)
  where saved.updated_at <= excluded.updated_at;

  insert into public.workflow_history
  select entry.* from jsonb_array_elements(p_history) as item(value)
    cross join lateral jsonb_populate_record(null::public.workflow_history,
      item.value || jsonb_build_object('id', gen_random_uuid(), 'user_id', p_account, 'created_at', revision,
        'event_key', p_account::text || ':' || (item.value ->> 'event_key'))) as entry
  where not exists (select from public.workflow_history old
    where old.user_id = p_account and old.event_key = item.value ->> 'event_key')
  on conflict (event_key) do nothing;

  perform set_config('promogrind.workspace_transaction', '', true);
  return revision;
end;
$$;

revoke all on function public.save_promogrind_workspace(uuid, timestamptz, jsonb, jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.save_promogrind_workspace(uuid, timestamptz, jsonb, jsonb, jsonb, jsonb) to authenticated;

-- Older clients can use the legacy schema until a revisioned save switches the account.
create or replace function public.guard_promogrind_workspace_revision()
returns trigger language plpgsql security invoker set search_path = ''
as $$
declare
  owner_id uuid := case when tg_op = 'DELETE' then old.user_id else new.user_id end;
  is_revisioned boolean;
begin
  if current_user = 'authenticated' and current_setting('promogrind.workspace_transaction', true) is distinct from owner_id::text then
    select tracker #>> '{_compat,snapshotVersion}' = '1' into is_revisioned
    from public.promogrind_data where user_id = owner_id for share;
    if is_revisioned then
      raise exception 'Refresh PromoGrind to update this workspace' using errcode = '55000';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

revoke all on function public.guard_promogrind_workspace_revision() from public, anon;
do $$
declare
  guarded_table text;
begin
  foreach guarded_table in array array['promogrind_data', 'ledger_state', 'tracker_state', 'workflow_state', 'workflow_history'] loop
    execute format('drop trigger if exists guard_promogrind_workspace_revision on public.%I', guarded_table);
    execute format('create trigger guard_promogrind_workspace_revision before insert or update or delete on public.%I for each row execute function public.guard_promogrind_workspace_revision()', guarded_table);
  end loop;
end;
$$;

-- The release workflow uses this read-only compatibility signal before promotion.
create or replace function public.promogrind_release_contract()
returns text language sql stable security invoker set search_path = ''
as $$ select case when to_regprocedure('public.save_promogrind_workspace(uuid,timestamptz,jsonb,jsonb,jsonb,jsonb)') is not null
  and to_regprocedure('public.record_promogrind_activation(text,text)') is not null
  and to_regprocedure('public.guard_promogrind_workspace_revision()') is not null
  then 'workspace/1+activation/1'::text end $$;

revoke all on function public.promogrind_release_contract() from public;
grant execute on function public.promogrind_release_contract() to anon, authenticated;
