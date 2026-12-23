-- Esquema inicial de Nuestra Historia.
-- Ejecutar una sola vez en el SQL Editor del proyecto Supabase.

create table if not exists public.family_accounts (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  password_salt text not null,
  password_hash text not null,
  role text not null default 'member' check (role in ('admin', 'member')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create unique index if not exists family_accounts_username_unique
  on public.family_accounts (username);

create unique index if not exists family_accounts_single_admin
  on public.family_accounts (role)
  where role = 'admin';

create index if not exists family_accounts_role_index
  on public.family_accounts (role);

create table if not exists public.family_sessions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.family_accounts(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists family_sessions_expiry_index
  on public.family_sessions (expires_at);

create table if not exists public.family_login_attempts (
  bucket_key text primary key,
  window_started_at timestamptz not null,
  failed_count integer not null default 0,
  blocked_until timestamptz
);

-- Las tablas no se exponen mediante la API automática de Supabase.
-- El servidor de Nuestra Historia se conecta con la cadena PostgreSQL privada.
alter table public.family_accounts enable row level security;
alter table public.family_sessions enable row level security;
alter table public.family_login_attempts enable row level security;
