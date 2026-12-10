# HIME STUDIO AI Ecosystem — implementation roadmap

## Current baseline (verified from repository)
- Mobile stack: Expo SDK 52, React Native 0.76.5, TypeScript, Supabase JS.
- Existing app roles: client and master; owner/admin workspace already exists.
- Existing product capabilities include master discovery, service listings, booking requests, working hours, waitlist, reviews, favorites, notifications, portfolio media, support, reports, and subscription groundwork.
- Existing Supabase Edge Function: `import-nail-designs` (JWT verification enabled).
- HIME Intelligence includes distinct client, master, and admin tools: HIME Assistant, Nail Advisor, Smart Booking, AI Master, AI Photo Studio, and AI Admin Copilot.
- Smart Booking reads live master profiles/services and routes into the existing booking calendar. AI Master reads today's bookings/tasks. AI Admin reads moderation/support queues and never performs moderation actions.
- Photo Studio crops, uploads and publishes portfolio images; it can draft captions. It does not claim to alter nail artwork.
- The AI gateway verifies the Supabase session, trusted role/admin membership, applies per-user limits, and keeps provider credentials server-side.
- Model-generated replies require `AI_PROVIDER_API_KEY` or `OPENAI_API_KEY` in Supabase Edge Function secrets. Transparent local fallbacks are used when the provider is unavailable.

## Current blockers and audit findings
- Supabase project `xtvjojfkphqbssafefyz` has been restored and reports `ACTIVE_HEALTHY`.
- Live inspection confirmed the app's core tables exist and have RLS enabled. Current project tables contain no user rows.
- Remote migration history and repository migration filenames/versions do not fully align. Reconcile this history before future broad schema changes.
- The additive HIME AI usage migrations were applied and verified: RLS is enabled, and anon/authenticated roles have no table grants.
- Edge Function `hime-ai` is deployed and active with JWT verification enabled.
- The model provider secret is not readable or configurable through the currently connected tools. Do not place provider secrets in the mobile bundle.

## Sprint 1 — Foundation and product shell
1. Add the HIME Intelligence navigation entry and role-aware module hub.
2. Keep the screen explicitly marked as a preview until a server-side AI endpoint exists.
3. Restore and inspect Supabase only after confirming any applicable cost/plan implications with the owner.
4. Compare the live schema with all repository migrations; create a development-only migration path and test RLS before merging.
5. Run TypeScript checks, Android build, and client/master/admin smoke tests.

Acceptance criteria:
- The app can open the AI hub from the bottom navigation.
- Client and master see the appropriate module cards.
- The UI clearly states that AI is not connected yet.
- Existing booking, auth, and profile flows remain unchanged.
- No AI secrets are included in the client application.

## Sprint 2 — Secure AI gateway
- Choose provider/model and approve a usage budget.
- Implement an authenticated Supabase Edge Function (or equivalent server endpoint).
- Verify user identity server-side; derive role from trusted server-side data, never editable user metadata.
- Add request validation, per-user rate limits, usage logging, timeouts, safe error responses, and prompt-size limits.
- Store provider keys only as server secrets.
- Add a provider abstraction so the model can be changed without rewriting the app.

## Sprint 3 — Client AI
- HIME AI Assistant: FAQs, service discovery, and guided booking hand-off.
- AI Nail Advisor: image/text preference intake and style suggestions. It must not diagnose medical conditions or claim certainty from photos.
- Smart Booking: read actual availability and present options; the user must confirm before a booking is created.
- Persist only the minimum conversation data needed, with clear retention and deletion controls.

## Sprint 4 — Master AI
- Daily schedule summaries and draft replies.
- Service description and social-caption drafting.
- Availability gap suggestions and booking summaries.
- AI Photo Studio for lighting/background/cropping assistance; preserve the real nail design and label generated/altered backgrounds.

## Sprint 5 — Admin AI
- Moderation triage for reports and reviews, with human approval for actions.
- Support ticket summaries and draft responses.
- Operational reports and anomaly flags.
- Append-only audit records for privileged actions; never let the model execute account bans/deletions directly.

## Sprint 6 — Quality, privacy, and monetization
- Role-based end-to-end tests, prompt injection tests, rate-limit tests, and cost monitoring.
- Clear AI disclosure, user consent, privacy/retention settings, and age-appropriate handling.
- Only then evaluate HIME Premium quotas and paid AI features.

## Agent ownership
- Figma: editable screen flows, component system, and interaction states.
- GitHub: implementation, tests, reviewable feature branches, and commits.
- Supabase: schema/RLS, Edge Functions, storage, and usage telemetry.
- Replit/Lovable: isolated prototypes only; do not make them competing sources of truth for production code.
- ChatGPT: orchestration, acceptance criteria, code review, and release checklist.
