# Monitoring templates

These files are templates. This repository does not connect an external monitor and does not deploy Railway.

Railway staging and production web services are already connected to `blueskyler-a444a/production-skycoin4444@main` and currently run commit `67e1548`. Staging is reachable at `https://staging.skycoin4444.com` and `https://skycoin4444-web-staging.up.railway.app`. Production is reachable at `https://skycoin4444-web-production.up.railway.app`. Connecting an external monitor remains an operator step.

## Probe targets

Use these hosts after the operator confirms the current deploy:

| Probe | URL | Interval | Alert |
| --- | --- | --- | --- |
| Liveness | `https://staging.skycoin4444.com/api/live` | 30s | down for 2 minutes |
| Readiness | `https://staging.skycoin4444.com/api/ready` | 30s | down for 5 minutes |
| Health | `https://staging.skycoin4444.com/api/health` | 60s | use for degraded database status |

`/api/ready` is the Railway deploy healthcheck because it returns 503 when MySQL is unreachable. `/api/live` only proves the Node process is up.

## Wire an external uptime monitor

1. Create HTTPS checks for `/api/live` and `/api/ready`.
2. Expect HTTP 200. `/api/live` returns `{status:"live", timestamp}` with `Cache-Control: no-store`. `/api/ready` returns `{status:"ready", database:"healthy", timestamp}` or HTTP 503. `/api/health` also sends `Cache-Control: no-store`.
3. Treat 503 on `/api/ready` as a database incident.
4. Alert if liveness fails for 2 minutes or readiness fails for 5 minutes.
5. After production cutover, point the same checks at `https://skycoin4444.com/api/live` and `https://skycoin4444.com/api/ready`.
6. Add a TLS expiry warning at 14 days.
7. Keep financial features and PGP registration disabled while monitoring.
8. Rehearse locally with `node scripts/smoke-verify.mjs`. Do not print secrets from probe responses.

Prometheus users can run blackbox_exporter with `blackbox.yml` and scrape `prometheus.yml`. Alert rules live in `alerts.yml`.

## Local probe rehearsal

These commands are read-only. They do not connect an external monitor.

```bash
curl -fsS http://127.0.0.1:3000/api/live
curl -fsS http://127.0.0.1:3000/api/ready
curl -fsS http://127.0.0.1:3000/api/health
SMOKE_BASE_URL=http://127.0.0.1:3000 node scripts/smoke-verify.mjs
```

After DNS answers, use `bash scripts/post-dns-check.sh`. That script only curls the documented hosts and does not change nameservers.
