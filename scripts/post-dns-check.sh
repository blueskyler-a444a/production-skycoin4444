#!/usr/bin/env bash
# Read-only post-DNS verification. Does not change DNS, nameservers, or deploy anything.
set -euo pipefail

echo "Read-only post-DNS checks. This script does not change nameservers."

check_json() {
  local url="$1"
  echo "== ${url}"
  curl -fsS "${url}"
  echo
}

check_headers() {
  local url="$1"
  echo "== ${url}"
  curl -fsSI "${url}" | grep -iE 'HTTP/|strict-transport-security|content-security-policy|location' || true
}

check_json "https://skycoin4444.com/api/live"
check_json "https://skycoin4444.com/api/ready"
check_json "https://skycoin4444.com/api/health"
check_headers "https://skycoin4444.com/"
check_headers "https://www.skycoin4444.com/"
check_headers "https://skycoin4444.net/"
check_headers "https://www.skycoin4444.net/"
check_headers "https://skycoin4444.info/"
check_headers "https://www.skycoin4444.info/"
check_headers "https://skycoin4444.store/"
check_headers "https://www.skycoin4444.store/"
check_json "https://staging.skycoin4444.com/api/live"
check_json "https://staging.skycoin4444.com/api/ready"
echo "== founder media"
curl -fsS "https://skycoin4444.com/media/founder-1-glasses.jpg" -o /dev/null -w '%{http_code} %{content_type}\n'
