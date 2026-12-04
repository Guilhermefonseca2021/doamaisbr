-- Ajusta a função de exclusão segura para permitir exclusão de campanhas
-- independentemente do status, deletando apenas doações pendentes
-- e mantendo as pagas no histórico (campaign_id = null).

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
  v_deletable_donation_ids uuid[];
begin
  select status into v_campaign_status
  from public.campaigns
  where id = p_campaign_id
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'campaign_not_found';
  end if;

  -- Impede exclusão se houver tentativa de pagamento em andamento
  if exists (
    select 1
    from public.donation_attempts
    where campaign_id = p_campaign_id
      and attempt_status = 'CREATING'
  ) then
    raise exception using errcode = 'P0001', message = 'campaign_payment_in_progress';
  end if;

  -- Identifica doações pendentes que podem ser deletadas (sem tentativa em andamento)
  select coalesce(array_agg(d.id), '{}'::uuid[])
  into v_deletable_donation_ids
  from public.donations as d
  where d.campaign_id = p_campaign_id
    and d.payment_status in ('PENDING', 'OVERDUE', 'CANCELLED', 'EXPIRED')
    and not exists (
      select 1
      from public.donation_attempts as a
      where a.id = d.id
        and a.attempt_status = 'CREATING'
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
        id = any(v_deletable_donation_ids)
        and payment_status in ('PENDING', 'OVERDUE', 'CANCELLED', 'EXPIRED')
      )
    );

  -- Doações pagas permanecem no histórico com campaign_id = null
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

revoke all on function public.delete_campaign_after_cancelling_payments(uuid, uuid[])
  from public, anon, authenticated;
grant execute on function public.delete_campaign_after_cancelling_payments(uuid, uuid[])
  to service_role;
