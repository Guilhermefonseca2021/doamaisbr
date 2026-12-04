create index if not exists donations_history_created_at_id_idx
  on public.donations(created_at desc, id desc);

create index if not exists donations_admin_summary_idx
  on public.donations(payment_status) include (amount)
  where payment_status in ('PENDING', 'CONFIRMED', 'RECEIVED');

create or replace function public.get_donation_admin_summary()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'totalRaised',
    coalesce(sum(amount) filter (where payment_status in ('CONFIRMED', 'RECEIVED')), 0),
    'confirmedCount',
    count(*) filter (where payment_status in ('CONFIRMED', 'RECEIVED')),
    'pendingCount',
    count(*) filter (where payment_status = 'PENDING')
  )
  from public.donations
  where payment_status in ('PENDING', 'CONFIRMED', 'RECEIVED');
$$;

revoke all on function public.get_donation_admin_summary()
  from public, anon, authenticated;
grant execute on function public.get_donation_admin_summary()
  to service_role;
