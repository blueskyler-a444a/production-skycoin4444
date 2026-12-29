import importlib.util
import unittest
from pathlib import Path

MODULE_PATH = Path(__file__).with_name("mysql-backup-restore-drill.py")
SPEC = importlib.util.spec_from_file_location("mysql_backup_restore_drill", MODULE_PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class ParseDatabaseUrlTests(unittest.TestCase):
    def test_decodes_credentials_and_database_name(self):
        parsed = MODULE.parse_url(
            "mysql://app%40user:p%40ss%3Aword@db.example:3307/sky%2Dprod?ssl=true",
            "DATABASE_URL",
        )
        self.assertEqual(parsed["user"], "app@user")
        self.assertEqual(parsed["password"], "p@ss:word")
        self.assertEqual(parsed["database"], "sky-prod")
        self.assertEqual(parsed["port"], "3307")

    def test_preserves_plus_in_password(self):
        parsed = MODULE.parse_url("mysql://user:p+ss@db.example/app", "DATABASE_URL")
        self.assertEqual(parsed["password"], "p+ss")

    def test_rejects_multiple_path_segments(self):
        with self.assertRaises(SystemExit):
            MODULE.parse_url("mysql://user:pass@db.example/schema/extra", "DATABASE_URL")

    def test_rejects_invalid_port(self):
        with self.assertRaises(SystemExit):
            MODULE.parse_url("mysql://user:pass@db.example:70000/schema", "DATABASE_URL")


if __name__ == "__main__":
    unittest.main()
