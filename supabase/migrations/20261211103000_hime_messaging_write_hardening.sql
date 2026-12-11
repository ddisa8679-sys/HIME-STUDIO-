-- Tighten client-side write access: messages are immutable except read receipts.
drop policy if exists "HIME participants update conversations" on public.hime_conversations;
revoke update on public.hime_conversations from authenticated;
revoke update on public.hime_messages from authenticated;
grant update (read_at) on public.hime_messages to authenticated;
