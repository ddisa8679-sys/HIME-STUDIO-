# HIME STUDIO AI Ecosystem — implementation roadmap

## Current baseline (verified from repository)
- Mobile stack: Expo SDK 52, React Native 0.76.5, TypeScript, Supabase JS.
- Existing app roles: client and master; owner/admin workspace already exists.
- Existing product capabilities include master discovery, service listings, booking requests, working hours, waitlist, reviews, favorites, notifications, portfolio media, support, reports, and subscription groundwork.
- Existing Supabase Edge Function: `import-nail-designs` (JWT verification enabled).
- HIME Intelligence now has distinct client/master modules, database-backed booking/master summaries, portfolio upload, and a secure Edge Function integration point.
- The AI gateway verifies the Supabase session and reads the trusted role from `profiles`; provider credentials remain server-side.
- Live model replies remain disabled until `AI_PROVIDER_API_KEY` is configured in Supabase Edge Function secrets.

## Current blockers and audit findings
- Supabase project `xtvjojfkphqbssafefyz` currently reports `INACTIVE`. Database table inspection, migration history, and security checks are unavailable until the project is restored.
- Repository draft status notes migration/schema drift: several tables used by the app and admin workspace may not exist in the live database. This must be reconciled against the active database before AI features depend on it.
- Do not apply schema changes to production during the initial audit.
- No AI provider, model, or API budget has been selected. Do not place provider secrets in the mobile bundle.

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
