alter table public.donations
  add column if not exists refunded_amount numeric(12, 2) not null default 0;

alter table public.donations
  drop constraint if exists donations_refunded_amount_check,
  add constraint donations_refunded_amount_check
    check (refunded_amount >= 0 and refunded_amount <= amount);

alter table public.donations
  drop constraint if exists donations_payment_status_check,
  add constraint donations_payment_status_check
    check (
      payment_status in (
        'PENDING',
        'CONFIRMED',
        'RECEIVED',
        'OVERDUE',
        'EXPIRED',
        'PARTIALLY_REFUNDED',
        'REFUNDED',
        'CANCELLED'
      )
    );

create or replace view public.campaign_totals as
select
  c.id as campaign_id,
  coalesce(sum(greatest(d.amount - d.refunded_amount, 0)) filter (
    where d.payment_status in ('CONFIRMED', 'RECEIVED', 'PARTIALLY_REFUNDED')
  ), 0) as raised_amount
from public.campaigns c
left join public.donations d on d.campaign_id = c.id
group by c.id;

drop function if exists public.process_asaas_webhook_event(text, text, text, text, text);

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

  if v_new_status = 'PARTIALLY_REFUNDED' then
    if p_refunded_amount is null or p_refunded_amount <= 0 then
      v_new_status := null;
    elsif p_refunded_amount >= v_donation.amount then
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

revoke all on function public.process_asaas_webhook_event(text, text, text, text, text, numeric)
  from public, anon, authenticated;
grant execute on function public.process_asaas_webhook_event(text, text, text, text, text, numeric)
  to service_role;
