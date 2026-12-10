# HIME AI provider setup

The HIME AI Edge Function is deployed server-side. The mobile app never receives provider credentials.

## Required Supabase Edge Function secret
Set one of these names in Supabase Dashboard → Edge Functions → Secrets:
- `AI_PROVIDER_API_KEY` (preferred)
- `OPENAI_API_KEY` (also accepted)

The value must be a valid API key for the OpenAI-compatible provider.

## Optional secrets
- `AI_PROVIDER_MODEL`: defaults to `gpt-4.1-mini`.
- `AI_PROVIDER_URL`: defaults to `https://api.openai.com/v1/chat/completions` for OpenAI-compatible providers.

Supabase provides `SUPABASE_URL`, `SUPABASE_ANON_KEY` (or `SUPABASE_PUBLISHABLE_KEY`), and `SUPABASE_SERVICE_ROLE_KEY` to the Edge Function runtime. Do not copy any server key into the mobile app.

## Safety and limits
- JWT verification is enabled at the Edge Function gateway.
- The function independently validates the Supabase user and reads the trusted role from `public.profiles`.
- Master-only modules are rejected for client accounts.
- Request text is capped; provider calls time out.
- Requests are limited to 20 per user per 10 minutes.
- Only assistant name, model, user ID, and timestamp are logged. Prompt text is not stored.
