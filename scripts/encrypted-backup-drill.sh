#!/usr/bin/env bash
# Safe encrypted MySQL restore drill. Requires a separate disposable RESTORE_DATABASE_URL.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export BACKUP_PASSPHRASE="${BACKUP_PASSPHRASE:-$(openssl rand -hex 32)}"
exec python3 "$ROOT/scripts/mysql-backup-restore-drill.py" --encrypted "$@"
