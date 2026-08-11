-- Schema for consultor-financeiro-ia
-- Run this in the Supabase SQL editor (Project > SQL Editor > New query)

create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  description text not null,
  amount numeric not null,
  category text,
  date date not null,
  recurring_group_id uuid,
  created_at timestamptz not null default now()
);

alter table transactions add column if not exists recurring_group_id uuid;

create index if not exists transactions_user_date_idx on transactions (user_id, date desc);

alter table transactions enable row level security;

drop policy if exists "Users can read their own transactions" on transactions;
create policy "Users can read their own transactions"
  on transactions for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own transactions" on transactions;
create policy "Users can insert their own transactions"
  on transactions for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own transactions" on transactions;
create policy "Users can update their own transactions"
  on transactions for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete their own transactions" on transactions;
create policy "Users can delete their own transactions"
  on transactions for delete
  using (auth.uid() = user_id);

create table if not exists goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  target_amount numeric not null,
  target_date date,
  created_at timestamptz not null default now()
);

alter table goals enable row level security;

drop policy if exists "Users can read their own goals" on goals;
create policy "Users can read their own goals"
  on goals for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own goals" on goals;
create policy "Users can insert their own goals"
  on goals for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own goals" on goals;
create policy "Users can update their own goals"
  on goals for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own goals" on goals;
create policy "Users can delete their own goals"
  on goals for delete
  using (auth.uid() = user_id);
