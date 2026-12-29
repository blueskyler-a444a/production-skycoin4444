#!/usr/bin/env bash
# Nightly logical backup of the MySQL/MariaDB database used by Skycoin4444.
# Railway currently provisions MySQL, not Postgres. This script never prints secrets.
set -euo pipefail

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "DATABASE_URL is required" >&2
  exit 1
fi

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="${BACKUP_DIR:-/tmp/skycoin4444-backups}"
mkdir -p "$OUT_DIR"
DUMP_PATH="$OUT_DIR/skycoin4444-$STAMP.sql"

python3 - "$DUMP_PATH" <<'PY'
import os, subprocess, sys
from urllib.parse import urlparse

dump_path = sys.argv[1]
url = urlparse(os.environ["DATABASE_URL"])
db = url.path.lstrip("/")
user = url.username or ""
password = url.password or ""
host = url.hostname or "127.0.0.1"
port = str(url.port or 3306)
dump_bin = "mariadb-dump" if subprocess.call(["bash", "-lc", "command -v mariadb-dump >/dev/null"]) == 0 else "mysqldump"
env = os.environ.copy()
if password:
    env["MYSQL_PWD"] = password
with open(dump_path, "w") as handle:
    subprocess.check_call([
        dump_bin, f"-h{host}", f"-P{port}", f"-u{user}",
        "--single-transaction", "--routines", "--triggers", db
    ], stdout=handle, env=env)
print(f"wrote {dump_path}")
PY

if [[ -n "${S3_BUCKET:-}" && -n "${S3_ACCESS_KEY_ID:-}" && -n "${S3_SECRET_ACCESS_KEY:-}" ]]; then
  node --input-type=module -e '
    import { readFileSync } from "node:fs";
    import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
    const dumpPath = process.argv[1];
    const key = `backups/mysql/${dumpPath.split("/").pop()}`;
    const client = new S3Client({
      region: process.env.S3_REGION || "auto",
      endpoint: process.env.S3_ENDPOINT || undefined,
      forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true" || Boolean(process.env.S3_ENDPOINT),
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID,
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
      },
    });
    await client.send(new PutObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: key,
      Body: readFileSync(dumpPath),
      ContentType: "application/sql",
    }));
    console.log(`uploaded s3://${process.env.S3_BUCKET}/${key}`);
  ' "$DUMP_PATH"
else
  echo "S3_* is not fully configured; dump kept locally only"
fi
