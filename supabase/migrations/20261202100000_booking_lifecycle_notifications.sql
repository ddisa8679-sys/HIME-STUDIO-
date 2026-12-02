-- HIME STUDIO: validate booking lifecycle on the database and notify both parties.
-- The trigger is authoritative; client-side controls are only a convenience.

create or replace function public.hime_validate_booking_lifecycle()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  actor uuid := auth.uid();
begin
  if tg_op = 'INSERT' then
    if actor is not null and actor <> new.client_id then
      raise exception 'Only the booking client can create this request'
        using errcode = '42501';
    end if;
    if new.client_id = new.master_id then
      raise exception 'A master cannot book themselves'
        using errcode = '22023';
    end if;
    if new.status is distinct from 'pending' then
      raise exception 'New bookings must start as pending'
        using errcode = '22023';
    end if;
    new.updated_at := now();
    return new;
  end if;

  if actor is not null and actor not in (old.client_id, old.master_id) then
    raise exception 'You are not a participant in this booking'
      using errcode = '42501';
  end if;

  if new.client_id is distinct from old.client_id
     or new.master_id is distinct from old.master_id then
    raise exception 'Booking participants cannot be changed'
      using errcode = '42501';
  end if;

  if new.status is distinct from old.status then
    if old.status in ('cancelled', 'completed') then
      raise exception 'This booking is already closed'
        using errcode = '22023';
    end if;

    if new.status = 'confirmed' then
      if old.status <> 'pending' or (actor is not null and actor <> old.master_id) then
        raise exception 'Only the master can confirm a pending booking'
          using errcode = '42501';
      end if;
    elsif new.status = 'completed' then
      if old.status <> 'confirmed' or (actor is not null and actor <> old.master_id) then
        raise exception 'Only the master can complete a confirmed booking'
          using errcode = '42501';
      end if;
    elsif new.status = 'cancelled' then
      if old.status not in ('pending', 'confirmed') then
        raise exception 'Only active bookings can be cancelled'
          using errcode = '22023';
      end if;
    else
      raise exception 'Unsupported booking status transition'
        using errcode = '22023';
    end if;
  end if;

  if new.starts_at is distinct from old.starts_at
     or new.ends_at is distinct from old.ends_at then
    if old.status <> 'confirmed'
       or new.status <> old.status
       or new.starts_at <= now()
       or (actor is not null and actor not in (old.client_id, old.master_id)) then
      raise exception 'Only a confirmed future booking can be rescheduled'
        using errcode = '42501';
    end if;
    if new.ends_at <= new.starts_at then
      raise exception 'Booking end must be after start'
        using errcode = '22007';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists hime_validate_booking_lifecycle on public.bookings;
create trigger hime_validate_booking_lifecycle
before insert or update on public.bookings
for each row execute function public.hime_validate_booking_lifecycle();

create or replace function public.hime_booking_lifecycle_notifications()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.notifications(user_id, booking_id, kind, title, body)
    values (
      new.master_id, new.id, 'booking_requested',
      'Новая заявка на запись',
      'Клиент отправил заявку на ' || to_char(new.starts_at, 'DD.MM.YYYY HH24:MI') || '. Открой кабинет HIME STUDIO, чтобы подтвердить или отменить её.'
    );
    return new;
  end if;

  if new.status is distinct from old.status then
    if new.status = 'confirmed' then
      insert into public.notifications(user_id, booking_id, kind, title, body)
      values (new.client_id, new.id, 'booking_confirmed',
        'Запись подтверждена',
        'Мастер подтвердил запись на ' || to_char(new.starts_at, 'DD.MM.YYYY HH24:MI') || '.');
    elsif new.status = 'cancelled' then
      insert into public.notifications(user_id, booking_id, kind, title, body)
      values (
        case when auth.uid() = new.client_id then new.master_id else new.client_id end,
        new.id, 'booking_cancelled', 'Запись отменена',
        'Запись на ' || to_char(new.starts_at, 'DD.MM.YYYY HH24:MI') || ' отменена.'
      );
    elsif new.status = 'completed' then
      insert into public.notifications(user_id, booking_id, kind, title, body)
      values (new.client_id, new.id, 'review_requested',
        'Как прошёл визит?',
        'Оставь отзыв о мастере после посещения HIME STUDIO.');
    end if;
  elsif new.starts_at is distinct from old.starts_at
     or new.ends_at is distinct from old.ends_at then
    insert into public.notifications(user_id, booking_id, kind, title, body)
    values
      (new.client_id, new.id, 'booking_rescheduled', 'Время записи изменено',
       'Новое время: ' || to_char(new.starts_at, 'DD.MM.YYYY HH24:MI') || '.'),
      (new.master_id, new.id, 'booking_rescheduled', 'Время записи изменено',
       'Новое время: ' || to_char(new.starts_at, 'DD.MM.YYYY HH24:MI') || '.');
  end if;

  return new;
end;
$$;

drop trigger if exists hime_booking_lifecycle_notifications on public.bookings;
create trigger hime_booking_lifecycle_notifications
after insert or update of status, starts_at, ends_at on public.bookings
for each row execute function public.hime_booking_lifecycle_notifications();

revoke all on function public.hime_validate_booking_lifecycle() from public, anon, authenticated;
revoke all on function public.hime_booking_lifecycle_notifications() from public, anon, authenticated;
