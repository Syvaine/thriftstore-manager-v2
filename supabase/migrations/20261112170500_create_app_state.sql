create table if not exists public.app_state (
  id text primary key default 'default',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.app_state enable row level security;

drop policy if exists "Allow authenticated app state access" on public.app_state;
drop policy if exists "Allow public app state access" on public.app_state;
create policy "Allow authenticated app state access"
  on public.app_state
  for all
  to authenticated
  using (true)
  with check (true);

create or replace function public.touch_app_state_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists app_state_updated_at on public.app_state;
create trigger app_state_updated_at
before update on public.app_state
for each row execute function public.touch_app_state_updated_at();

create table if not exists public.customers (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  fb text not null default '',
  contact text not null default '',
  receiver text not null default '',
  address text not null default '',
  zone text not null,
  notes text not null default '',
  created_at timestamptz not null
);

create table if not exists public.batches (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null default '',
  date_opened timestamptz not null,
  date_closed timestamptz,
  bundle_cost numeric not null default 0,
  status text not null
);

create table if not exists public.orders (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  customer_id text not null,
  batch_id text not null,
  notes text not null default '',
  created_at timestamptz not null,
  cancelled boolean not null default false,
  cancelled_at timestamptz,
  delivered boolean not null default false,
  delivered_at timestamptz
);

create table if not exists public.items (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  order_id text not null,
  code text not null,
  price numeric not null default 0,
  status text not null,
  added_at timestamptz not null,
  cancelled_at timestamptz
);

create table if not exists public.payments (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  customer_id text not null,
  batch_id text not null,
  amount numeric not null default 0,
  method text not null,
  paid_at timestamptz not null,
  note text not null default ''
);

create table if not exists public.fees (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  customer_id text not null,
  amount numeric not null default 0,
  date timestamptz not null,
  paid boolean not null default false
);

create table if not exists public.prep (
  owner_id uuid not null references auth.users(id) on delete cascade,
  customer_id text not null,
  data jsonb not null default '{}'::jsonb,
  primary key (owner_id, customer_id)
);

create table if not exists public.settings (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  fee_inside numeric not null default 20,
  fee_outside numeric not null default 40,
  gcash text not null default '',
  payment_text text not null default 'COD on delivery',
  delivery_date text not null default '',
  presets jsonb not null default '[20, 35, 50, 100]'::jsonb,
  pin text not null default '1234'
);

do $$
declare
  table_name text;
begin
  foreach table_name in array array['customers', 'batches', 'orders', 'items', 'payments', 'fees', 'prep', 'settings']
  loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('drop policy if exists "Owner access" on public.%I', table_name);
    execute format(
      'create policy "Owner access" on public.%I for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid())',
      table_name
    );
  end loop;
end $$;
