-- Schema for consultor-financeiro-ia
-- Run this in the Supabase SQL editor (Project > SQL Editor > New query)

create table if not exists accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  pluggy_account_id text not null,
  pluggy_item_id text not null,
  name text not null,
  type text not null,
  balance numeric not null default 0,
  currency_code text not null default 'BRL',
  created_at timestamptz not null default now(),
  unique (user_id, pluggy_account_id)
);

create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid not null references accounts (id) on delete cascade,
  pluggy_transaction_id text not null,
  description text not null,
  amount numeric not null,
  category text,
  date date not null,
  created_at timestamptz not null default now(),
  unique (user_id, pluggy_transaction_id)
);

create index if not exists transactions_user_date_idx on transactions (user_id, date desc);

alter table accounts enable row level security;
alter table transactions enable row level security;

create policy "Users can read their own accounts"
  on accounts for select
  using (auth.uid() = user_id);

create policy "Users can read their own transactions"
  on transactions for select
  using (auth.uid() = user_id);

-- Writes happen from server-side API routes using the service role key,
-- which bypasses RLS, so no insert/update policies are defined here.
