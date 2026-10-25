-- ====================================================================
-- LifeDesk - Integrated Semester Project Database Schema
-- Database: PostgreSQL (Supabase)
-- Normalization: 3NF (Third Normal Form)
-- Security: Row Level Security (RLS) enabled on all tables
-- ====================================================================

-- 1. PROFILES TABLE (Linked with Supabase auth.users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text,
  email text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. ASSETS & PERSONAL BELONGINGS TABLE
create table if not exists public.assets (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  asset_name text not null,
  category text not null,
  purchase_date date,
  purchase_price numeric(12, 2) default 0.00 check (purchase_price >= 0),
  warranty_end_date date,
  notes text,
  created_at timestamptz default now()
);

-- 3. DOCUMENTS TABLE
create table if not exists public.documents (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  document_name text not null,
  category text not null,
  issue_date date,
  expiry_date date,
  notes text,
  created_at timestamptz default now()
);

-- 4. EXPENSES & INCOME TABLE
create table if not exists public.expenses (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  amount numeric(12, 2) not null check (amount > 0),
  type text default 'Expense' check (type in ('Expense', 'Income')),
  category text not null,
  expense_date date not null default current_date,
  payment_mode text default 'UPI',
  note text,
  is_recurring boolean default false,
  created_at timestamptz default now()
);

-- 5. BILLS & PAYMENT TRACKING TABLE
create table if not exists public.bills (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  bill_name text not null,
  amount numeric(12, 2) not null check (amount > 0),
  due_date date not null,
  status text default 'Pending' check (status in ('Pending', 'Paid', 'Overdue')),
  category text default 'Utilities',
  notes text,
  created_at timestamptz default now()
);

-- 6. REMINDERS & TASKS TABLE
create table if not exists public.reminders (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  due_date date not null,
  priority text default 'Medium' check (priority in ('Low', 'Medium', 'High')),
  status text default 'Pending' check (status in ('Pending', 'Completed')),
  notes text,
  created_at timestamptz default now()
);

-- 7. MAINTENANCE RECORDS TABLE (References Assets)
create table if not exists public.maintenance (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  asset_id uuid references public.assets(id) on delete set null,
  service_date date not null default current_date,
  description text not null,
  cost numeric(12, 2) default 0.00 check (cost >= 0),
  created_at timestamptz default now()
);

-- ====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Ensures each user can only see, insert, update, and delete their own rows
-- ====================================================================

-- Enable RLS on all 7 tables
alter table public.profiles enable row level security;
alter table public.assets enable row level security;
alter table public.documents enable row level security;
alter table public.expenses enable row level security;
alter table public.bills enable row level security;
alter table public.reminders enable row level security;
alter table public.maintenance enable row level security;

-- Profiles Policies
create policy "Users can view their own profile" 
  on public.profiles for select 
  using (auth.uid() = id);

create policy "Users can update their own profile" 
  on public.profiles for update 
  using (auth.uid() = id);

create policy "Users can insert their own profile" 
  on public.profiles for insert 
  with check (auth.uid() = id);

-- Assets Policies
create policy "Users can manage their own assets" 
  on public.assets for all 
  using (auth.uid() = user_id) 
  with check (auth.uid() = user_id);

-- Documents Policies
create policy "Users can manage their own documents" 
  on public.documents for all 
  using (auth.uid() = user_id) 
  with check (auth.uid() = user_id);

-- Expenses Policies
create policy "Users can manage their own expenses" 
  on public.expenses for all 
  using (auth.uid() = user_id) 
  with check (auth.uid() = user_id);

-- Bills Policies
create policy "Users can manage their own bills" 
  on public.bills for all 
  using (auth.uid() = user_id) 
  with check (auth.uid() = user_id);

-- Reminders Policies
create policy "Users can manage their own reminders" 
  on public.reminders for all 
  using (auth.uid() = user_id) 
  with check (auth.uid() = user_id);

-- Maintenance Policies
create policy "Users can manage their own maintenance records" 
  on public.maintenance for all 
  using (auth.uid() = user_id) 
  with check (auth.uid() = user_id);

-- ====================================================================
-- AUTOMATIC PROFILE CREATION TRIGGER
-- When a user signs up via Supabase Auth, automatically insert a row in profiles
-- ====================================================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email
  );
  return new;
end;
$$ language plpgsql security definer;

-- Drop trigger if already exists to prevent duplication
drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
