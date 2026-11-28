import unittest
from unittest.mock import MagicMock, patch

from fastapi import HTTPException

from agrimind import storage
from agrimind.core.config import settings


class CloudStorageTests(unittest.TestCase):
    def test_local_storage_remains_the_default_without_r2_credentials(self):
        with patch.object(settings, "SOFTWARE_STORAGE_BACKEND", "local"), \
                patch.object(settings, "R2_ACCOUNT_ID", ""), \
                patch.object(settings, "R2_ACCESS_KEY_ID", ""), \
                patch.object(settings, "R2_SECRET_ACCESS_KEY", ""), \
                patch.object(settings, "R2_BUCKET_NAME", ""):
            self.assertFalse(storage.is_r2_enabled())

    def test_r2_mode_rejects_missing_credentials(self):
        with patch.object(settings, "SOFTWARE_STORAGE_BACKEND", "r2"), \
                patch.object(settings, "R2_ACCOUNT_ID", "account"), \
                patch.object(settings, "R2_ACCESS_KEY_ID", ""), \
                patch.object(settings, "R2_SECRET_ACCESS_KEY", "secret"), \
                patch.object(settings, "R2_BUCKET_NAME", "bucket"):
            with self.assertRaises(RuntimeError):
                storage.validate_storage_configuration()

    def test_storage_capacity_includes_existing_bucket_objects(self):
        client = MagicMock()
        client.get_paginator.return_value.paginate.return_value = [
            {"Contents": [{"Key": "existing.exe", "Size": 70}]},
        ]
        with patch.object(settings, "R2_STORAGE_LIMIT_BYTES", 100), \
                patch.object(storage, "_client", return_value=client):
            storage.ensure_storage_capacity(30)
            with self.assertRaises(HTTPException) as error:
                storage.ensure_storage_capacity(31)

        self.assertEqual(error.exception.status_code, 413)

    def test_replacing_an_object_does_not_count_its_old_size_twice(self):
        client = MagicMock()
        client.get_paginator.return_value.paginate.return_value = [
            {"Contents": [{"Key": "old.exe", "Size": 80}, {"Key": "other.png", "Size": 10}]},
        ]
        with patch.object(settings, "R2_STORAGE_LIMIT_BYTES", 100), \
                patch.object(storage, "_client", return_value=client):
            storage.ensure_storage_capacity(90, replacing_key="old.exe")


if __name__ == "__main__":
    unittest.main()