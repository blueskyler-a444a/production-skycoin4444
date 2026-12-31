#!/usr/bin/env bash
# Safe logical MySQL restore drill. Requires a separate disposable RESTORE_DATABASE_URL.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
exec python3 "$ROOT/scripts/mysql-backup-restore-drill.py" "$@"
