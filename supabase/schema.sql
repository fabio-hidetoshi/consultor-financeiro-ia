-- Schema for consultor-financeiro-ia
-- Run this in the Supabase SQL editor (Project > SQL Editor > New query)

drop table if exists transactions;
drop table if exists accounts;

create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  description text not null,
  amount numeric not null,
  category text,
  date date not null,
  created_at timestamptz not null default now()
);

create index if not exists transactions_user_date_idx on transactions (user_id, date desc);

alter table transactions enable row level security;

create policy "Users can read their own transactions"
  on transactions for select
  using (auth.uid() = user_id);

create policy "Users can insert their own transactions"
  on transactions for insert
  with check (auth.uid() = user_id);

create policy "Users can delete their own transactions"
  on transactions for delete
  using (auth.uid() = user_id);
