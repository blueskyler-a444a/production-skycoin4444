# SkyLive Deep

Stacked PR; domain logic + design in `shared/sky-live.ts`, tests in
`shared/sky-live.test.ts`. **Honest status:** implemented/tested logic;
not deployed, not operational — no ingest/transcoding/CDN is provisioned
by this PR. Simulated credits only.

## Transport

- WebRTC (SFU) for hosts/guests and interactive rooms (sub-second target).
- HLS via CDN for large audiences; ABR ladder 1080p→audio-only with
  low-power and audio-only modes; simulcast layers from publishers.
- Targets are design goals, not measured claims; baseline before claiming.

## Creator

Go-live, scheduling, co-hosts (max 4), guests, screen share, overlays/
scenes (lower-third, shop shelf, charity total; never covering captions),
private/ticketed sessions in simulated credits, tips capped at 500
credits with 80/10/10 creator/charity/platform split (payouts disabled
until legal/payment verification), shop shelf SKUs on stream.

## Audience

Moderated chat with personhood gate, slow mode, follower-only, raid
protection; reactions, live polls (one person one vote), Q&A queue,
live captions + HOPE translation (labeled AI), low-power audio mode,
picture-in-picture with captions, replay chapters.

## Recording & highlights

Recording/replay with host retention + delete/export, clips policy
(disabled when kids on stream; attribution required), HOPE highlights
proposed from audience peaks and approved by host before publishing.

## Formats

Games spectating with consent + labeled agent commentators (no betting
odds language), live classes (HLS lecture + WebRTC Q&A at scale),
language rooms, charity telethons with hash-chained transparent totals
and matching pools.

## Safety & health

Stream keys hashed at rest, shown once, one-tap rotation, ingest-only
scope, leak response; raid detection + gates with appeal path; slow
mode; personhood; copyright workflow (mute/flag/appeal/human review);
stream health score + advice; operator analytics.

## Infra phases

1. Rooms first: WebRTC SFU, recording to object storage, captions.
2. HLS audience: RTMP/SRT ingest, transcoding ladder, CDN, clips.
3. Scale + cost: multi-region ingest, storage lifecycle, per-stream
   cost metering, load tests (viewer ramp, chat flood, failover).

Cost estimator uses caller-supplied unit costs — planning only; measure
real invoices before pricing.
