alter table public.hime_ai_usage drop constraint if exists hime_ai_usage_assistant_check;
alter table public.hime_ai_usage add constraint hime_ai_usage_assistant_check
  check (assistant in ('assistant','nail-advisor','master','photo-studio','admin'));