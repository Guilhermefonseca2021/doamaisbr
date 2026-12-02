create table if not exists public.donation_attempts (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  request_fingerprint text not null,
  campaign_id uuid not null references public.campaigns(id),
  donor_name text,
  donor_email text,
  amount numeric(12, 2) not null check (amount > 0),
  payment_method text not null check (payment_method in ('PIX', 'CREDIT_CARD')),
  payment_status text not null default 'PENDING'
    check (payment_status in (
      'PENDING', 'CONFIRMED', 'RECEIVED', 'OVERDUE', 'EXPIRED',
      'PARTIALLY_REFUNDED', 'REFUNDED', 'CANCELLED'
    )),
  refunded_amount numeric(12, 2) not null default 0
    check (refunded_amount >= 0 and refunded_amount <= amount),
  attempt_status text not null default 'CREATING'
    check (attempt_status in ('CREATING', 'READY', 'REJECTED', 'UNKNOWN')),
  gateway_checkout_id text,
  gateway_checkout_url text,
  gateway_payment_id text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.donation_attempts enable row level security;
revoke all on public.donation_attempts from public, anon, authenticated;
grant all on public.donation_attempts to service_role;

create index if not exists donation_attempts_checkout_id_idx
  on public.donation_attempts(gateway_checkout_id)
  where gateway_checkout_id is not null;

create index if not exists donation_attempts_payment_id_idx
  on public.donation_attempts(gateway_payment_id)
  where gateway_payment_id is not null;

insert into public.donation_attempts (
  id,
  idempotency_key,
  request_fingerprint,
  campaign_id,
  donor_name,
  donor_email,
  amount,
  payment_method,
  payment_status,
  refunded_amount,
  attempt_status,
  gateway_checkout_id,
  gateway_checkout_url,
  gateway_payment_id,
  paid_at,
  created_at
)
select
  id,
  idempotency_key,
  request_fingerprint,
  campaign_id,
  donor_name,
  donor_email,
  amount,
  payment_method,
  payment_status,
  refunded_amount,
  attempt_status,
  gateway_checkout_id,
  gateway_checkout_url,
  gateway_payment_id,
  paid_at,
  created_at
from public.donations
where idempotency_key is not null
  and request_fingerprint is not null
on conflict (idempotency_key) do nothing;

drop function if exists public.claim_donation_attempt(uuid, text, uuid, text, text, numeric, text);

create function public.claim_donation_attempt(
  p_idempotency_key uuid,
  p_request_fingerprint text,
  p_campaign_id uuid,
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
  v_attempt public.donation_attempts%rowtype;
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

  insert into public.donation_attempts (
    idempotency_key,
    request_fingerprint,
    campaign_id,
    amount,
    payment_method,
    attempt_status
  )
  values (
    p_idempotency_key,
    p_request_fingerprint,
    p_campaign_id,
    p_amount,
    p_payment_method,
    'CREATING'
  )
  on conflict (idempotency_key) do nothing
  returning id into v_created_id;

  if v_created_id is not null then
    v_claimed := true;
    select * into v_attempt
    from public.donation_attempts
    where id = v_created_id;
  else
    select * into v_attempt
    from public.donation_attempts
    where idempotency_key = p_idempotency_key
    for update;

    if not found then
      raise exception using errcode = 'P0001', message = 'donation_attempt_not_found';
    end if;

    if v_attempt.request_fingerprint is distinct from p_request_fingerprint then
      raise exception using errcode = 'P0001', message = 'idempotency_key_conflict';
    end if;

    if v_attempt.attempt_status = 'REJECTED' then
      update public.donation_attempts
      set attempt_status = 'CREATING',
          updated_at = now()
      where id = v_attempt.id
      returning * into v_attempt;
      v_claimed := true;
    end if;
  end if;

  return jsonb_build_object(
    'donationId', v_attempt.id,
    'claimed', v_claimed,
    'attemptStatus', v_attempt.attempt_status,
    'paymentStatus', v_attempt.payment_status,
    'checkoutId', v_attempt.gateway_checkout_id,
    'checkoutUrl', v_attempt.gateway_checkout_url,
    'paymentId', v_attempt.gateway_payment_id
  );
end;
$$;

drop function if exists public.finish_donation_attempt(uuid, text, text, text, text);

create function public.finish_donation_attempt(
  p_donation_id uuid,
  p_attempt_status text,
  p_checkout_id text default null,
  p_checkout_url text default null,
  p_payment_id text default null,
  p_donor_name text default null,
  p_donor_email text default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_attempt public.donation_attempts%rowtype;
begin
  if p_attempt_status not in ('READY', 'REJECTED', 'UNKNOWN') then
    raise exception using errcode = '22023', message = 'invalid_attempt_status';
  end if;

  update public.donation_attempts
  set attempt_status = case
        when attempt_status = 'READY' then 'READY'
        else p_attempt_status
      end,
      gateway_checkout_id = coalesce(p_checkout_id, gateway_checkout_id),
      gateway_checkout_url = coalesce(p_checkout_url, gateway_checkout_url),
      gateway_payment_id = coalesce(p_payment_id, gateway_payment_id),
      donor_name = coalesce(p_donor_name, donor_name),
      donor_email = coalesce(p_donor_email, donor_email),
      updated_at = now()
  where id = p_donation_id
  returning * into v_attempt;

  if not found then
    raise exception using errcode = 'P0001', message = 'donation_attempt_not_found';
  end if;

  if v_attempt.attempt_status = 'READY' then
    insert into public.donations (
      id,
      campaign_id,
      donor_name,
      donor_email,
      amount,
      payment_method,
      payment_status,
      refunded_amount,
      gateway,
      gateway_checkout_id,
      gateway_checkout_url,
      gateway_payment_id,
      attempt_status,
      idempotency_key,
      request_fingerprint,
      paid_at
    )
    values (
      v_attempt.id,
      v_attempt.campaign_id,
      v_attempt.donor_name,
      v_attempt.donor_email,
      v_attempt.amount,
      v_attempt.payment_method,
      v_attempt.payment_status,
      v_attempt.refunded_amount,
      'ASAAS',
      v_attempt.gateway_checkout_id,
      v_attempt.gateway_checkout_url,
      v_attempt.gateway_payment_id,
      'READY',
      v_attempt.idempotency_key,
      v_attempt.request_fingerprint,
      v_attempt.paid_at
    )
    on conflict (id) do update
    set attempt_status = 'READY',
        gateway_checkout_id = coalesce(excluded.gateway_checkout_id, donations.gateway_checkout_id),
        gateway_checkout_url = coalesce(excluded.gateway_checkout_url, donations.gateway_checkout_url),
        gateway_payment_id = coalesce(excluded.gateway_payment_id, donations.gateway_payment_id),
        donor_name = coalesce(excluded.donor_name, donations.donor_name),
        donor_email = coalesce(excluded.donor_email, donations.donor_email);
  end if;
end;
$$;

drop function if exists public.process_asaas_webhook_event(text, text, text, text, text, numeric);

create function public.process_asaas_webhook_event(
  p_event_id text,
  p_event_type text,
  p_checkout_id text default null,
  p_payment_id text default null,
  p_external_reference text default null,
  p_refunded_amount numeric default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_event_row_id uuid;
  v_donation public.donations%rowtype;
  v_attempt public.donation_attempts%rowtype;
  v_external_id uuid;
  v_new_status text;
  v_processed boolean := false;
begin
  if p_event_type = 'PAYMENT_PARTIALLY_REFUNDED'
    and (p_refunded_amount is null or p_refunded_amount <= 0) then
    raise exception using errcode = '22023', message = 'partial_refund_amount_unconfirmed';
  end if;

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
    when 'PAYMENT_PARTIALLY_REFUNDED' then 'PARTIALLY_REFUNDED'
    when 'PAYMENT_REFUNDED' then 'REFUNDED'
    when 'PAYMENT_DELETED' then 'CANCELLED'
    when 'PAYMENT_CREDIT_CARD_CAPTURE_REFUSED' then 'CANCELLED'
    when 'PAYMENT_REPROVED_BY_RISK_ANALYSIS' then 'CANCELLED'
    when 'PAYMENT_RESTORED' then 'PENDING'
    when 'PAYMENT_RECEIVED_IN_CASH_UNDONE' then 'CANCELLED'
    else null
  end;

  if v_donation.id is null and v_external_id is not null then
    select * into v_attempt
    from public.donation_attempts
    where id = v_external_id
    for update;
  end if;

  if v_attempt.id is null and v_donation.id is null and p_checkout_id is not null then
    select * into v_attempt
    from public.donation_attempts
    where gateway_checkout_id = p_checkout_id
    for update;
  end if;

  if v_attempt.id is null and v_donation.id is null and p_payment_id is not null then
    select * into v_attempt
    from public.donation_attempts
    where gateway_payment_id = p_payment_id
    for update;
  end if;

  if v_attempt.id is not null and v_new_status is not null then
    if v_new_status = 'PARTIALLY_REFUNDED'
      and p_refunded_amount >= v_attempt.amount then
      v_new_status := 'REFUNDED';
    end if;

    insert into public.donations (
      id,
      campaign_id,
      donor_name,
      donor_email,
      amount,
      payment_method,
      payment_status,
      refunded_amount,
      gateway,
      gateway_checkout_id,
      gateway_checkout_url,
      gateway_payment_id,
      attempt_status,
      idempotency_key,
      request_fingerprint,
      paid_at
    )
    values (
      v_attempt.id,
      v_attempt.campaign_id,
      v_attempt.donor_name,
      v_attempt.donor_email,
      v_attempt.amount,
      v_attempt.payment_method,
      'PENDING',
      0,
      'ASAAS',
      coalesce(p_checkout_id, v_attempt.gateway_checkout_id),
      v_attempt.gateway_checkout_url,
      coalesce(p_payment_id, v_attempt.gateway_payment_id),
      'READY',
      v_attempt.idempotency_key,
      v_attempt.request_fingerprint,
      null
    )
    on conflict (id) do nothing;

    select * into v_donation
    from public.donations
    where id = v_attempt.id
    for update;
  end if;

  if v_new_status = 'PARTIALLY_REFUNDED' then
    if p_refunded_amount is null or p_refunded_amount <= 0 then
      v_new_status := null;
    elsif v_donation.id is not null and p_refunded_amount >= v_donation.amount then
      v_new_status := 'REFUNDED';
    end if;
  end if;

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
            when payment_status = 'PARTIALLY_REFUNDED'
              and v_new_status <> 'PARTIALLY_REFUNDED' then payment_status
            when v_new_status = 'PARTIALLY_REFUNDED' then v_new_status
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
          refunded_amount = case
            when payment_status = 'REFUNDED' or v_new_status = 'REFUNDED' then amount
            when v_new_status = 'PARTIALLY_REFUNDED'
              then least(amount, greatest(refunded_amount, p_refunded_amount))
            else refunded_amount
          end,
          paid_at = case
            when v_new_status in ('CONFIRMED', 'RECEIVED')
              then coalesce(paid_at, now())
            else paid_at
          end
      where id = v_donation.id;

      select * into v_donation
      from public.donations
      where id = v_donation.id;

      update public.donation_attempts
      set attempt_status = 'READY',
          payment_status = v_donation.payment_status,
          refunded_amount = v_donation.refunded_amount,
          gateway_checkout_id = coalesce(v_donation.gateway_checkout_id, gateway_checkout_id),
          gateway_payment_id = coalesce(v_donation.gateway_payment_id, gateway_payment_id),
          paid_at = v_donation.paid_at,
          updated_at = now()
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

revoke all on function public.claim_donation_attempt(uuid, text, uuid, numeric, text)
  from public, anon, authenticated;
revoke all on function public.finish_donation_attempt(uuid, text, text, text, text, text, text)
  from public, anon, authenticated;
revoke all on function public.process_asaas_webhook_event(text, text, text, text, text, numeric)
  from public, anon, authenticated;
grant execute on function public.claim_donation_attempt(uuid, text, uuid, numeric, text)
  to service_role;
grant execute on function public.finish_donation_attempt(uuid, text, text, text, text, text, text)
  to service_role;
grant execute on function public.process_asaas_webhook_event(text, text, text, text, text, numeric)
  to service_role;
