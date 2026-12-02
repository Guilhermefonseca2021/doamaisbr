create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  email text not null,
  role text not null default 'USER' check (role in ('ADMIN', 'USER')),
  created_at timestamptz not null default now()
);

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text not null,
  content text not null default '',
  cover_image text,
  goal_amount numeric(12,2) not null check (goal_amount > 0),
  status text not null default 'DRAFT' check (status in ('DRAFT', 'PUBLISHED')),
  featured boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.campaign_images (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  image_url text not null,
  position integer not null default 0 check (position >= 0)
);

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  excerpt text not null default '',
  content text not null default '',
  cover_image text,
  category text not null default '',
  status text not null default 'DRAFT' check (status in ('DRAFT', 'PUBLISHED')),
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id),
  donor_name text,
  donor_email text,
  amount numeric(12,2) not null check (amount > 0),
  payment_method text not null check (payment_method in ('PIX', 'CREDIT_CARD')),
  payment_status text not null default 'PENDING'
    check (payment_status in ('PENDING', 'CONFIRMED', 'RECEIVED', 'OVERDUE', 'REFUNDED', 'CANCELLED')),
  gateway text not null default 'ASAAS',
  gateway_checkout_id text,
  gateway_payment_id text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  constraint donation_gateway_checkout_unique unique (gateway, gateway_checkout_id),
  constraint donation_gateway_payment_unique unique (gateway, gateway_payment_id)
);

create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  gateway text not null default 'ASAAS',
  event_id text not null,
  event_type text not null,
  donation_id uuid references public.donations(id),
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (gateway, event_id)
);

create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  setting_key text not null unique,
  setting_value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists campaigns_status_featured_idx on public.campaigns(status, featured);
create index if not exists campaigns_slug_idx on public.campaigns(slug);
create index if not exists articles_status_published_idx on public.articles(status, published_at desc);
create index if not exists articles_slug_idx on public.articles(slug);
create index if not exists donations_campaign_status_idx on public.donations(campaign_id, payment_status);
create index if not exists donations_created_idx on public.donations(created_at desc);
create index if not exists payment_events_donation_idx on public.payment_events(donation_id);

create or replace view public.campaign_totals as
select
  c.id as campaign_id,
  coalesce(sum(d.amount) filter (
    where d.payment_status in ('CONFIRMED', 'RECEIVED')
  ), 0) as raised_amount
from public.campaigns c
left join public.donations d on d.campaign_id = c.id
group by c.id;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'ADMIN'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles(id, name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', ''),
    coalesce(new.email, '')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists campaigns_set_updated_at on public.campaigns;
create trigger campaigns_set_updated_at
before update on public.campaigns
for each row execute function public.set_updated_at();

drop trigger if exists site_settings_set_updated_at on public.site_settings;
create trigger site_settings_set_updated_at
before update on public.site_settings
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_images enable row level security;
alter table public.articles enable row level security;
alter table public.donations enable row level security;
alter table public.payment_events enable row level security;
alter table public.site_settings enable row level security;

drop policy if exists "Profiles: owner can read" on public.profiles;
create policy "Profiles: owner can read"
on public.profiles for select
to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists "Profiles: owner can update" on public.profiles;
create policy "Profiles: owner can update"
on public.profiles for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists "Campaigns: public reads published" on public.campaigns;
create policy "Campaigns: public reads published"
on public.campaigns for select
to anon, authenticated
using (status = 'PUBLISHED' or public.is_admin());

drop policy if exists "Campaigns: admins manage" on public.campaigns;
create policy "Campaigns: admins manage"
on public.campaigns for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Campaign images: public reads published campaign" on public.campaign_images;
create policy "Campaign images: public reads published campaign"
on public.campaign_images for select
to anon, authenticated
using (
  exists (
    select 1 from public.campaigns c
    where c.id = campaign_id
      and (c.status = 'PUBLISHED' or public.is_admin())
  )
);

drop policy if exists "Campaign images: admins manage" on public.campaign_images;
create policy "Campaign images: admins manage"
on public.campaign_images for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Articles: public reads published" on public.articles;
create policy "Articles: public reads published"
on public.articles for select
to anon, authenticated
using (status = 'PUBLISHED' or public.is_admin());

drop policy if exists "Articles: admins manage" on public.articles;
create policy "Articles: admins manage"
on public.articles for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Donations: admins read" on public.donations;
create policy "Donations: admins read"
on public.donations for select
to authenticated
using (public.is_admin());

drop policy if exists "Payment events: admins read" on public.payment_events;
create policy "Payment events: admins read"
on public.payment_events for select
to authenticated
using (public.is_admin());

drop policy if exists "Site settings: public reads" on public.site_settings;
create policy "Site settings: public reads"
on public.site_settings for select
to anon, authenticated
using (true);

drop policy if exists "Site settings: admins manage" on public.site_settings;
create policy "Site settings: admins manage"
on public.site_settings for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

insert into storage.buckets (id, name, public)
values ('campaign-assets', 'campaign-assets', true)
on conflict (id) do nothing;
