-- Portfolio tables for NQIT
-- Tracks user holdings and historical portfolio value

create table if not exists public.portfolio_positions (
  id uuid default gen_random_uuid() primary key,
  user_id text not null,
  symbol text not null,
  quantity numeric not null,
  avg_price numeric not null,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  constraint portfolio_positions_symbol_fk foreign key (symbol) references public.prices( symbol)
);

create table if not exists public.portfolio_history (
  id uuid default gen_random_uuid() primary key,
  user_id text not null,
  total_value numeric not null,
  timestamp timestamp with time zone default now()
);

-- Indexes for faster queries
create index if not exists portfolio_positions_user_id_idx on public.portfolio_positions(user_id);
create index if not exists portfolio_history_user_id_idx on public.portfolio_history(user_id);
create index if not exists portfolio_history_timestamp_idx on public.portfolio_history(timestamp);

-- Enable RLS for portfolio tables
alter table public.portfolio_positions enable row level security;
alter table public.portfolio_history enable row level security;

-- RLS Policies (users can only see their own data)
create policy "Users can view their own positions" on public.portfolio_positions
  for select using (user_id = current_user_id());
create policy "Users can insert their own positions" on public.portfolio_positions
  for insert with check (user_id = current_user_id());
create policy "Users can update their own positions" on public.portfolio_positions
  for update using (user_id = current_user_id());
create policy "Users can delete their own positions" on public.portfolio_positions
  for delete using (user_id = current_user_id());

create policy "Users can view their own history" on public.portfolio_history
  for select using (user_id = current_user_id());
create policy "Users can insert their own history" on public.portfolio_history
  for insert with check (user_id = current_user_id());
