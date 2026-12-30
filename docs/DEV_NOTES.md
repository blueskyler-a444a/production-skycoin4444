## Live streaming upgrade — SKY LIVE

### Product direction

Build SKY LIVE as a moderated real-time broadcasting experience shared by SKY COMMUNITY and SKY SCHOOL. Treat this as planned scope until code, provider configuration, and end-to-end tests demonstrate otherwise.

### MVP scope

1. Live directory: scheduled, live-now, and replay states; category, language, and creator filters; accessible empty/loading/error states.
2. Creator studio: camera/microphone permission checks, device selection, stream preview, title/category/thumbnail, audience setting, start/end controls, and clear connection health.
3. Viewer experience: adaptive playback, mute/volume, captions where available, responsive player, live chat, reactions, report/block, and reconnect handling.
4. Rooms and events: scheduled rooms, classroom broadcasts, event details, host/co-host roles, and audience limits.
5. Replay: explicit creator consent, recording status indicator, retention controls, deletion workflow, and rights/DMCA process before public replay publication.
6. Notifications: opt-in follows and live alerts with rate limits and unsubscribe controls.
7. Admin/moderation: authenticated moderator queue, slow mode, chat timeout/ban, stream termination, evidence handling, appeals, and immutable audit events.

### Architecture and delivery constraints

- Prefer a managed WebRTC/real-time video provider for the first release rather than operating a custom media SFU. Evaluate provider latency, regional coverage, recording, captions, moderation hooks, concurrency limits, data residency, pricing, and export/exit costs before selection.
- Keep media transport separate from the application API. The API issues short-lived room/stream tokens after checking authentication, creator permissions, room state, and rate limits; provider secrets remain server-side.
- Persist stream metadata, room membership, scheduled events, moderation actions, consent, and replay references in the application database. Do not store raw video blobs in MySQL.
- Use signed webhooks with replay protection and idempotency for provider events. Validate webhook signatures and event ordering.
- Use short-lived playback/publish credentials, per-room authorization, origin restrictions where supported, and abuse/rate limits. Never expose provider master keys in browser bundles.
- Add operational metrics for stream start success, join success, time-to-first-frame, rebuffering, disconnects, concurrent viewers, chat delivery latency, moderation response, and provider spend.
- Provide graceful degraded states if video is unavailable: audio-only or event/chat-only only when explicitly supported; never display a fake live status.
- Do not add token-gated access, paid broadcasts, tips, payouts, gambling, or wallet dependencies to the MVP. Any monetization requires separate legal, payment, fraud, tax, and security review.

### Safety, privacy, and accessibility gates

- Default broadcasts to an appropriate audience setting; provide clear audience visibility before going live.
- Require host confirmation before broadcasting and before recording; visibly indicate recording to all participants.
- Provide report, block, mute, moderator escalation, rate limits, spam controls, and emergency stream termination.
- Define age-appropriate access, prohibited content rules, copyright takedown handling, retention periods, account deletion behavior, and incident response before public launch.
- Minimize collection of camera/microphone data; do not record by default. Explain permissions and revoke access when a session ends.
- Support keyboard navigation, screen-reader labels, captions where available, reduced motion, and low-bandwidth playback options.

### Sprint sequence and acceptance criteria

**Sprint A — Discovery and foundations**
- Audit existing live routes/components, auth/session model, database schema, deployment environment, and current dependencies.
- Select a provider only after documenting cost and security tradeoffs; add a provider interface so it can be replaced.
- Add schema/API contracts and feature flags with safe defaults (disabled until configured).
- Acceptance: architecture decision record, threat model, data-flow diagram, cost model, and no provider secrets in client code.

**Sprint B — Creator and viewer vertical slice**
- Implement scheduled/live/ended lifecycle, host authorization, provider token endpoint, publish UI, and playback UI.
- Acceptance: authorized host can start/end a test stream; unauthorized users cannot publish; viewers can join and reconnect; state is provider-backed, not mocked.

**Sprint C — Chat and moderation**
- Implement room-scoped chat, rate limiting, report/block, moderator actions, and audit log.
- Acceptance: blocked users cannot rejoin chat; moderators can remove abusive messages and terminate a stream; automated tests cover permission boundaries.

**Sprint D — Replays, events, and accessibility**
- Add explicit recording consent, replay retention/deletion, scheduled events, notifications, captions support, and low-bandwidth behavior.
- Acceptance: no recording starts without clear consent; deletion is verifiable; keyboard and screen-reader journeys pass.

**Sprint E — Release verification**
- Load-test concurrent joins and chat; test poor networks, provider outages, webhook retries, token expiry, and moderation incidents.
- Verify provider spend alerts, quotas, privacy disclosures, retention policy, incident runbook, backups, and rollback.
- Acceptance: staging end-to-end test evidence, security review, operational dashboard, and a documented go/no-go decision. Do not announce public availability before these gates pass.

### Initial implementation order

1. Audit the existing codebase before adding duplicate pages or services.
2. Build the provider adapter and feature-flagged API contract.
3. Deliver one end-to-end test broadcast in staging.
4. Add chat and moderation before inviting public creators.
5. Add replay only after consent and deletion controls work.
6. Run release gates and publish only verified capabilities.


## Live streaming upgrade — SKY LIVE

### Product direction

Build SKY LIVE as a moderated real-time broadcasting experience shared by SKY COMMUNITY and SKY SCHOOL. Treat this as planned scope until code, provider configuration, and end-to-end tests demonstrate otherwise.

### MVP scope

1. Live directory: scheduled, live-now, and replay states; category, language, and creator filters; accessible empty/loading/error states.
2. Creator studio: camera/microphone permission checks, device selection, stream preview, title/category/thumbnail, audience setting, start/end controls, and clear connection health.
3. Viewer experience: adaptive playback, mute/volume, captions where available, responsive player, live chat, reactions, report/block, and reconnect handling.
4. Rooms and events: scheduled rooms, classroom broadcasts, event details, host/co-host roles, and audience limits.
5. Replay: explicit creator consent, recording status indicator, retention controls, deletion workflow, and rights/DMCA process before public replay publication.
6. Notifications: opt-in follows and live alerts with rate limits and unsubscribe controls.
7. Admin/moderation: authenticated moderator queue, slow mode, chat timeout/ban, stream termination, evidence handling, appeals, and immutable audit events.

### Architecture and delivery constraints

- Prefer a managed WebRTC/real-time video provider for the first release rather than operating a custom media SFU. Evaluate provider latency, regional coverage, recording, captions, moderation hooks, concurrency limits, data residency, pricing, and export/exit costs before selection.
- Keep media transport separate from the application API. The API issues short-lived room/stream tokens after checking authentication, creator permissions, room state, and rate limits; provider secrets remain server-side.
- Persist stream metadata, room membership, scheduled events, moderation actions, consent, and replay references in the application database. Do not store raw video blobs in MySQL.
- Use signed webhooks with replay protection and idempotency for provider events. Validate webhook signatures and event ordering.
- Use short-lived playback/publish credentials, per-room authorization, origin restrictions where supported, and abuse/rate limits. Never expose provider master keys in browser bundles.
- Add operational metrics for stream start success, join success, time-to-first-frame, rebuffering, disconnects, concurrent viewers, chat delivery latency, moderation response, and provider spend.
- Provide graceful degraded states if video is unavailable: audio-only or event/chat-only only when explicitly supported; never display a fake live status.
- Do not add token-gated access, paid broadcasts, tips, payouts, gambling, or wallet dependencies to the MVP. Any monetization requires separate legal, payment, fraud, tax, and security review.

### Safety, privacy, and accessibility gates

- Default broadcasts to an appropriate audience setting; provide clear audience visibility before going live.
- Require host confirmation before broadcasting and before recording; visibly indicate recording to all participants.
- Provide report, block, mute, moderator escalation, rate limits, spam controls, and emergency stream termination.
- Define age-appropriate access, prohibited content rules, copyright takedown handling, retention periods, account deletion behavior, and incident response before public launch.
- Minimize collection of camera/microphone data; do not record by default. Explain permissions and revoke access when a session ends.
- Support keyboard navigation, screen-reader labels, captions where available, reduced motion, and low-bandwidth playback options.

### Sprint sequence and acceptance criteria

**Sprint A — Discovery and foundations**
- Audit existing live routes/components, auth/session model, database schema, deployment environment, and current dependencies.
- Select a provider only after documenting cost and security tradeoffs; add a provider interface so it can be replaced.
- Add schema/API contracts and feature flags with safe defaults (disabled until configured).
- Acceptance: architecture decision record, threat model, data-flow diagram, cost model, and no provider secrets in client code.

**Sprint B — Creator and viewer vertical slice**
- Implement scheduled/live/ended lifecycle, host authorization, provider token endpoint, publish UI, and playback UI.
- Acceptance: authorized host can start/end a test stream; unauthorized users cannot publish; viewers can join and reconnect; state is provider-backed, not mocked.

**Sprint C — Chat and moderation**
- Implement room-scoped chat, rate limiting, report/block, moderator actions, and audit log.
- Acceptance: blocked users cannot rejoin chat; moderators can remove abusive messages and terminate a stream; automated tests cover permission boundaries.

**Sprint D — Replays, events, and accessibility**
- Add explicit recording consent, replay retention/deletion, scheduled events, notifications, captions support, and low-bandwidth behavior.
- Acceptance: no recording starts without clear consent; deletion is verifiable; keyboard and screen-reader journeys pass.

**Sprint E — Release verification**
- Load-test concurrent joins and chat; test poor networks, provider outages, webhook retries, token expiry, and moderation incidents.
- Verify provider spend alerts, quotas, privacy disclosures, retention policy, incident runbook, backups, and rollback.
- Acceptance: staging end-to-end test evidence, security review, operational dashboard, and a documented go/no-go decision. Do not announce public availability before these gates pass.

### Initial implementation order

1. Audit the existing codebase before adding duplicate pages or services.
2. Build the provider adapter and feature-flagged API contract.
3. Deliver one end-to-end test broadcast in staging.
4. Add chat and moderation before inviting public creators.
5. Add replay only after consent and deletion controls work.
6. Run release gates and publish only verified capabilities.


## Messaging and calling upgrade — SKY CONNECT

### Product direction
Build SKY CONNECT as the private communication layer for SKYCOIN4444, integrated with SKY COMMUNITY, SKY SCHOOL, and SKY LIVE. This is planned scope until implementation and end-to-end verification prove availability.

### Messaging MVP
- One-to-one and group conversations with server-authoritative membership and permissions.
- Real-time message delivery, delivery/read states with user privacy controls, typing indicators, and online presence controls.
- Replies, reactions, edit/delete with clear edit history policy, message search, and conversation mute/archive.
- Voice notes and safe image/document attachments with size/type limits, malware scanning, and expiring signed download URLs.
- Block, report, spam throttling, rate limits, user-controlled notifications, and moderator escalation.
- Accessible, responsive inbox with pagination, offline/reconnect handling, and clear failed-send/retry states.

### Voice and video calling
- One-to-one voice/video calls first; add group calls only after capacity and moderation tests.
- Use a managed WebRTC provider initially; keep provider integration behind a replaceable adapter.
- Issue short-lived call credentials only after checking authenticated caller, recipient, relationship/block status, and room permissions.
- Include incoming-call accept/decline, ringing timeout, mute, camera toggle, device selection, speaker controls, call duration, reconnect, and explicit hang-up.
- Add screen sharing only after explicit user consent and clear sharing indicators.
- Do not silently record calls. Any recording requires explicit consent from all participants and visible recording status.
- Never expose provider master credentials or long-lived secrets in browser code.

### Privacy, safety, and security
- Define message retention, deletion semantics, account export/deletion, abuse escalation, and lawful request handling before launch.
- Encrypt transport; evaluate end-to-end encryption separately with a documented threat model, key recovery implications, multi-device behavior, and independent review. Do not claim E2EE unless verified.
- Protect attachments, call tokens, and message APIs with authorization checks, rate limits, abuse detection, and audit events for moderator actions.
- Blocked users cannot message or call the blocker; users can restrict who may contact them.
- Provide reporting, spam controls, age-appropriate defaults, and safety notices for unknown contacts.
- Minimize presence and read-receipt exposure; make these settings user-controllable.

### Delivery sequence and acceptance criteria
**Sprint A — Audit and design**
- Audit existing chat, notification, identity, database, and real-time infrastructure before adding duplicate systems.
- Document data model, provider options, cost limits, threat model, retention policy, and feature flags.
- Acceptance: architecture decision record, permission matrix, and no secrets in client bundles.

**Sprint B — Messaging vertical slice**
- Deliver authenticated one-to-one text messaging, conversation list, pagination, retry states, and block/report.
- Acceptance: messages persist and arrive across two independent accounts; unauthorized access is denied; reconnect does not duplicate messages.

**Sprint C — Group messaging and attachments**
- Add group membership/roles, reactions, replies, voice notes, and scanned attachments.
- Acceptance: membership changes revoke access; invalid/oversized files are rejected; report/block flows work.

**Sprint D — Voice/video calls**
- Deliver one-to-one voice and video with call lifecycle, short-lived tokens, device controls, and network recovery.
- Acceptance: two test accounts can complete calls on supported devices; denied permissions, missed calls, disconnects, and blocked contacts are handled correctly.

**Sprint E — Group calls and release verification**
- Add group calling and screen sharing only after capacity, consent, moderation, and accessibility tests pass.
- Load-test message delivery and call concurrency; test token expiry, provider outage, webhook retries, abuse scenarios, privacy controls, and spend alerts.
- Acceptance: staging end-to-end evidence, security review, operational runbook, and explicit go/no-go approval.

### Initial implementation order
1. Audit existing code and routes.
2. Complete secure one-to-one messaging before adding calling.
3. Add voice/video through a provider adapter and server-issued short-lived credentials.
4. Verify block/report, privacy, attachment safety, and recovery behavior.
5. Keep paid calling, call recording, monetization, and wallet dependencies out of the MVP.
6. Publish only capabilities verified in staging and production.
