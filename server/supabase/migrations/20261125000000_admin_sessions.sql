create table if not exists public.admins (
    username text primary key,
    password_hash text not null,
    is_active boolean not null default true
);

create table if not exists public.kiosk_admin_sessions (
    session_id uuid primary key,
    username text not null references public.admins(username),
    state text not null check (state in ('active', 'revoked', 'expired')),
    created_at timestamptz not null,
    expires_at timestamptz not null
);

create unique index if not exists kiosk_admin_sessions_one_active
    on public.kiosk_admin_sessions (state)
    where state = 'active';

alter table public.admins enable row level security;
alter table public.kiosk_admin_sessions enable row level security;
