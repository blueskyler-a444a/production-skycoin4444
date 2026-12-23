# SKYCOIN4444 — Sprint 54: Public media fallbacks, honest preview states, and remaining hardening

Date: 2026-12-23

This sprint continued on `cursor/sprint-47-production-hardening-1c90` from Sprint 53 commit `1a560c3eab54465788dc72338c004e06bc51c47b`. Financial features and PGP registration stayed disabled. Railway stayed read-only. No Railway deploy, environment-variable edit, domain change, live DNS change, public go-live, or pull-request update was made.

## Goal
Stop Home and other public pages from requesting unconfigured object storage, replace leftover simulated public copy with honest states, and keep the production-hardening gates green without going live.

## Public media and object-storage fallbacks
Home previously requested founder photos from `/manus-storage/` and hid the failed images after HTTP 503. Original founder photos are not in the repository, so this sprint ships local SVG placeholders instead of inventing photographs.

- Bundled files live under `client/public/media/` and are referenced as `/media/*.svg`.
- Home, About, Dashboard, and Legendary Status now use those bundled files.
- About no longer loads an Unsplash portrait or shows a fake Online chip.
- `/manus-storage/*` still proxies configured object storage. When Forge storage is unset or a known legacy founder key fails, the proxy returns the matching local SVG with HTTP 200.
- Unknown keys still return HTTP 503. Path traversal keys still return HTTP 400.
- A 200 placeholder is not proof that object storage is configured.

Active client UI no longer references `manus.space` or `/manus-storage/` founder photos. Footer Live Demo and Home demo links now go to `/system-status`.

## Honest preview and empty states
Core routes now present styled signed-out, empty, disabled, or preview states instead of fabricated live numbers:

- `/` labels database platform counts and only pulses Online now when the count is greater than zero.
- `/explore` renders trending hashtags from `feed.trending` and a retry state if live streams fail.
- `/social` disables tips, sorts the Trending tab from the public feed, and shows an empty stories state.
- `/wallet` remains a gated preview with financial features disabled.
- `/about` uses Early access copy and unpublished/disabled stats.
- `/system-status` continues to report process health without claiming independent monitoring.
- `/mining` stays a rewards-disabled preview.
- `/messages` uses Direct message copy and disabled unavailable actions.
- `/profile/:id` matches the app route and keeps creator analytics unpublished.
- `/watch-earn`, linked from About, is now a watch preview with a local placeholder and no SKY444/XP counters.
- `/embed-sdk` no longer publishes a Manus demo host, fake API keys, or paid widget plans.
- `/school/certificate/:id` states that certificates are not issued.

Secondary simulated modules still exist elsewhere in the catalog. They were not rewritten in this sprint.

## Accessibility, tests, and cron-parser
- The HOPE AI command field is labeled.
- Keyboard tab order on Home starts at Skip to main content, and focused controls show a visible outline on desktop and 390px.
- `scripts/sprint54-media.test.mjs` covers bundled media, storage-proxy fallbacks, honest preview copy, and the BullMQ 5 / cron-parser constraint.
- Latest BullMQ 5 is `5.81.6` and still depends on `cron-parser@4.9.0`. The patched parser line is `>=5.10.1` and is used by BullMQ 6. A BullMQ 5 bump would not remove the advisory, and BullMQ 6 was not approved.

## Verification
| Gate | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | pass |
| `pnpm check` | pass |
| `pnpm lint` | pass |
| `pnpm test` | 2139/2139 |
| `pnpm test:static` | 210/210 with the live server |
| `pnpm release:gate:test` | 124/124 |
| `pnpm build` | pass |
| Live HTTP security / E2E | pass against `http://127.0.0.1:3000` |
| `caddy validate` | pass for production and staging |
| `pnpm db:verify` | pass, 168 schema tables present, 175 live tables |
| `pnpm audit` | 1 moderate, 0 critical/high/low |
| Browser CSP / overflow / images | pass on desktop and 390px for `/`, `/explore`, `/social`, `/wallet`, `/about`, `/system-status`, `/mining`, `/messages`, `/profile`, `/watch-earn`, `/embed-sdk`, and `/school/certificate/1` |

`/api/health` remained ok, database healthy, `financialFeaturesEnabled=false`, and `pgpRegistrationEnabled=false`. `/media/founder-portrait.svg` returned 200. Known legacy key `/manus-storage/skyler-tesla_b5964549.png` returned the local SVG with 200. Unknown keys returned 503. Checked pages reported zero CSP console violations, zero horizontal overflow, zero broken images, and zero `/manus-storage/` 503/404 media errors.

## Locally rehearsed vs unverified
- Rehearsed locally: MariaDB verify, live HTTP, Caddy syntax, bundled media, storage-proxy fallbacks, and browser CSP/overflow/image/focus checks.
- Template or unverified: Railway web deploy, Railway MySQL 9 migrate/`db:verify`, `staging.skycoin4444.com` HTTPS, Prometheus/blackbox scrape, connected alerting, and configured object storage.

## Limitations
- Object storage is still unconfigured. Public pages no longer depend on it.
- Railway staging remains undeployed from this sprint.
- Independent review, connected monitoring, leftover secondary simulated modules, one remaining moderate `cron-parser` advisory, and live domain go-live remain open.
- The platform is still an early-access evaluation candidate, not production-ready.

## Sprint 55 recommendations
1. After the operator confirms deploy, set any still-missing Railway variables, deploy staging, run `node dist/migrate.js`, then execute the Railway Staging Verification Checklist.
2. Configure object storage only if original uploaded media must be served; keep the local placeholders until then.
3. Connect `/api/live` and `/api/ready` to an external monitor.
4. Revisit `cron-parser` when BullMQ 5 can take a patched parser or when a BullMQ 6 upgrade is explicitly approved.
5. Keep `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled.
