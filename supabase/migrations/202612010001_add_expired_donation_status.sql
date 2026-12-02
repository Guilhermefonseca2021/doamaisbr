alter table public.donations
  drop constraint if exists donations_payment_status_check;

alter table public.donations
  add constraint donations_payment_status_check
  check (
    payment_status in (
      'PENDING',
      'CONFIRMED',
      'RECEIVED',
      'OVERDUE',
      'EXPIRED',
      'REFUNDED',
      'CANCELLED'
    )
  );
