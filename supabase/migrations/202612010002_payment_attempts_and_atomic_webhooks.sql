alter table public.donations
  add column if not exists idempotency_key uuid,
  add column if not exists request_fingerprint text,
  add column if not exists attempt_status text not null default 'READY',
  add column if not exists gateway_checkout_url text;

alter table public.donations
  drop constraint if exists donations_attempt_status_check;

alter table public.donations
  add constraint donations_attempt_status_check
  check (attempt_status in ('CREATING', 'READY', 'REJECTED', 'UNKNOWN'));

create unique index if not exists donations_idempotency_key_unique
  on public.donations(idempotency_key);

create table if not exists public.payment_rate_limits (
  identity_hash text primary key check (identity_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0 check (request_count >= 0)
);

alter table public.payment_rate_limits enable row level security;

create or replace function public.claim_donation_attempt(
  p_idempotency_key uuid,
  p_request_fingerprint text,
  p_campaign_id uuid,
  p_donor_name text,
  p_donor_email text,
  p_amount numeric,
  p_payment_method text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_created_id uuid;
  v_donation public.donations%rowtype;
  v_claimed boolean := false;
begin
  if not exists (
    select 1
    from public.campaigns
    where id = p_campaign_id
      and status = 'PUBLISHED'
  ) then
    raise exception using errcode = 'P0001', message = 'campaign_unavailable';
  end if;

  insert into public.donations (
    campaign_id,
    donor_name,
    donor_email,
    amount,
    payment_method,
    payment_status,
    gateway,
    idempotency_key,
    request_fingerprint,
    attempt_status
  )
  values (
    p_campaign_id,
    p_donor_name,
    p_donor_email,
    p_amount,
    p_payment_method,
    'PENDING',
    'ASAAS',
    p_idempotency_key,
    p_request_fingerprint,
    'CREATING'
  )
  on conflict (idempotency_key) do nothing
  returning id into v_created_id;

  if v_created_id is not null then
    v_claimed := true;
    select * into v_donation
    from public.donations
    where id = v_created_id;
  else
    select * into v_donation
    from public.donations
    where idempotency_key = p_idempotency_key
    for update;

    if not found then
      raise exception using errcode = 'P0001', message = 'donation_attempt_not_found';
    end if;

    if v_donation.request_fingerprint is distinct from p_request_fingerprint then
      raise exception using errcode = 'P0001', message = 'idempotency_key_conflict';
    end if;

    if v_donation.attempt_status = 'REJECTED' then
      update public.donations
      set attempt_status = 'CREATING'
      where id = v_donation.id
      returning * into v_donation;
      v_claimed := true;
    end if;
  end if;

  return jsonb_build_object(
    'donationId', v_donation.id,
    'claimed', v_claimed,
    'attemptStatus', v_donation.attempt_status,
    'paymentStatus', v_donation.payment_status,
    'checkoutId', v_donation.gateway_checkout_id,
    'checkoutUrl', v_donation.gateway_checkout_url,
    'paymentId', v_donation.gateway_payment_id
  );
end;
$$;

create or replace function public.finish_donation_attempt(
  p_donation_id uuid,
  p_attempt_status text,
  p_checkout_id text default null,
  p_checkout_url text default null,
  p_payment_id text default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if p_attempt_status not in ('READY', 'REJECTED', 'UNKNOWN') then
    raise exception using errcode = '22023', message = 'invalid_attempt_status';
  end if;

  update public.donations
  set attempt_status = p_attempt_status,
      gateway_checkout_id = coalesce(p_checkout_id, gateway_checkout_id),
      gateway_checkout_url = coalesce(p_checkout_url, gateway_checkout_url),
      gateway_payment_id = coalesce(p_payment_id, gateway_payment_id)
  where id = p_donation_id;

  if not found then
    raise exception using errcode = 'P0001', message = 'donation_attempt_not_found';
  end if;
end;
$$;

create or replace function public.consume_donation_rate_limit(
  p_identity_hash text,
  p_limit integer
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
begin
  if p_identity_hash !~ '^[0-9a-f]{64}$' or p_limit < 1 or p_limit > 100 then
    raise exception using errcode = '22023', message = 'invalid_rate_limit_input';
  end if;

  insert into public.payment_rate_limits (identity_hash, window_started_at, request_count)
  values (p_identity_hash, now(), 1)
  on conflict (identity_hash) do update
  set window_started_at = case
        when payment_rate_limits.window_started_at <= now() - interval '15 minutes' then now()
        else payment_rate_limits.window_started_at
      end,
      request_count = case
        when payment_rate_limits.window_started_at <= now() - interval '15 minutes' then 1
        else payment_rate_limits.request_count + 1
      end
  returning request_count into v_count;

  return v_count <= p_limit;
end;
$$;

create or replace function public.process_asaas_webhook_event(
  p_event_id text,
  p_event_type text,
  p_checkout_id text default null,
  p_payment_id text default null,
  p_external_reference text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_event_row_id uuid;
  v_donation public.donations%rowtype;
  v_external_id uuid;
  v_new_status text;
  v_processed boolean := false;
begin
  insert into public.payment_events (gateway, event_id, event_type)
  values ('ASAAS', p_event_id, p_event_type)
  on conflict (gateway, event_id) do nothing
  returning id into v_event_row_id;

  if v_event_row_id is null then
    return jsonb_build_object(
      'duplicate', true,
      'processed', true,
      'donationId', null
    );
  end if;

  if p_external_reference ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    v_external_id := p_external_reference::uuid;
    select * into v_donation
    from public.donations
    where id = v_external_id
    for update;
  end if;

  if v_donation.id is null and p_checkout_id is not null then
    select * into v_donation
    from public.donations
    where gateway = 'ASAAS'
      and gateway_checkout_id = p_checkout_id
    for update;
  end if;

  if v_donation.id is null and p_payment_id is not null then
    select * into v_donation
    from public.donations
    where gateway = 'ASAAS'
      and gateway_payment_id = p_payment_id
    for update;
  end if;

  v_new_status := case p_event_type
    when 'CHECKOUT_CREATED' then 'PENDING'
    when 'CHECKOUT_PAID' then 'RECEIVED'
    when 'CHECKOUT_CANCELED' then 'CANCELLED'
    when 'CHECKOUT_EXPIRED' then 'EXPIRED'
    when 'PAYMENT_CREATED' then 'PENDING'
    when 'PAYMENT_AWAITING_RISK_ANALYSIS' then 'PENDING'
    when 'PAYMENT_CONFIRMED' then 'CONFIRMED'
    when 'PAYMENT_RECEIVED' then 'RECEIVED'
    when 'PAYMENT_OVERDUE' then 'OVERDUE'
    when 'PAYMENT_REFUNDED' then 'REFUNDED'
    when 'PAYMENT_DELETED' then 'CANCELLED'
    when 'PAYMENT_CREDIT_CARD_CAPTURE_REFUSED' then 'CANCELLED'
    when 'PAYMENT_REPROVED_BY_RISK_ANALYSIS' then 'CANCELLED'
    when 'PAYMENT_RESTORED' then 'PENDING'
    when 'PAYMENT_RECEIVED_IN_CASH_UNDONE' then 'CANCELLED'
    else null
  end;

  if v_donation.id is not null then
    update public.payment_events
    set donation_id = v_donation.id,
        processed_at = now()
    where id = v_event_row_id;

    if v_new_status is not null then
      update public.donations
      set attempt_status = case
            when attempt_status in ('CREATING', 'UNKNOWN') then 'READY'
            else attempt_status
          end,
          gateway_checkout_id = coalesce(p_checkout_id, gateway_checkout_id),
          gateway_payment_id = coalesce(p_payment_id, gateway_payment_id),
          payment_status = case
            when payment_status = 'REFUNDED' then payment_status
            when v_new_status = 'REFUNDED' then v_new_status
            when payment_status = 'RECEIVED' then payment_status
            when v_new_status = 'RECEIVED' then v_new_status
            when payment_status = 'CONFIRMED'
              and v_new_status in ('PENDING', 'OVERDUE', 'EXPIRED', 'CANCELLED')
              then payment_status
            when v_new_status = 'CONFIRMED' then v_new_status
            when payment_status in ('CANCELLED', 'EXPIRED')
              and v_new_status in ('PENDING', 'OVERDUE')
              then payment_status
            else v_new_status
          end,
          paid_at = case
            when v_new_status in ('CONFIRMED', 'RECEIVED')
              then coalesce(paid_at, now())
            else paid_at
          end
      where id = v_donation.id;

      v_processed := true;
    end if;
  else
    update public.payment_events
    set processed_at = now()
    where id = v_event_row_id;
  end if;

  return jsonb_build_object(
    'duplicate', false,
    'processed', v_processed,
    'donationId', v_donation.id
  );
end;
$$;

revoke all on function public.claim_donation_attempt(uuid, text, uuid, text, text, numeric, text) from public, anon, authenticated;
revoke all on function public.finish_donation_attempt(uuid, text, text, text, text) from public, anon, authenticated;
revoke all on function public.consume_donation_rate_limit(text, integer) from public, anon, authenticated;
revoke all on function public.process_asaas_webhook_event(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.claim_donation_attempt(uuid, text, uuid, text, text, numeric, text) to service_role;
grant execute on function public.finish_donation_attempt(uuid, text, text, text, text) to service_role;
grant execute on function public.consume_donation_rate_limit(text, integer) to service_role;
grant execute on function public.process_asaas_webhook_event(text, text, text, text, text) to service_role;
