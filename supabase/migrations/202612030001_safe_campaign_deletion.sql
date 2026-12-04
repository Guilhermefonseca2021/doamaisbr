alter table public.donations
  alter column campaign_id drop not null;

alter table public.donations
  drop constraint if exists donations_campaign_id_fkey;

alter table public.donations
  add constraint donations_campaign_id_fkey
  foreign key (campaign_id) references public.campaigns(id) on delete set null;

alter table public.donation_attempts
  alter column campaign_id drop not null;

alter table public.donation_attempts
  drop constraint if exists donation_attempts_campaign_id_fkey;

alter table public.donation_attempts
  add constraint donation_attempts_campaign_id_fkey
  foreign key (campaign_id) references public.campaigns(id) on delete set null;

create or replace function public.lock_published_campaign_for_donation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_status text;
begin
  select status into v_status
  from public.campaigns
  where id = new.campaign_id
  for share;

  if v_status is distinct from 'PUBLISHED' then
    raise exception using errcode = 'P0001', message = 'campaign_unavailable';
  end if;

  return new;
end;
$$;

drop trigger if exists donation_attempts_lock_published_campaign
  on public.donation_attempts;

create trigger donation_attempts_lock_published_campaign
before insert on public.donation_attempts
for each row execute function public.lock_published_campaign_for_donation();

create or replace function public.confirm_campaign_payment_cancellation(
  p_donation_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_attempt public.donation_attempts%rowtype;
  v_donation public.donations%rowtype;
begin
  select * into v_attempt
  from public.donation_attempts
  where id = p_donation_id
  for update;

  select * into v_donation
  from public.donations
  where id = p_donation_id
  for update;

  if v_attempt.id is null and v_donation.id is null then
    raise exception using errcode = 'P0001', message = 'campaign_payment_not_found';
  end if;

  if v_attempt.attempt_status = 'CREATING' then
    raise exception using errcode = 'P0001', message = 'campaign_payment_in_progress';
  end if;

  if v_attempt.payment_status in ('CONFIRMED', 'RECEIVED', 'PARTIALLY_REFUNDED', 'REFUNDED')
    or v_donation.payment_status in ('CONFIRMED', 'RECEIVED', 'PARTIALLY_REFUNDED', 'REFUNDED') then
    raise exception using errcode = 'P0001', message = 'campaign_payment_processed';
  end if;

  update public.donation_attempts
  set payment_status = 'CANCELLED',
      attempt_status = case when attempt_status = 'UNKNOWN' then 'READY' else attempt_status end,
      updated_at = now()
  where id = p_donation_id;

  update public.donations
  set payment_status = 'CANCELLED'
  where id = p_donation_id;
end;
$$;

create or replace function public.delete_campaign_after_cancelling_payments(
  p_campaign_id uuid,
  p_closed_payment_ids uuid[] default '{}'::uuid[]
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_campaign_status text;
  v_closed_ids uuid[] := coalesce(p_closed_payment_ids, '{}'::uuid[]);
  v_deletable_donation_ids uuid[];
begin
  select status into v_campaign_status
  from public.campaigns
  where id = p_campaign_id
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'campaign_not_found';
  end if;

  if v_campaign_status <> 'DRAFT' then
    raise exception using errcode = 'P0001', message = 'campaign_must_be_unpublished';
  end if;

  if exists (
    select 1
    from public.donation_attempts
    where campaign_id = p_campaign_id
      and attempt_status = 'CREATING'
  ) then
    raise exception using errcode = 'P0001', message = 'campaign_payment_in_progress';
  end if;

  if exists (
    select 1
    from public.donation_attempts
    where campaign_id = p_campaign_id
      and attempt_status = 'UNKNOWN'
      and payment_status in ('PENDING', 'OVERDUE')
      and not (id = any(v_closed_ids))
      and not exists (
        select 1
        from public.donations
        where id = donation_attempts.id
          and payment_status in ('CONFIRMED', 'RECEIVED', 'PARTIALLY_REFUNDED', 'REFUNDED')
      )
  ) or exists (
    select 1
    from public.donation_attempts
    where campaign_id = p_campaign_id
      and payment_status in ('PENDING', 'OVERDUE')
      and attempt_status <> 'REJECTED'
      and not (id = any(v_closed_ids))
      and not exists (
        select 1
        from public.donations
        where id = donation_attempts.id
          and payment_status in ('CONFIRMED', 'RECEIVED', 'PARTIALLY_REFUNDED', 'REFUNDED')
      )
  ) or exists (
    select 1
    from public.donations
    where campaign_id = p_campaign_id
      and payment_status in ('PENDING', 'OVERDUE')
      and not (id = any(v_closed_ids))
  ) then
    raise exception using errcode = 'P0001', message = 'campaign_payment_not_closed';
  end if;

  select coalesce(array_agg(d.id), '{}'::uuid[])
  into v_deletable_donation_ids
  from public.donations as d
  where d.campaign_id = p_campaign_id
    and d.payment_status in ('PENDING', 'OVERDUE', 'CANCELLED', 'EXPIRED')
    and (
      d.id = any(v_closed_ids)
      or exists (
        select 1
        from public.donation_attempts as a
        where a.id = d.id
          and a.attempt_status = 'REJECTED'
      )
    );

  delete from public.payment_events
  where donation_id = any(v_deletable_donation_ids);

  delete from public.donations
  where id = any(v_deletable_donation_ids);

  delete from public.donation_attempts
  where campaign_id = p_campaign_id
    and (
      attempt_status = 'REJECTED'
      or (
        id = any(v_closed_ids)
        and payment_status in ('PENDING', 'OVERDUE', 'CANCELLED', 'EXPIRED')
      )
    );

  update public.donations
  set campaign_id = null
  where campaign_id = p_campaign_id;

  update public.donation_attempts
  set campaign_id = null,
      updated_at = now()
  where campaign_id = p_campaign_id;

  delete from public.campaigns
  where id = p_campaign_id;
end;
$$;

revoke all on function public.lock_published_campaign_for_donation()
  from public, anon, authenticated;
revoke all on function public.confirm_campaign_payment_cancellation(uuid)
  from public, anon, authenticated;
revoke all on function public.delete_campaign_after_cancelling_payments(uuid, uuid[])
  from public, anon, authenticated;
grant execute on function public.confirm_campaign_payment_cancellation(uuid)
  to service_role;
grant execute on function public.delete_campaign_after_cancelling_payments(uuid, uuid[])
  to service_role;
