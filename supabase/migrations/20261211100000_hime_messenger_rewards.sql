-- HIME STUDIO: messaging and loyalty foundation
create table if not exists public.hime_conversations (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references auth.users(id) on delete cascade,
  master_id uuid not null references auth.users(id) on delete cascade,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint hime_conversations_distinct_participants check (client_id <> master_id),
  constraint hime_conversations_unique_pair unique (client_id, master_id)
);
create index if not exists hime_conversations_client_recent on public.hime_conversations(client_id, last_message_at desc);
create index if not exists hime_conversations_master_recent on public.hime_conversations(master_id, last_message_at desc);

create table if not exists public.hime_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.hime_conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists hime_messages_conversation_recent on public.hime_messages(conversation_id, created_at desc);

alter table public.hime_conversations enable row level security;
alter table public.hime_messages enable row level security;

drop policy if exists "HIME participants read conversations" on public.hime_conversations;
create policy "HIME participants read conversations" on public.hime_conversations for select to authenticated
using (auth.uid() = client_id or auth.uid() = master_id);

drop policy if exists "HIME participants create conversations" on public.hime_conversations;
create policy "HIME participants create conversations" on public.hime_conversations for insert to authenticated
with check (
  (auth.uid() = client_id and exists(select 1 from public.master_profiles mp where mp.user_id = master_id and mp.is_visible = true))
  or
  (auth.uid() = master_id and exists(select 1 from public.profiles p where p.user_id = client_id and p.role = 'client'))
);

drop policy if exists "HIME participants update conversations" on public.hime_conversations;
create policy "HIME participants update conversations" on public.hime_conversations for update to authenticated
using (auth.uid() = client_id or auth.uid() = master_id)
with check (auth.uid() = client_id or auth.uid() = master_id);

drop policy if exists "HIME participants read messages" on public.hime_messages;
create policy "HIME participants read messages" on public.hime_messages for select to authenticated
using (exists(select 1 from public.hime_conversations c where c.id = conversation_id and (c.client_id = auth.uid() or c.master_id = auth.uid())));

drop policy if exists "HIME participants send messages" on public.hime_messages;
create policy "HIME participants send messages" on public.hime_messages for insert to authenticated
with check (sender_id = auth.uid() and exists(select 1 from public.hime_conversations c where c.id = conversation_id and (c.client_id = auth.uid() or c.master_id = auth.uid())));

drop policy if exists "HIME participants mark messages read" on public.hime_messages;
create policy "HIME participants mark messages read" on public.hime_messages for update to authenticated
using (exists(select 1 from public.hime_conversations c where c.id = conversation_id and (c.client_id = auth.uid() or c.master_id = auth.uid())))
with check (exists(select 1 from public.hime_conversations c where c.id = conversation_id and (c.client_id = auth.uid() or c.master_id = auth.uid())));

create or replace function public.hime_touch_conversation()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  update public.hime_conversations set last_message_at = new.created_at where id = new.conversation_id;
  return new;
end;
$$;
drop trigger if exists hime_message_touch_conversation on public.hime_messages;
create trigger hime_message_touch_conversation after insert on public.hime_messages
for each row execute function public.hime_touch_conversation();

-- Non-cash loyalty points: 10 points for each booking completed, exactly once.
create table if not exists public.hime_reward_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  booking_id uuid not null references public.bookings(id) on delete cascade,
  points integer not null check (points > 0),
  reason text not null default 'Посещение завершено',
  created_at timestamptz not null default now(),
  constraint hime_reward_booking_unique unique (booking_id)
);
create index if not exists hime_reward_user_recent on public.hime_reward_ledger(user_id, created_at desc);
alter table public.hime_reward_ledger enable row level security;
drop policy if exists "Users read own HIME rewards" on public.hime_reward_ledger;
create policy "Users read own HIME rewards" on public.hime_reward_ledger for select to authenticated using (user_id = auth.uid());

create or replace function public.hime_award_booking_points()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.status = 'completed' and old.status is distinct from 'completed' then
    insert into public.hime_reward_ledger(user_id, booking_id, points, reason)
    values (new.client_id, new.id, 10, 'Бонус за завершённую запись')
    on conflict (booking_id) do nothing;
  end if;
  return new;
end;
$$;
drop trigger if exists hime_booking_award_points on public.bookings;
create trigger hime_booking_award_points after update of status on public.bookings
for each row execute function public.hime_award_booking_points();
