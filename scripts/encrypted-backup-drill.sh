#!/usr/bin/env bash
# Encrypted backup/restore drill against a disposable database.
# Never drops or overwrites the source database.
set -euo pipefail

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "DATABASE_URL is required" >&2
  exit 1
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORKDIR="$(mktemp -d)"
trap 'rm -rf "$WORKDIR"' EXIT

export BACKUP_PASSPHRASE="${BACKUP_PASSPHRASE:-$(openssl rand -hex 32)}"
export DRILL_ROOT="$ROOT"
export DRILL_WORKDIR="$WORKDIR"

python3 - <<'PY'
import os, subprocess, hashlib
from urllib.parse import urlparse

url = urlparse(os.environ["DATABASE_URL"])
db = url.path.lstrip("/")
user = url.username or ""
password = url.password or ""
host = url.hostname or "127.0.0.1"
port = str(url.port or 3306)
restore_db = f"{db}_encrypted_restore_drill"
workdir = os.environ["DRILL_WORKDIR"]
root = os.environ["DRILL_ROOT"]
dump_bin = "mariadb-dump" if subprocess.call(["bash", "-lc", "command -v mariadb-dump >/dev/null"]) == 0 else "mysqldump"
client = "mariadb" if subprocess.call(["bash", "-lc", "command -v mariadb >/dev/null"]) == 0 else "mysql"
plain = os.path.join(workdir, "source.sql")
encrypted = os.path.join(workdir, "source.sql.enc")
decrypted = os.path.join(workdir, "restored.sql")

def mysql(sql, database=None):
    cmd = [client, f"-h{host}", f"-P{port}", f"-u{user}", f"-p{password}", "-N", "-e", sql]
    if database:
        cmd.append(database)
    return subprocess.check_output(cmd, text=True, stderr=subprocess.STDOUT)

before = mysql("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE()", db).strip()
subprocess.check_call([
    dump_bin, f"-h{host}", f"-P{port}", f"-u{user}", f"-p{password}",
    "--single-transaction", "--routines", "--triggers", db
], stdout=open(plain, "w"))

plain_sum = hashlib.sha256(open(plain, "rb").read()).hexdigest()
subprocess.check_call(["node", os.path.join(root, "scripts", "encrypted-backup.mjs"), "encrypt", plain, encrypted])
cipher_sum = hashlib.sha256(open(encrypted, "rb").read()).hexdigest()
if cipher_sum == plain_sum:
    raise SystemExit("encrypted backup checksum matched the plaintext dump")
subprocess.check_call(["node", os.path.join(root, "scripts", "encrypted-backup.mjs"), "decrypt", encrypted, decrypted])
restored_sum = hashlib.sha256(open(decrypted, "rb").read()).hexdigest()
if restored_sum != plain_sum:
    raise SystemExit("decrypted dump checksum does not match the source dump")

admin = ["sudo", "mariadb", "--socket=/run/mysqld/mysqld.sock"] if subprocess.call(["bash", "-lc", "sudo -n mariadb --socket=/run/mysqld/mysqld.sock -e 'SELECT 1' >/dev/null 2>&1"]) == 0 else None

def admin_sql(sql):
    if admin:
        subprocess.check_call(admin + ["-e", sql])
    else:
        mysql(sql)

admin_sql(f"DROP DATABASE IF EXISTS `{restore_db}`")
admin_sql(f"CREATE DATABASE `{restore_db}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")
admin_sql(f"GRANT ALL PRIVILEGES ON `{restore_db}`.* TO '{user}'@'{host}'")
subprocess.check_call([client, f"-h{host}", f"-P{port}", f"-u{user}", f"-p{password}", restore_db], stdin=open(decrypted))
after = mysql("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE()", restore_db).strip()
admin_sql(f"DROP DATABASE `{restore_db}`")

print(f"source tables: {before}")
print(f"restored tables: {after}")
print(f"plaintext sha256: {plain_sum}")
print(f"encrypted sha256: {cipher_sum}")
if before != after:
    raise SystemExit("encrypted restore drill failed: table counts differ")
print("encrypted backup/restore drill passed")
PY
