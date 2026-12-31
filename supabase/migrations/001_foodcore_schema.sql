-- FoodCore Reusable PostgreSQL / Supabase Migration Schema
-- Developed by Olivier De Pro Digital Marketing Agency
-- Intended for duplicating FoodCore onto an independent Supabase project per client.

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null,
  phone text,
  default_address text,
  role text not null default 'customer' check (role in (
    'customer','owner','branch_manager','cashier','kitchen_staff',
    'inventory_officer','delivery_coordinator','finance_officer','content_editor'
  )),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.menu_categories (
  slug text primary key,
  name text not null,
  description text,
  sort_order int not null default 0
);

create table if not exists public.menu_items (
  id text primary key,
  slug text unique not null,
  name text not null,
  category_slug text references public.menu_categories(slug),
  price numeric(12,2) not null check (price >= 0),
  cost_estimate numeric(12,2) not null default 0,
  description text not null,
  portion_size text,
  prep_time_minutes int default 15,
  allergens text[] not null default '{}',
  allergens_verified boolean not null default false,
  allergen_note text,
  sold_out boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  user_id uuid references auth.users(id),
  customer_name text not null,
  customer_phone text not null,
  order_type text not null,
  status text not null default 'new',
  payment_method text not null,
  payment_status text not null default 'pending_payment',
  delivery_zone text,
  delivery_address text,
  table_number text,
  promo_code text,
  subtotal numeric(12,2) not null,
  discount numeric(12,2) not null default 0,
  tax numeric(12,2) not null,
  service_charge numeric(12,2) not null default 0,
  delivery_fee numeric(12,2) not null default 0,
  total numeric(12,2) not null,
  notes text,
  allergy_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  menu_item_id text not null references public.menu_items(id),
  quantity int not null check (quantity > 0 and quantity <= 50),
  unit_price numeric(12,2) not null,
  add_ons text[] not null default '{}',
  options text[] not null default '{}',
  instructions text
);

create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  user_id uuid references auth.users(id),
  guest_name text not null,
  guest_phone text not null,
  reservation_date date not null,
  reservation_time time not null,
  guests int not null check (guests between 1 and 60),
  table_preference text,
  special_requests text,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.catering_enquiries (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  user_id uuid references auth.users(id),
  event_type text not null,
  event_date date not null,
  guests int not null check (guests >= 5),
  location text not null,
  budget_range text,
  dietary_notes text,
  equipment_needs text,
  contact_name text not null,
  contact_phone text not null,
  status text not null default 'new',
  quote_amount numeric(12,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.orders enable row level security;
alter table public.reservations enable row level security;
alter table public.catering_enquiries enable row level security;

-- Example owner-scoped RLS policies
create policy "Users view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users view own orders" on public.orders for select using (auth.uid() = user_id);
create policy "Users view own reservations" on public.reservations for select using (auth.uid() = user_id);
create policy "Users view own enquiries" on public.catering_enquiries for select using (auth.uid() = user_id);
