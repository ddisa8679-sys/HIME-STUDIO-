-- Restrict AI usage ledger access to the Edge Function service role only.
drop policy if exists "Service role manages HIME AI usage" on public.hime_ai_usage;
create policy "Service role manages HIME AI usage"
  on public.hime_ai_usage
  for all
  to service_role
  using (true)
  with check (true);