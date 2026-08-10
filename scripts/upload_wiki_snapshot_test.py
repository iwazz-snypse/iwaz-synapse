from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("upload_wiki_snapshot.py")


class UploadWikiSnapshotTest(unittest.TestCase):
    def test_dry_run_validates_matching_resources(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            directory = Path(temp)
            (directory / "index.json").write_text(json.dumps({"dataset": {"documentCount": 1}, "documents": [{}]}), encoding="utf-8")
            (directory / "documentContents.json").write_text(json.dumps({"POST-1": {"sections": []}}), encoding="utf-8")
            (directory / "searchIndex.json").write_text(json.dumps({"documentCount": 1, "chunkCount": 1, "chunks": [{}]}), encoding="utf-8")
            result = subprocess.run([sys.executable, str(SCRIPT), "--input", str(directory), "--dry-run"], capture_output=True, text=True, timeout=10)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual(json.loads(result.stdout)["status"], "validated")

    def test_rejects_mismatched_resources_before_upload(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            directory = Path(temp)
            (directory / "index.json").write_text(json.dumps({"dataset": {"documentCount": 2}}), encoding="utf-8")
            (directory / "documentContents.json").write_text(json.dumps({"POST-1": {}}), encoding="utf-8")
            (directory / "searchIndex.json").write_text(json.dumps({"documentCount": 1, "chunkCount": 1}), encoding="utf-8")
            result = subprocess.run([sys.executable, str(SCRIPT), "--input", str(directory), "--dry-run"], capture_output=True, text=True, timeout=10)
            self.assertEqual(result.returncode, 2)
            self.assertIn("counts do not match", result.stderr)


if __name__ == "__main__":
    unittest.main()
