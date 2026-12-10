-- HIME STUDIO AI request audit and privacy-safe usage counters.
create table if not exists public.hime_ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  assistant text not null check (assistant in ('assistant','nail-advisor','master','photo-studio')),
  model text not null,
  created_at timestamptz not null default now()
);
create index if not exists hime_ai_usage_user_created_idx on public.hime_ai_usage(user_id, created_at desc);
alter table public.hime_ai_usage enable row level security;
revoke all on public.hime_ai_usage from anon, authenticated;
