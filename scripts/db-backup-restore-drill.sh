#!/usr/bin/env bash
# Logical backup/restore drill against a disposable database.
set -euo pipefail

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "DATABASE_URL is required" >&2
  exit 1
fi

DUMP_BIN="$(command -v mariadb-dump || command -v mysqldump || true)"
CLIENT_BIN="$(command -v mariadb || command -v mysql || true)"
if [[ -z "$DUMP_BIN" || -z "$CLIENT_BIN" ]]; then
  echo "mysqldump/mariadb-dump and a mysql client are required" >&2
  exit 1
fi

python3 - <<'PY'
import os, subprocess, tempfile
from urllib.parse import urlparse

url = urlparse(os.environ["DATABASE_URL"])
db = url.path.lstrip("/")
user = url.username or ""
password = url.password or ""
host = url.hostname or "127.0.0.1"
port = str(url.port or 3306)
restore_db = f"{db}_restore_drill"
dump_bin = "mariadb-dump" if subprocess.call(["bash", "-lc", "command -v mariadb-dump >/dev/null"]) == 0 else "mysqldump"
client = "mariadb" if subprocess.call(["bash", "-lc", "command -v mariadb >/dev/null"]) == 0 else "mysql"

def mysql(sql, database=None):
    cmd = [client, f"-h{host}", f"-P{port}", f"-u{user}", f"-p{password}", "-N", "-e", sql]
    if database:
        cmd.append(database)
    return subprocess.check_output(cmd, text=True, stderr=subprocess.STDOUT)

before = mysql("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE()", db).strip()
with tempfile.NamedTemporaryFile("w+", suffix=".sql", delete=False) as handle:
    dump_path = handle.name

subprocess.check_call([
    dump_bin, f"-h{host}", f"-P{port}", f"-u{user}", f"-p{password}",
    "--single-transaction", "--routines", "--triggers", db
], stdout=open(dump_path, "w"))

admin = ["sudo", "mariadb", "--socket=/run/mysqld/mysqld.sock"] if subprocess.call(["bash", "-lc", "sudo -n mariadb --socket=/run/mysqld/mysqld.sock -e 'SELECT 1' >/dev/null 2>&1"]) == 0 else None

def admin_sql(sql):
    if admin:
        subprocess.check_call(admin + ["-e", sql])
    else:
        mysql(sql)

admin_sql(f"DROP DATABASE IF EXISTS `{restore_db}`")
admin_sql(f"CREATE DATABASE `{restore_db}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")
admin_sql(f"GRANT ALL PRIVILEGES ON `{restore_db}`.* TO '{user}'@'{host}'")
subprocess.check_call([client, f"-h{host}", f"-P{port}", f"-u{user}", f"-p{password}", restore_db], stdin=open(dump_path))
after = mysql("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE()", restore_db).strip()
admin_sql(f"DROP DATABASE `{restore_db}`")

print(f"source tables: {before}")
print(f"restored tables: {after}")
if before != after:
    raise SystemExit("restore drill failed: table counts differ")
print("backup/restore drill passed")
PY
