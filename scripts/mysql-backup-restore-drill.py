#!/usr/bin/env python3
"""Create and verify a MySQL dump in an explicitly separate disposable restore target.

Required:
  DATABASE_URL (source; or SOURCE_DATABASE_URL)
  RESTORE_DATABASE_URL (separate restore server/schema)
  RESTORE_TARGET_CONFIRM=skycoin4444-disposable

The drill creates one uniquely named temporary schema on the restore target and
drops only that schema. It never drops or writes to the source schema.
"""
import argparse
import hashlib
import os
import secrets
import shutil
import subprocess
import tempfile
from pathlib import Path
from urllib.parse import unquote, urlparse


def parse_url(value, label):
    parsed = urlparse(value)
    try:
        port = parsed.port or 3306
    except ValueError as error:
        raise SystemExit(f"{label} has an invalid port") from error
    database = unquote(parsed.path.lstrip("/"))
    if (
        parsed.scheme not in ("mysql", "mysql2")
        or not parsed.hostname
        or not database
        or "/" in database
        or "\\x00" in database
    ):
        raise SystemExit(f"{label} must be a mysql:// URL with a host and one database name")
    return {
        "host": parsed.hostname,
        "port": str(port),
        "user": unquote(parsed.username or ""),
        "password": unquote(parsed.password or ""),
        "database": database,
    }


def client_env(config):
    env = os.environ.copy()
    env["MYSQL_PWD"] = config["password"]
    return env


def mysql_command(binary, config, database=None):
    command = [
        binary, f"--host={config['host']}", f"--port={config['port']}",
        f"--user={config['user']}", "--protocol=TCP",
    ]
    if database:
        command.append(database)
    return command


def query(binary, config, sql, database=None):
    command = [
        binary, f"--host={config['host']}", f"--port={config['port']}",
        f"--user={config['user']}", "--protocol=TCP",
        "--batch", "--skip-column-names", "--execute", sql,
    ]
    if database:
        command.append(database)
    return subprocess.check_output(
        command, env=client_env(config), text=True, stderr=subprocess.STDOUT,
    ).strip()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--encrypted", action="store_true")
    args = parser.parse_args()

    if os.environ.get("RESTORE_TARGET_CONFIRM") != "skycoin4444-disposable":
        raise SystemExit("Set RESTORE_TARGET_CONFIRM=skycoin4444-disposable only after verifying the restore target is disposable")
    source = parse_url(os.environ.get("SOURCE_DATABASE_URL") or os.environ.get("DATABASE_URL", ""), "DATABASE_URL")
    target_value = os.environ.get("RESTORE_DATABASE_URL", "")
    if not target_value:
        raise SystemExit("RESTORE_DATABASE_URL is required; source and restore targets must be configured separately")
    target = parse_url(target_value, "RESTORE_DATABASE_URL")
    if (source["host"], source["port"], source["database"]) == (target["host"], target["port"], target["database"]):
        raise SystemExit("Restore target must not be the source database")

    dump_bin = shutil.which("mariadb-dump") or shutil.which("mysqldump")
    client_bin = shutil.which("mariadb") or shutil.which("mysql")
    if not dump_bin or not client_bin:
        raise SystemExit("mariadb-dump/mysqldump and mariadb/mysql client are required")

    prefix = "".join(ch for ch in target["database"] if ch.isalnum() or ch == "_")[:32] or "skycoin"
    restore_schema = f"{prefix}_drill_{secrets.token_hex(6)}"[:64]
    created = False

    with tempfile.TemporaryDirectory(prefix="skycoin-db-drill-") as work:
        os.chmod(work, 0o700)
        plain = Path(work) / "backup.sql"
        restore_dump = plain
        with plain.open("wb") as dump_handle:
            subprocess.run(
                [dump_bin, f"--host={source['host']}", f"--port={source['port']}",
                 f"--user={source['user']}", "--protocol=TCP", "--single-transaction",
                 "--routines", "--triggers", source["database"]],
                env=client_env(source), check=True, stdout=dump_handle,
            )
        source_checksum = hashlib.sha256(plain.read_bytes()).hexdigest()

        if args.encrypted:
            if not os.environ.get("BACKUP_PASSPHRASE"):
                raise SystemExit("BACKUP_PASSPHRASE is required for encrypted drills")
            encrypted = Path(work) / "backup.sql.enc"
            decrypted = Path(work) / "restored.sql"
            helper = Path(__file__).with_name("encrypted-backup.mjs")
            subprocess.run(["node", str(helper), "encrypt", str(plain), str(encrypted)], check=True)
            cipher_checksum = hashlib.sha256(encrypted.read_bytes()).hexdigest()
            if cipher_checksum == source_checksum:
                raise SystemExit("encrypted output unexpectedly matches plaintext checksum")
            subprocess.run(["node", str(helper), "decrypt", str(encrypted), str(decrypted)], check=True)
            if hashlib.sha256(decrypted.read_bytes()).hexdigest() != source_checksum:
                raise SystemExit("decrypted backup checksum does not match source dump")
            restore_dump = decrypted
            print(f"encrypted sha256: {cipher_checksum}")

        source_tables = int(query(client_bin, source,
            "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE()",
            source["database"]) or "0")
        subprocess.run(
            mysql_command(client_bin, target) + ["--execute",
                f"CREATE DATABASE `{restore_schema}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"],
            env=client_env(target), check=True,
        )
        created = True
        try:
            with restore_dump.open("rb") as handle:
                subprocess.run(mysql_command(client_bin, target, restore_schema),
                               env=client_env(target), stdin=handle, check=True)
            restored_tables = int(query(client_bin, target,
                f"SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = '{restore_schema}'") or "0")
            required = [x.strip() for x in os.environ.get(
                "RESTORE_REQUIRED_TABLES",
                "users,pgp_identities,pgp_registration_challenges,notifications,notification_preferences,rate_limit_windows"
            ).split(",") if x.strip()]
            actual = set(query(client_bin, target,
                f"SELECT table_name FROM information_schema.tables WHERE table_schema = '{restore_schema}'").splitlines())
            missing = sorted(set(required) - actual)
            print(f"source tables: {source_tables}")
            print(f"restored tables: {restored_tables}")
            if missing:
                raise SystemExit("restore drill missing required tables: " + ", ".join(missing))
            if source_tables != restored_tables:
                raise SystemExit("restore drill failed: source and restored table counts differ")
            print("MySQL backup/restore drill passed")
        finally:
            if created:
                subprocess.run(
                    mysql_command(client_bin, target) + ["--execute", f"DROP DATABASE `{restore_schema}`"],
                    env=client_env(target), check=True,
                )


if __name__ == "__main__":
    main()
