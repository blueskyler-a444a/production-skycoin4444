#!/usr/bin/env bash
# Verify Drizzle migrations and database health against a real MySQL/MariaDB instance.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "DATABASE_URL is required" >&2
  exit 1
fi

if ! command -v mysql >/dev/null 2>&1 && ! command -v mariadb >/dev/null 2>&1; then
  echo "mysql or mariadb client is required" >&2
  exit 1
fi

MYSQL_BIN="$(command -v mariadb || command -v mysql)"

echo "Running Drizzle migrations..."
pnpm db:migrate

echo "Checking critical tables..."
python3 - <<'PY'
import os, re, subprocess, sys
from urllib.parse import urlparse

url = urlparse(os.environ["DATABASE_URL"])
db = url.path.lstrip("/")
user = url.username or ""
password = url.password or ""
host = url.hostname or "127.0.0.1"
port = str(url.port or 3306)
client = "mariadb" if subprocess.call(["bash", "-lc", "command -v mariadb >/dev/null"]) == 0 else "mysql"

schema = open("drizzle/schema.ts", encoding="utf8").read()
required = sorted(set(re.findall(r'mysqlTable\("([^"]+)"', schema)))
cmd = [client, f"-h{host}", f"-P{port}", f"-u{user}", f"-p{password}", "-N", "-e", "SHOW TABLES", db]
out = subprocess.check_output(cmd, text=True, stderr=subprocess.STDOUT)
present = set(out.split())
missing = [name for name in required if name not in present]
print(f"schema tables: {len(required)}")
print(f"database tables: {len(present)}")
if missing:
    print("missing tables:")
    print("\n".join(missing))
    sys.exit(1)
print("all schema.ts tables are present")
PY

echo "Database verification passed"
