#!/usr/bin/env bash
# Safe deployment helper. This script never pushes, never calls an external
# deploy API, and never changes DNS. Follow GO_LIVE_RUNBOOK.md on the host.
set -euo pipefail

echo "SKYCOIN4444 deployment is operator-controlled."
echo "This script does not deploy, publish, or update DNS."
echo "Read GO_LIVE_RUNBOOK.md for staging, cutover, and rollback."

if [[ "${CONFIRM_GO_LIVE:-}" == "yes" ]]; then
  echo "CONFIRM_GO_LIVE=yes was set, but live cutover is still a manual runbook step."
fi

echo "Refusing automatic deployment."
exit 1
