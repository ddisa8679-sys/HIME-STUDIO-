-- Restrict rewards ledger to read-only access and award points only when the master completes a booking.
revoke insert, update, delete on public.hime_reward_ledger from authenticated;
grant select on public.hime_reward_ledger to authenticated;

create or replace function public.hime_award_booking_points()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.status = 'completed'
     and old.status is distinct from 'completed'
     and auth.uid() = new.master_id then
    insert into public.hime_reward_ledger(user_id, booking_id, points, reason)
    values (new.client_id, new.id, 10, 'Бонус за завершённую запись')
    on conflict (booking_id) do nothing;
  end if;
  return new;
end;
$$;
